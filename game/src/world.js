// Archipelago world: islands, volcanoes, runway, golden rings and coins in world metres.
export const WORLD = { size: 5200, seaLevel: 0 };

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildWorld() {
  const rnd = seeded(20261219);
  // Peaks stay well under the ring line: the course must be flyable by a
  // first-time pilot, not a terrain trap between rings 2 and 4.
  const islands = [
    { x: -650, z: 900, r: 620, name: "Pulau Karang", peak: 105 },
    { x: 750, z: 1500, r: 760, name: "Pulau Rimba", peak: 140 },
    { x: -250, z: 2350, r: 880, name: "Gunung Api Biru", peak: 285, volcano: true },
    { x: 1050, z: 3100, r: 700, name: "Pulau Sawah", peak: 95 },
    { x: -1050, z: 3500, r: 820, name: "Pulau Danau", peak: 130 },
    { x: 150, z: 4300, r: 980, name: "Pulau Merdeka", peak: 150 },
    { x: -1500, z: 1200, r: 520, name: "Pulau Kecil", peak: 65 },
    { x: 1650, z: 2400, r: 560, name: "Pulau Pasir", peak: 60 },
  ];
  const runway = { x: 240, z: 5050, length: 820, width: 138, heading: 0 };
  const dropZone = { x: 310, z: 1700, r: 150 };
  const ground = { islands, runway, dropZone };
  // Trees and houses are planted on the real terrain: each stores the exact
  // ground height at its world spot, and spots on the shore, the volcano
  // cone, the cargo clearing or the runway corridor are rejected, so nothing
  // can hover over the beach or sprout from the painted target.
  const trees = [];
  for (const isl of islands) {
    const n = Math.floor(isl.r / 9);
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * isl.r * 0.86;
      const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
      const y = groundHeight(ground, x, z);
      if (y < 7 || y > isl.peak * 0.72) continue;
      if (Math.hypot(x - dropZone.x, z - dropZone.z) < dropZone.r * 1.45) continue;
      const lean = rnd() * Math.PI * 2;
      trees.push({ x, z, y, s: 20 + rnd() * 17, crown: 13 + rnd() * 10, leanX: Math.cos(lean) * 3.2, leanZ: Math.sin(lean) * 3.2, tone: rnd() });
      i++;
    }
  }
  const houses = [];
  // Coastal towns: tight rows of red-roof houses hugging the shore curve of
  // Pulau Rimba and Pulau Karang, the way a harbour village reads from a
  // chase camera — scattered singles alone never read as a town.
  for (const town of [{ isl: islands[1], a0: 2.45 }, { isl: islands[0], a0: 0.5 }, { isl: islands[5], a0: 3.6 }]) {
    for (let row = 0; row < 3; row++) {
      for (let k = 0; k < 11; k++) {
        const a = town.a0 + (k - 5) * 0.075 + (rnd() - 0.5) * 0.02;
        const d = town.isl.r * (0.8 - row * 0.075) + (rnd() - 0.5) * 22;
        const x = town.isl.x + Math.cos(a) * d, z = town.isl.z + Math.sin(a) * d;
        const y = groundHeight(ground, x, z);
        if (y < 3.5 || y > 70) continue;
        if (Math.hypot(x - dropZone.x, z - dropZone.z) < dropZone.r * 1.5) continue;
        houses.push({ x, z, y, s: 20 + rnd() * 13, heading: a + Math.PI / 2 + (rnd() - 0.5) * 0.25, roof: ["#d63c2a", "#e4572e", "#c73e54", "#e07a2e"][(row * 11 + k) % 4] });
      }
    }
  }
  for (let i = 0, tries = 0; i < 46 && tries < 500; tries++) {
    const isl = islands[tries % islands.length];
    const a = rnd() * Math.PI * 2, d = isl.r * (0.35 + rnd() * 0.42);
    const x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d;
    const y = groundHeight(ground, x, z);
    if (y < 6 || y > 62) continue;
    if (Math.hypot(x - dropZone.x, z - dropZone.z) < dropZone.r * 1.5) continue;
    houses.push({ x, z, y, s: 17 + rnd() * 13, heading: rnd() * Math.PI, roof: ["#e4572e", "#f2a541", "#c73e54", "#2a9d8f"][i % 4] });
    i++;
  }
  const rings = [
    { x: 0, y: 260, z: 650 }, { x: -320, y: 330, z: 1250 }, { x: 260, y: 340, z: 1850 },
    { x: 620, y: 390, z: 2450 }, { x: 80, y: 460, z: 3050 }, { x: -560, y: 380, z: 3600 },
    { x: -120, y: 320, z: 4150 }, { x: 240, y: 230, z: 4450 },
  ].map((r, i) => ({ ...r, r: 108, done: false, index: i }));
  const coins = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 1; k <= 3; k++) {
      const t = k / 4, a = rings[i], b = rings[i + 1];
      coins.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 36, z: a.z + (b.z - a.z) * t, taken: false, spin: rnd() * 6 });
    }
  }
  const clouds = [];
  for (let i = 0; i < 70; i++) clouds.push({ x: (rnd() - 0.5) * 5200, y: 520 + rnd() * 420, z: rnd() * 5400, s: 90 + rnd() * 190 });
  // Village supply drop: a painted target on Pulau Rimba's shore, beside the ring line
  // (dropZone itself is declared above so trees/houses can keep clear of it).
  // A fishing fleet anchored in the strait, sails up, for scale and life on the
  // water — anchored on open sea only, never beached on an island slope.
  const boats = [];
  for (let i = 0, tries = 0; i < 14 && tries < 300; tries++) {
    const x = -900 + rnd() * 2000, z = 500 + rnd() * 4200;
    if (groundHeight(ground, x, z) > 0) continue;
    boats.push({ x, z, s: 26 + rnd() * 22, heading: rnd() * Math.PI * 2, sail: ["#ffffff", "#ffd166", "#ff8fa3"][i % 3] });
    i++;
  }
  return { islands, trees, houses, rings, coins, clouds, runway, dropZone, boats };
}

export function groundHeight(world, x, z) {
  let h = 0;
  for (const isl of world.islands) {
    const dx = x - isl.x, dz = z - isl.z;
    const d = Math.hypot(dx, dz) / isl.r;
    if (d >= 1) continue;
    // A cone blended into a dome: the old pure dome had zero slope at the
    // summit, so the volcano read as a flat disc when flown up to. The cone
    // term keeps real slope all the way to the crater rim, and radial
    // gullies carve the flanks so near terrain has volume from any side.
    let y = isl.peak * (0.62 * Math.pow(1 - d, 1.28) + 0.38 * Math.pow(1 - d * d, 1.7));
    const ang = Math.atan2(dz, dx);
    const ridge = Math.sin(ang * 7 + d * 11) * 0.5 + Math.sin(ang * 13 - d * 17) * 0.3;
    y *= 1 + ridge * (isl.volcano ? 0.085 : 0.045) * Math.sin(Math.min(1, d * 1.6) * Math.PI);
    if (isl.volcano) {
      // Crater bowl: rim stays at full peak, floor dips where the lava sits.
      y -= isl.peak * 0.16 * Math.exp(-Math.pow(d / 0.085, 2));
    }
    h = Math.max(h, y);
  }
  const rw = world.runway;
  // The whole final-approach corridor is flattened, not just the strip: a
  // pilot descending to Runway 09 must not meet a hillside before the threshold.
  if (Math.abs(x - rw.x) < rw.width * 1.9 && z > rw.z - rw.length / 2 - 760 && z < rw.z + rw.length / 2 + 160) h = Math.min(h, 6);
  // The cargo village sits on a flattened shore clearing, so the painted
  // target and the crate both rest on the real ground, never inside the hill.
  const dz = world.dropZone;
  if (dz && Math.hypot(x - dz.x, z - dz.z) < dz.r * 1.25) h = Math.min(h, 16);
  return h;
}
