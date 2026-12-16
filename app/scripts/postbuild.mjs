import { readFile, writeFile, readdir } from 'node:fs/promises';

const htmlPath = new URL('../dist/index.html', import.meta.url);
const workerPath = new URL('../dist/sw.js', import.meta.url);
const html = await readFile(htmlPath, 'utf8');
const assets = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^\"]+)"/g)].map((match) => `./${match[1]}`);
const photoDirectory = new URL('../dist/images/carnet/', import.meta.url);
const photos = (await readdir(photoDirectory)).filter(f => f.endsWith('.webp')).map(f => './images/carnet/' + f);
const corePhotos = ['louvre','hotel-montmartre','hotel-vincennes','black-angus','59-rivoli'].map(name =>
  './images/' + name + '.jpg' + (name.startsWith('hotel-') ? '?v=red-20261215' : ''));
const cacheEntries = [...new Set([...assets,...photos,...corePhotos])];
const worker = await readFile(workerPath, 'utf8');
if (!worker.includes('const PRECACHE = [];')) throw new Error('Le marqueur du cache hors ligne est introuvable.');
await writeFile(workerPath, worker.replace('programme-v6', 'programme-' + (process.env.GITHUB_SHA || assets.join('-'))).replace('const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(cacheEntries)};`));
