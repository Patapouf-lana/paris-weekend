import { readFile, writeFile } from 'node:fs/promises';

const htmlPath = new URL('../dist/index.html', import.meta.url);
const workerPath = new URL('../dist/sw.js', import.meta.url);
const html = await readFile(htmlPath, 'utf8');
const assets = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^\"]+)"/g)].map((match) => `./${match[1]}`);
const cacheEntries = [...new Set(assets)];
const worker = await readFile(workerPath, 'utf8');
if (!worker.includes('const PRECACHE = [];')) throw new Error('Le marqueur du cache hors ligne est introuvable.');
await writeFile(workerPath, worker.replace('const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(cacheEntries)};`));
