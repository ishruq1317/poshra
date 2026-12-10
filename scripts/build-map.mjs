// Builds the offline Bangladesh map (src/map/bd-map.json): district outlines, a Dhaka close-up by thana,
// and a pin position for every district, upazila and city area Smart Paste can recognise.
// Boundaries: geoBoundaries gbOpen BGD ADM2/ADM3 (BBS, OCHA ROAP), CC BY 3.0 IGO.
// Usage: node scripts/build-map.mjs [localDir with geoBoundaries-BGD-ADM2_simplified.geojson and ADM3]
import { readFile, writeFile } from 'node:fs/promises';
import { AREAS } from '../src/parser/areas.ts';

const localDir = process.argv[2];
async function boundaries(level) {
  if (localDir) return JSON.parse(await readFile(`${localDir}/${level}.geojson`, 'utf8'));
  const meta = await (await fetch(`https://www.geoboundaries.org/api/current/gbOpen/BGD/${level}/`)).json();
  return (await fetch(meta.simplifiedGeometryGeoJSON)).json();
}

const geo = JSON.parse(await readFile('src/parser/data/geo.json', 'utf8'));
const [adm2, adm3] = [await boundaries('ADM2'), await boundaries('ADM3')];

// geoBoundaries uses older English spellings for eight districts.
const RENAME = { Barisal: 'Barishal', Bogra: 'Bogura', Brahamanbaria: 'Brahmanbaria', Chittagong: 'Chattogram', Comilla: 'Cumilla', Jessore: 'Jashore', Maulvibazar: 'Moulvibazar', Nawabganj: 'Chapainababganj' };
// City areas that are not thanas of their own: the thana they lie in.
const AREA_IN = {
  Banani: 'Gulshan', Baridhara: 'Gulshan', Niketan: 'Gulshan', Niketon: 'Gulshan', Mohakhali: 'Gulshan', Bashundhara: 'Badda', Vatara: 'Badda', Shahjadpur: 'Badda',
  'Notun Bazar': 'Badda', Aftabnagar: 'Badda', Banasree: 'Rampura', Kuril: 'Khilkhet', Nikunja: 'Khilkhet', Airport: 'Biman Bandar',
  Malibagh: 'Ramna', Moghbazar: 'Ramna', Mogbazar: 'Ramna', Eskaton: 'Ramna', Kakrail: 'Ramna', Segunbagicha: 'Ramna', 'Bailey Road': 'Ramna', Siddheswari: 'Ramna',
  Banglamotor: 'Ramna', Shantinagar: 'Paltan', Kamalapur: 'Motijheel', Wari: 'Sutrapur', 'Old Dhaka': 'Kotwali', Azimpur: 'Lalbagh', Jigatola: 'Dhanmondi',
  Hatirpool: 'Kalabagan', Panthapath: 'Kalabagan', 'Elephant Road': 'New Market', Rayerbazar: 'Hazaribagh', Bosila: 'Mohammadpur', Lalmatia: 'Mohammadpur',
  Shyamoli: 'Adabor', Kallyanpur: 'Darus Salam', Gabtoli: 'Darus Salam', Farmgate: 'Tejgaon', 'Kawran Bazar': 'Tejgaon', Nakhalpara: 'Tejgaon',
  Agargaon: 'Sher-e-bangla Nagar', Kazipara: 'Kafrul', Shewrapara: 'Kafrul', Ibrahimpur: 'Kafrul', Rupnagar: 'Pallabi', Sayedabad: 'Jatrabari', 'Shanir Akhra': 'Jatrabari',
  Mugda: 'Sabujbagh', Basabo: 'Sabujbagh', Ashulia: 'Savar', Hemayetpur: 'Savar', Tongi: 'Gazipur Sadar', Konabari: 'Gazipur Sadar', 'Board Bazar': 'Gazipur Sadar',
  Siddhirganj: 'Narayanganj Sadar', Fatullah: 'Narayanganj Sadar', Chashara: 'Narayanganj Sadar',
  Agrabad: 'Double Mooring', GEC: 'Panchlaish', Nasirabad: 'Panchlaish', Muradpur: 'Panchlaish', Chawkbazar: 'Kotwali', Bayezid: 'Bayejid Bostami',
  Kandirpar: 'Comilla Adarsha Sadar', Zindabazar: 'Sylhet Sadar', Ambarkhana: 'Sylhet Sadar', Upashahar: 'Sylhet Sadar', Uposhohor: 'Sylhet Sadar',
};
// Upazilas spelt differently in the boundary data, renamed since, or (marked *) created after it was drawn.
// shortcut: a * upazila pins to the one it was carved from, a few km off; redraw when geoBoundaries adds it.
const UPAZILA_IN = {
  'Adarsha Sadar': 'Comilla Adarsha Sadar', 'Sadar Dakkhin': 'Comilla Sadar Dakshin', Lalmai: 'Comilla Sadar Dakshin' /* * */, Raipur: 'Roypur', Karnaphuli: 'Patiya' /* * */,
  Guimara: 'Ramgarh' /* * */, Naikkhongchhari: 'Naikhongchhari', Naldanga: 'Natore Sadar' /* * */, 'Chapainawabganj Sadar': 'Nawabganj Sadar', 'Jashore Sadar': 'Kotwali',
  Rangabali: 'Galachipa' /* * */, Indurkani: 'Zianagar', Ujirpur: 'Wazirpur', Taltali: 'Amtali' /* * */, Osmaninagar: 'Balaganj' /* * */, Shantiganj: 'Dakshin Sunamganj',
  Shalla: 'Sulla', Raipura: 'Roypura', Goalanda: 'Goalandaghat', Rajibpur: 'Char Rajibpur', Fulpur: 'Phulpur', Tarakanda: 'Phulpur' /* * */,
  Eidgaon: "Cox's Bazar Sadar" /* * */, Madhyanagar: 'Dharampasha' /* * */, Dasar: 'Kalkini' /* * */, Shayestaganj: 'Habiganj Sadar' /* * */,
};

// ── projection: equirectangular, longitude shrunk by cos(latitude) so shapes keep their proportions ─────
const K = Math.cos((23.7 * Math.PI) / 180);
const S = 233; // map units per degree of latitude
const [LON0, LAT0] = [88.0, 26.7];
const proj = ([lon, lat]) => [(lon - LON0) * K * S, (LAT0 - lat) * S];

const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const area = (r) => r.reduce((a, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return a + x * y2 - x2 * y; }, 0) / 2;
function centroid(r) {
  let [cx, cy, a] = [0, 0, 0];
  r.forEach(([x, y], i) => {
    const [x2, y2] = r[(i + 1) % r.length];
    const f = x * y2 - x2 * y;
    a += f;
    cx += (x + x2) * f;
    cy += (y + y2) * f;
  });
  return [cx / (3 * a), cy / (3 * a)];
}
const inside = ([x, y], r) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]; const [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a]; const [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let [far, at] = [0, -1];
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const r1 = (n) => Math.round(n * 10) / 10;
/** Projected rings -> compact SVG path with relative moves, one decimal. */
function toPath(rings, tol, minArea) {
  let d = '';
  for (const ring of rings) {
    if (Math.abs(area(ring)) < minArea) continue;
    // A closed ring starts and ends on the same point, which gives the simplifier no baseline: split it at
    // the point farthest from the start and simplify the two halves.
    const far = ring.reduce((best, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[best][0] - ring[0][0], ring[best][1] - ring[0][1]) ? i : best), 0);
    const pts = [...simplify(ring.slice(0, far + 1), tol), ...simplify(ring.slice(far), tol).slice(1)].map(([x, y]) => [r1(x), r1(y)]);
    if (pts.length < 4) continue;
    let [px, py] = pts[0];
    d += `M${px} ${py}`;
    for (const [x, y] of pts.slice(1, -1)) { d += `l${r1(x - px)} ${r1(y - py)}`; [px, py] = [x, y]; }
    d += 'z';
  }
  return d.replace(/ -/g, '-').replace(/(^|[^\d])0\./g, '$1.');
}

const shapes = (f) => polys(f.geometry).map((p) => p.map((ring) => ring.map(proj)));
const outerRings = (f) => shapes(f).map((p) => p[0]);
const biggest = (f) => outerRings(f).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];

const districts = adm2.features.map((f) => ({ name: RENAME[f.properties.shapeName] ?? f.properties.shapeName, rings: outerRings(f), main: biggest(f) }));
const ours = new Set(geo.districts.map((d) => d[0]));
for (const d of districts) if (!ours.has(d.name)) throw new Error(`unmatched district ${d.name}`);

const units = adm3.features.map((f) => {
  const main = biggest(f);
  const c = centroid(main);
  const host = districts.find((d) => d.rings.some((r) => inside(c, r))) ?? districts.find((d) => inside(main[0], d.main));
  return { name: f.properties.shapeName, district: host?.name ?? '', c, rings: outerRings(f) };
});

const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, '').replace(/sadar$/, '').replace(/upazila$|thana$/, '');
const edits = (a, b) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) { const tmp = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
  }
  return row[b.length];
};
function findUnit(name, district) {
  const pool = units.filter((u) => u.district === district);
  const n = norm(name);
  if (!n) return pool.find((u) => /sadar|kotwali/i.test(u.name));
  const exact = (u) => norm(u.name) === n;
  // A unit whose centre sits just over a district line is still found by its exact name.
  return pool.find(exact) ?? pool.find((u) => edits(norm(u.name), n) <= Math.min(2, Math.floor(n.length / 4))) ?? (units.filter(exact).length === 1 ? units.find(exact) : undefined);
}

const pt = (c) => [r1(c[0]), r1(c[1])];
// Bounding box [x0, y0, x1, y1], so the map can fly to a district without measuring the DOM.
const bbox = (rings) => {
  const ps = rings.flat();
  const xs = ps.map((p) => p[0]);
  const ys = ps.map((p) => p[1]);
  return [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys))];
};
const places = {};
const missed = [];
for (const [en, , i] of geo.upazilas) {
  const district = geo.districts[i][0];
  const name = en.split(/\s*[()]\s*/).filter(Boolean)[0];
  const u = findUnit(name, district) ?? findUnit(UPAZILA_IN[name] ?? '\u0000', district);
  if (u) places[`${district}|${name}`] = pt(u.c);
  else missed.push(`${district}|${name}`);
}
for (const [en, , district] of AREAS) {
  const u = findUnit(en, district) ?? findUnit(AREA_IN[en] ?? '\u0000', district);
  if (u) places[`${district}|${en}`] = pt(u.c);
  else missed.push(`${district}|${en} (area)`);
}

// A district on its own pins to its headquarters (the Sadar upazila), falling back to its shape's centre.
const out = {
  source: 'geoBoundaries gbOpen BGD ADM2/ADM3 (BBS, OCHA ROAP), CC BY 3.0 IGO',
  w: 0,
  h: 0,
  districts: districts
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => [d.name, toPath(d.rings, 1.2, 6), ...pt(findUnit('', d.name)?.c ?? centroid(d.main)), bbox(d.rings)]),
  places,
  dhaka: { box: [0, 0, 0, 0], units: [] },
};

const all = districts.flatMap((d) => d.rings.flat());
out.w = Math.ceil(Math.max(...all.map((p) => p[0])) + 4);
out.h = Math.ceil(Math.max(...all.map((p) => p[1])) + 4);

// Dhaka close-up: every thana and upazila of the three districts couriers price as Dhaka metro or suburbs.
const OUTER = new Set(['Savar', 'Dhamrai', 'Keraniganj', 'Nawabganj', 'Dohar']);
const metro = units.filter((u) => ['Dhaka', 'Gazipur', 'Narayanganj'].includes(u.district));
out.dhaka.units = metro.map((u) => [u.district === 'Dhaka' && !OUTER.has(u.name) ? 'inside' : 'sub', u.name, toPath(u.rings, 0.2, 0.05)]);
const city = metro.filter((u) => u.district === 'Dhaka' && !OUTER.has(u.name)).flatMap((u) => u.rings.flat());
const xs = city.map((p) => p[0]); const ys = city.map((p) => p[1]);
const pad = 14;
const [x0, y0] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
out.dhaka.box = [r1(x0), r1(y0), r1(Math.max(...xs) + pad - x0), r1(Math.max(...ys) + pad - y0)];

await writeFile('src/map/bd-map.json', JSON.stringify(out));
const kb = (JSON.stringify(out).length / 1024).toFixed(0);
console.log(`bd-map.json: ${out.districts.length} districts, ${Object.keys(places).length} places, ${out.dhaka.units.length} metro units, ${kb} KB`);
if (missed.length) console.log(`no pin (falls back to district): ${missed.length}\n  ${missed.join(', ')}`);
