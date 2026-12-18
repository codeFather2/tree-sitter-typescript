import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import Parser from 'tree-sitter';
import { sources } from './sources.mjs';
import { firstDifference } from './cst.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true, options: { base: { type: 'string' } },
});
if (!values.base || !positionals.length) {
  throw new Error('Expected --base <built checkout> <compiler> <conformance>');
}
const require = createRequire(import.meta.url);
function parsers(dir) {
  const languages = require(resolve(dir, 'build/Release/tree_sitter_typescript_binding.node'));
  return Object.fromEntries(['typescript', 'tsx'].map(name => {
    const parser = new Parser();
    parser.setLanguage(languages[name]);
    return [name, parser];
  }));
}

const base = parsers(values.base);
const candidate = parsers('.');
const counts = { files: 0, changed: 0, gainedErrors: 0, lostErrors: 0 };
for (const input of positionals) {
  const start = counts.files;
  for (const { name, ext, text } of sources(resolve(input))) {
    const lang = ext === 'tsx' ? 'tsx' : 'typescript';
    const options = { bufferSize: Math.max(32768, text.length * 2 + 2) };
    const a = base[lang].parse(text, null, options).rootNode;
    const b = candidate[lang].parse(text, null, options).rootNode;
    const difference = firstDifference(a, b);
    counts.files++;
    if (!difference) continue;
    counts.changed++;
    if (!a.hasError && b.hasError) counts.gainedErrors++;
    if (a.hasError && !b.hasError) counts.lostErrors++;
    console.log(JSON.stringify({ ext, name, beforeError: a.hasError, afterError: b.hasError, difference }));
  }
  if (counts.files === start) throw new Error('No TypeScript or TSX files in ' + input);
}
console.error('CST', counts);
if (counts.changed) process.exitCode = 1;
