import { readFileSync, readdirSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

export function* sources(root, dir = root) {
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
