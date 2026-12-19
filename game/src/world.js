// Archipelago world: islands, volcanoes, runway, golden rings and coins in world metres.
export const WORLD = { size: 5200, seaLevel: 0 };

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildWorld() {
  const rnd = seeded(20261219);
  const islands = [
    { x: -650, z: 900, r: 620, name: "Pulau Karang", peak: 150 },
    { x: 750, z: 1500, r: 760, name: "Pulau Rimba", peak: 210 },
    { x: -250, z: 2350, r: 880, name: "Gunung Api Biru", peak: 430, volcano: true },
    { x: 1050, z: 3100, r: 700, name: "Pulau Sawah", peak: 130 },
    { x: -1050, z: 3500, r: 820, name: "Pulau Danau", peak: 190 },
    { x: 150, z: 4300, r: 980, name: "Pulau Merdeka", peak: 240 },
    { x: -1500, z: 1200, r: 520, name: "Pulau Kecil", peak: 90 },
    { x: 1650, z: 2400, r: 560, name: "Pulau Pasir", peak: 80 },
  ];
  const trees = [];
  for (const isl of islands) {
    const n = Math.floor(isl.r / 9);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * isl.r * 0.82;
      trees.push({ x: isl.x + Math.cos(a) * d, z: isl.z + Math.sin(a) * d, s: 14 + rnd() * 22, tone: rnd() });
    }
  }
  const houses = [];
  for (let i = 0; i < 46; i++) {
    const isl = islands[i % islands.length];
    const a = rnd() * Math.PI * 2, d = isl.r * (0.35 + rnd() * 0.4);
    houses.push({ x: isl.x + Math.cos(a) * d, z: isl.z + Math.sin(a) * d, s: 16 + rnd() * 14, roof: ["#e4572e", "#f2a541", "#c73e54", "#2a9d8f"][i % 4] });
  }
  const rings = [
    { x: 0, y: 260, z: 650 }, { x: -320, y: 330, z: 1250 }, { x: 260, y: 300, z: 1850 },
    { x: 620, y: 390, z: 2450 }, { x: 80, y: 460, z: 3050 }, { x: -560, y: 380, z: 3600 },
    { x: -120, y: 300, z: 4150 }, { x: 240, y: 240, z: 4650 },
  ].map((r, i) => ({ ...r, r: 92, done: false, index: i }));
  const coins = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 1; k <= 3; k++) {
      const t = k / 4, a = rings[i], b = rings[i + 1];
      coins.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 36, z: a.z + (b.z - a.z) * t, taken: false, spin: rnd() * 6 });
    }
  }
  const clouds = [];
  for (let i = 0; i < 70; i++) clouds.push({ x: (rnd() - 0.5) * 5200, y: 520 + rnd() * 420, z: rnd() * 5400, s: 90 + rnd() * 190 });
  const runway = { x: 240, z: 5050, length: 760, width: 92, heading: 0 };
  return { islands, trees, houses, rings, coins, clouds, runway };
}

export function groundHeight(world, x, z) {
  let h = 0;
  for (const isl of world.islands) {
    const d = Math.hypot(x - isl.x, z - isl.z) / isl.r;
    if (d < 1) h = Math.max(h, isl.peak * Math.pow(1 - d * d, 1.35));
  }
  const rw = world.runway;
  if (Math.abs(x - rw.x) < rw.width && Math.abs(z - rw.z) < rw.length / 2 + 120) h = Math.min(h, 6);
  return h;
}
