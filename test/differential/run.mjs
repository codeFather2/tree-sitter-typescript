import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import Parser from 'tree-sitter';
import { version } from 'typescript';
import { API, JsxEmit, ModuleKind, ScriptTarget } from 'typescript/sync';
import languages from '../../bindings/node/index.js';
import { valid, invalid } from './modules.mjs';
import * as resourceCases from './resource-cases.mjs';
import { compilerResources, treeResources, resourceDifferences } from './resources.mjs';

const { positionals: inputs, values: options } = parseArgs({
  allowPositionals: true,
  options: {
    baseline: { type: 'string' },
    'list-resources': { type: 'boolean' },
    'require-resources': { type: 'string' },
  },
});
const { baseline, 'list-resources': listResources, 'require-resources': requiredLists } = options;
if (baseline && !inputs.length) throw new Error('--baseline requires a corpus directory');

const parsers = { ts: new Parser(), tsx: new Parser() };
parsers.ts.setLanguage(languages.typescript);
parsers.tsx.setLanguage(languages.tsx);

function* examples() {
  for (const ext of ['ts', 'tsx']) {
    const text = resourceCases.jsx;
    yield { name: JSON.stringify(text), ext, text, expected: ext === 'tsx' };
  }
  for (const [expected, snippets] of [
    [true, [...valid, ...resourceCases.valid]],
    [false, [...invalid, ...resourceCases.invalid]],
  ]) {
    for (const text of snippets) {
      for (const ext of ['ts', 'tsx']) {
        yield { name: JSON.stringify(text), ext, text, expected };
      }
    }
  }
}

function* sources(root, dir = root) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && !entry.name.startsWith('.')) yield* sources(root, path);
    } else if (entry.isFile() && extension(path)) {
      const name = basename(root) + '/' + relative(root, path).replaceAll('\\', '/');
      const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
      // Microsoft test cases can embed multiple files, including non-TS files.
      const parts = text.split(/^[ \t]*\/\/[ \t]*@filename:[ \t]*([^\r\n]+)\r?\n/im);
      if (parts.length === 1) yield { name, ext: extension(name), text };
      for (let i = 1; i < parts.length; i += 2) {
        const file = parts[i].trim();
        if (extension(file)) yield { name: name + '#' + file, ext: extension(file), text: parts[i + 1] };
      }
    }
  }
}

function extension(name) {
  return name.match(/\.(d\.[mc]?ts|[mc]?ts|tsx)$/i)?.[1].toLowerCase();
}

const differences = [];
const resources = { files: 0, lists: 0, async: 0, missing: 0, extra: 0, changed: 0 };
const identities = [];

function compareResources(source, root, ext, name) {
  const expected = compilerResources(source);
  const actual = treeResources(root);
  if (expected.length) resources.files++;
  for (const list of expected) {
    resources.lists++;
    if (list.async) resources.async++;
    if (listResources || requiredLists) identities.push(`${ext} ${name} ${list.start}:${list.end}`);
  }
  for (const diff of resourceDifferences(expected, actual)) {
    const key = diff.missing ? 'missing' : diff.extra ? 'extra' : 'changed';
    resources[key]++;
    if (diff.missing) {
      const { start, end } = diff.missing;
      diff.found = root.namedDescendantForIndex(start, end - 1)?.type;
    }
    console.error('Resource', ext, name, JSON.stringify(diff));
  }
}

const api = new API();
const temp = mkdtempSync(join(tmpdir(), 'ts-differential-'));
const counts = { files: 0, compilerErrors: 0, onlyCompiler: 0, onlyTreeSitter: 0, unexpected: 0 };

function compare(batch) {
  // Synthetic names isolate test cases and never use fixture paths for writes.
  const paths = batch.map(({ text, ext }, i) => {
    const path = join(temp, (counts.files + i) + '.' + ext);
    writeFileSync(path, text);
    return path;
  });
  const program = api.createProgram(paths, {
    noLib: true, noResolve: true, types: [], module: ModuleKind.ESNext,
    target: ScriptTarget.ESNext, jsx: JsxEmit.Preserve,
  });
  try {
    const roots = new Set(program.getRootFileNames().map(p => resolve(p)));
    const errors = new Map();
    for (const diagnostic of program.getSyntacticDiagnostics()) {
      const file = resolve(diagnostic.fileName);
      if (!roots.has(file)) throw new Error('Unexpected diagnostic in ' + file);
      errors.set(file, diagnostic.code);
    }
    for (const [i, { name, ext, text, expected }] of batch.entries()) {
      const path = paths[i];
      if (!roots.has(path)) throw new Error('Compiler skipped ' + name);
      const compiler = !errors.has(path);
      const parser = ext === 'tsx' ? parsers.tsx : parsers.ts;
      const bufferSize = Math.max(32768, text.length * 2 + 2);
      const root = parser.parse(text, null, { bufferSize }).rootNode;
      const parsed = !root.hasError;
      if (compiler && parsed) compareResources(program.getSourceFile(path), root, ext, name);
      counts.files++;
      if (!compiler) counts.compilerErrors++;
      if (expected !== undefined && compiler !== expected) {
        counts.unexpected++;
        console.error('Unexpected compiler result', ext, name, errors.get(path));
      }
      if (compiler !== parsed) {
        const key = compiler ? 'onlyCompiler' : 'onlyTreeSitter';
        counts[key]++;
        differences.push([key, ext, name].join(' '));
      }
    }
  } finally {
    program.dispose();
  }
}

try {
  for (const input of inputs.length ? inputs : [null]) {
    const start = counts.files;
    const batch = [];
    for (const file of input ? sources(resolve(input)) : examples()) {
      batch.push(file);
      if (batch.length === 500) compare(batch.splice(0));
    }
    if (batch.length) compare(batch);
    if (counts.files === start) throw new Error('No TypeScript or TSX files in ' + input);
  }
  console.error('TypeScript', version, counts);
  console.error('Resources', resources);
  if (listResources && identities.length) console.log(identities.sort().join('\n'));
  if (requiredLists) {
    const current = new Set(identities);
    for (const key of readFileSync(requiredLists, 'utf8').trimEnd().split(/\r?\n/)) {
      if (!current.has(key)) {
        console.error('Lost resource list', key);
        process.exitCode = 1;
      }
    }
  }
  if (resources.missing || resources.extra || resources.changed) process.exitCode = 1;
  differences.sort();
  if (inputs.length) {
    differences.unshift(`TypeScript ${version} | files ${counts.files} | syntactic errors ${counts.compilerErrors}`);
  }
  if (baseline) {
    const expected = readFileSync(baseline, 'utf8').trimEnd().split(/\r?\n/).filter(Boolean);
    const previous = new Set(expected);
    const current = new Set(differences);
    for (const item of current) if (!previous.has(item)) console.error('+', item);
    for (const item of previous) if (!current.has(item)) console.error('-', item);
    if (expected.join('\n') !== differences.join('\n')) process.exitCode = 1;
  } else {
    if (differences.length) (listResources ? console.error : console.log)(differences.join('\n'));
    if (counts.onlyCompiler || counts.onlyTreeSitter) process.exitCode = 1;
  }
  if (counts.unexpected) process.exitCode = 1;
} finally {
  api.close();
  rmSync(temp, { recursive: true, force: true });
}
