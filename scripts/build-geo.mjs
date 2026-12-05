// Builds the compact gazetteer used by the Smart Paste address resolver.
// Source: github.com/nuhil/bangladesh-geocode (MIT). Usage: node scripts/build-geo.mjs [localDir]
import { readFile, writeFile } from 'node:fs/promises';

const RAW = 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master';
const localDir = process.argv[2];

async function table(path) {
  const text = localDir
    ? await readFile(`${localDir}/${path.split('/').pop()}`, 'utf8')
    : await (await fetch(`${RAW}/${path}`)).text();
  return JSON.parse(text).find((x) => x.type === 'table').data;
}

const districts = await table('districts/districts.json');
const upazilas = await table('upazilas/upazilas.json');
const indexOf = new Map(districts.map((d, i) => [d.id, i]));

const out = {
  source: 'nuhil/bangladesh-geocode (MIT)',
  districts: districts.map((d) => [d.name, d.bn_name]),
  // [english, bangla, districtIndex]
  upazilas: upazilas.map((u) => [u.name, u.bn_name, indexOf.get(u.district_id)]),
};
if (out.districts.length !== 64) throw new Error(`expected 64 districts, got ${out.districts.length}`);
await writeFile('src/parser/data/geo.json', JSON.stringify(out));
console.log(`geo.json: ${out.districts.length} districts, ${out.upazilas.length} upazilas`);
