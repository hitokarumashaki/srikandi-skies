// Chase-camera renderer at golden hour: warm sky, glittering sea, shaded islands,
// a smoking volcano, fishing boats, cargo target, runway and glowing rings.
// The camera looks along the entry line to the next ring — its heading blends from
// the plane's nose toward the ring bearing, so each ring is seen from the angle
// the pilot must enter it, and the plane yaws/offsets against that line in a turn.
import { groundHeight } from "./world.js";
import { drawAircraft, drawStar } from "./aircraft.js";

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function makeCamera(W, H, plane, world) {
  const f = H * 1.22, cx = W / 2;
  const horizon = H * 0.42 + plane.pitch * H * 0.2;
  // Stable chase camera: it follows behind the plane's own heading (lagged in
  // the flight model) and never aims at the ring. The world stays where it
  // is; the plane turns inside it and the ring slides across the frame with
  // true parallax, so steering reads as flying, not as the scenery rotating.
  const next = world ? world.rings.find(r => !r.done) : null;
  const target = next || (world ? { x: world.runway.x, z: world.runway.z - 300 } : null);
  let offLine = 0;
  const camHeading = plane.camHeading ?? plane.heading;
  if (target) {
    const bearing = Math.atan2(target.x - plane.x, target.z - plane.z);
    offLine = angleDiff(bearing, plane.heading);
  }
  const sin = Math.sin(camHeading), cos = Math.cos(camHeading);
  return {
    f, cx, horizon, offLine, camHeading,
    project(x, y, z) {
      const dx = x - plane.x, dz = z - plane.z;
      const fwd = dx * sin + dz * cos;
      const right = dx * cos - dz * sin;
      if (fwd < 18) return null;
      return { x: cx + (right / fwd) * f, y: horizon - ((y - plane.y) / fwd) * f, fwd, scale: f / fwd };
    },
  };
}

function poly(ctx, pts, fill, stroke) {
  pts = pts.filter(Boolean); // a shape partly behind the camera still draws its visible part
  if (pts.length < 3) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

export function renderScene(ctx, W, H, world, plane, t) {
  const cam = makeCamera(W, H, plane, world);
  // Golden-hour sky: deep blue overhead melting to peach at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon + H * 0.3);
  sky.addColorStop(0, "#3a6ea8"); sky.addColorStop(0.38, "#7db3d9");
  sky.addColorStop(0.72, "#cfd9e2"); sky.addColorStop(0.9, "#f6cf9e"); sky.addColorStop(1, "#ffdfae");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Low sun fixed at a world bearing: turning swings it across the frame
  // (and behind the plane), exactly like the islands — nothing is glued
  // to the screen while the world rotates underneath it.
  const sunDiff = angleDiff(0.85, cam.camHeading);
  const sunX = W / 2 + Math.tan(Math.max(-1.25, Math.min(1.25, sunDiff))) * cam.f;
  const sunY = cam.horizon - H * 0.26;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  if (Math.abs(sunDiff) > 1.3) { /* sun behind the plane: no halo */ }
  halo.addColorStop(0, "rgba(255,214,140,.95)");
  halo.addColorStop(0.35, "rgba(255,183,102,.45)");
  halo.addColorStop(1, "rgba(255,183,102,0)");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0bc"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#ffb703"; ctx.stroke();
  // A distant flock crossing the light, anchored to a patch of sky in the
  // world: it drifts slowly east and parallaxes like everything else, so
  // turning the plane swings it across (and out of) the frame.
  ctx.strokeStyle = "rgba(23,48,74,.75)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const flockX = -1500 + ((t * 26) % 3400), flockZ = 2900;
  for (let i = 0; i < 7; i++) {
    const p = cam.project(flockX + (i - 3) * 85, 640 + (i % 3) * 26 + Math.cos(t * 2 + i * 1.7) * 5, flockZ + Math.abs(i - 3) * 60);
    if (!p || p.fwd > 4200) continue;
    const wing = Math.max(5, 17 * p.scale), flap = wing * (0.35 + Math.sin(t * 6 + i * 2.1) * 0.3);
    ctx.beginPath();
    ctx.moveTo(p.x - wing, p.y - flap); ctx.quadraticCurveTo(p.x, p.y + wing * 0.22, p.x, p.y);
    ctx.quadraticCurveTo(p.x, p.y + wing * 0.22, p.x + wing, p.y - flap);
    ctx.stroke();
  }

  ctx.save();
  // Horizon stays level while the aircraft banks against it: the pilot
  // rolls, the archipelago does not.
  // Sea: teal at the horizon deepening toward the camera.
  const sea = ctx.createLinearGradient(0, cam.horizon, 0, H);
  sea.addColorStop(0, "#b8cdd2"); sea.addColorStop(0.16, "#5fa8bc");
  sea.addColorStop(0.45, "#1d7ba3"); sea.addColorStop(0.78, "#0e5c8a"); sea.addColorStop(1, "#0a4a76");
  ctx.fillStyle = sea; ctx.fillRect(-W * 0.45, cam.horizon, W * 1.9, H);
  // Sun glitter anchored to a world grid: each sparkle sits on a fixed
  // patch of sea and streams past with parallax on any heading.
  for (let gx = -9; gx <= 9; gx++) {
    for (let gz = -9; gz <= 9; gz++) {
      const wx = Math.round(plane.x / 210) * 210 + gx * 210 + ((gx * 73 + gz * 149) % 90);
      const wz = Math.round(plane.z / 210) * 210 + gz * 210 + ((gx * 131 + gz * 57) % 90);
      if (groundHeight(world, wx, wz) > 3) continue;
      const p = cam.project(wx, 0, wz);
      if (!p || p.y < cam.horizon || p.y > H || p.fwd > 3200) continue;
      const twinkle = 0.5 + 0.5 * Math.sin(t * 3 + gx * 2.7 + gz * 1.9);
      ctx.fillStyle = `rgba(255,220,150,${0.25 + twinkle * 0.45})`;
      ctx.fillRect(p.x, p.y, Math.max(3, 34 * p.scale), 2.6);
    }
  }
  // Far island silhouettes layered on the horizon haze — real places at fixed
  // world bearings far beyond the course, projected like the near islands.
  // (They used to sit at fixed screen fractions, so they travelled with the
  // pilot's steering instead of staying put in the world.)
  for (const [fx, fz, fw, fh, alpha] of [[-3400, 5600, 1900, 340, 0.4], [-900, 6400, 1500, 260, 0.5], [1900, 6000, 2200, 380, 0.38], [3900, 5200, 1600, 300, 0.48], [-4200, 2400, 1700, 310, 0.42], [4300, 1800, 1500, 270, 0.45]]) {
    const left = cam.project(fx - fw / 2, 0, fz), peak = cam.project(fx, fh, fz), right = cam.project(fx + fw / 2, 0, fz);
    if (!left || !peak || !right) continue;
    ctx.fillStyle = `rgba(52,110,140,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.quadraticCurveTo(peak.x, peak.y, right.x, right.y);
    ctx.closePath(); ctx.fill();
  }

  const dist = o => Math.hypot(o.x - plane.x, o.z - plane.z);
  // Islands far to near as a true heightfield mesh: every vertex sits at
  // groundHeight(x, z), the same surface trees, houses and the flight model
  // use. The old stacked contour discs were drawn at 0.55x height while tree
  // bases projected at full height, so trunks floated above the painted
  // ground; now the drawn ground IS the ground, and everything planted on
  // it stays planted from every heading.
  // Sun direction (world): bearing 0.85, low golden-hour elevation.
  const sunDir = { x: Math.sin(0.85) * 0.82, y: 0.5, z: Math.cos(0.85) * 0.82 };
  for (const isl of [...world.islands].sort((a, b) => dist(b) - dist(a))) {
    const islDist = dist(isl);
    if (islDist > 4700) continue;
    // Dense mesh up close (the volcano must keep its cone volume when the
    // pilot flies right at it), coarser far away where haze eats detail.
    const near = islDist < 1900;
    const SEG = near ? 60 : 36;
    const fracs = near
      ? [0.05, 0.1, 0.16, 0.23, 0.31, 0.4, 0.5, 0.6, 0.7, 0.79, 0.87, 0.93, 0.98, 1.03, 1.1]
      : [0.14, 0.3, 0.46, 0.62, 0.76, 0.88, 0.97, 1.05, 1.13];
    const grid = fracs.map(frac => {
      const ring = [];
      for (let i = 0; i < SEG; i++) {
        const a = i / SEG * Math.PI * 2;
        const x = isl.x + Math.cos(a) * isl.r * frac, z = isl.z + Math.sin(a) * isl.r * frac;
        const y = groundHeight(world, x, z);
        ring.push({ p: cam.project(x, y, z), x, y, z, a });
      }
      return ring;
    });
    const centreY = groundHeight(world, isl.x, isl.z);
    const centre = { p: cam.project(isl.x, centreY, isl.z), x: isl.x, y: centreY, z: isl.z, a: 0 };
    const quads = [];
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      quads.push([centre, grid[0][j], grid[0][i]]);
    }
    for (let r = 0; r < fracs.length - 1; r++) {
      for (let i = 0; i < SEG; i++) {
        const j = (i + 1) % SEG;
        quads.push([grid[r][i], grid[r][j], grid[r + 1][j], grid[r + 1][i]]);
      }
    }
    const shadeQuad = pts => {
      // True slope shading: face normal from world corners dotted with the
      // sun, so gullies and crater walls light and shadow as real relief,
      // then an elevation palette (foam, sand, grass, dry scrub, ash, rock)
      // and distance haze toward the horizon colour.
      const [A, B, C] = pts;
      const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z;
      const vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const lit = Math.max(0, nx * sunDir.x + ny * sunDir.y + nz * sunDir.z);
      const y = pts.reduce((s, v) => s + v.y, 0) / pts.length;
      const fwd = Math.max(...pts.map(v => v.p ? v.p.fwd : 0));
      const haze = Math.min(0.72, Math.max(0, (fwd - 1500) / 3400));
      const steep = 1 - ny;
      let hue, sat, li;
      if (y <= 1.2) { hue = 190; sat = 30; li = 88; }                        // foam
      else if (y <= 6) { hue = 44; sat = 72; li = 74; }                      // sand
      else if (isl.volcano && y > isl.peak * 0.6) { hue = 24; sat = 34; li = 30 + (y / isl.peak) * 12; } // ash cone
      else if (steep > 0.42) { hue = 32; sat = 30; li = 38; }                // exposed rock
      else if (y > isl.peak * 0.62) { hue = 84; sat = 42; li = 40; }         // dry high scrub
      else { hue = 122 - (y / isl.peak) * 26; sat = 52; li = 36; }           // green slopes
      li += (lit - 0.42) * 30;
      sat *= 1 - haze * 0.75;
      li += haze * (72 - li);
      return `hsl(${hue} ${sat}% ${Math.max(12, Math.min(90, li))}%)`;
    };
    quads.sort((q1, q2) => {
      const f = q => Math.max(...q.map(v => v.p ? v.p.fwd : 0));
      return f(q2) - f(q1);
    });
    for (const q of quads) poly(ctx, q.map(v => v.p), shadeQuad(q));
    const peak = cam.project(isl.x, isl.peak, isl.z);
    if (peak && isl.peak > 120) {
      if (isl.volcano) {
        const lip = cam.project(isl.x, isl.peak * 0.845, isl.z);
        if (lip) {
          ctx.beginPath(); ctx.ellipse(lip.x, lip.y, 74 * lip.scale, 19 * lip.scale, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#ff6b35"; ctx.fill();
          ctx.beginPath(); ctx.ellipse(lip.x, lip.y, 44 * lip.scale, 11 * lip.scale, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#ffd166"; ctx.fill();
          // Smoke column drifting with the wind, lit warm underneath.
          for (let i = 0; i < 6; i++) {
            const rise = (t * 14 + i * 46) % 276;
            const px = peak.x + rise * 0.55 * peak.scale * 2.2;
            const py = peak.y - 24 - rise * peak.scale * 1.9;
            const pr = (26 + rise * 0.24) * peak.scale * 1.25;
            ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.55, 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,244,230,${0.82 - rise / 420})`; ctx.fill();
            ctx.beginPath(); ctx.ellipse(px, py + pr * 0.34, pr * 0.8, pr * 0.3, 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,183,102,${0.4 - rise / 700})`; ctx.fill();
          }
        }
      }
    }
    // Name label in a small pill, kept clear of the ring line above the peak.
    const label = cam.project(isl.x, isl.peak + 46, isl.z);
    if (label && label.fwd < 2600 && label.fwd > 620) {
      ctx.font = `700 ${Math.max(12, Math.min(20, 760 * label.scale))}px system-ui, sans-serif`;
      const tw = ctx.measureText(isl.name).width;
      ctx.beginPath(); ctx.roundRect(label.x - tw / 2 - 10, label.y - 17, tw + 20, 24, 12);
      ctx.fillStyle = "rgba(4,47,66,.55)"; ctx.fill();
      ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
      ctx.fillText(isl.name, label.x, label.y);
    }
  }
  // Rice-terrace contour lines catching the light.
  ctx.strokeStyle = "rgba(214,246,130,.5)"; ctx.lineWidth = 3;
  for (const isl of world.islands) {
    if (dist(isl) > 2200) continue;
    for (const scale of [0.84, 0.66, 0.5]) {
      ctx.beginPath(); let started = false;
      for (let i = 0; i <= 30; i++) {
        const a = i / 30 * Math.PI * 2;
        const x = isl.x + Math.cos(a) * isl.r * scale, z = isl.z + Math.sin(a) * isl.r * scale;
        const p = cam.project(x, groundHeight(world, x, z) + 3, z);
        if (!p) { started = false; continue; }
        started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true;
      }
      ctx.stroke();
    }
  }
  // Trees and houses in one far-to-near pass, every part projected from its
  // world spot: trunk base on the terrain vertex, trunk top at base+height
  // in the world, crown sized in world metres. No screen-space caps or fixed
  // lean — a tree grows as you approach, slides past with the island, and
  // stays rooted to its patch of ground at any heading or bank.
  const planted = [
    ...world.trees.map(o => ({ ...o, kind: "tree" })),
    ...world.houses.map(o => ({ ...o, kind: "house" })),
  ].sort((a, b) => dist(b) - dist(a));
  for (const o of planted) {
    if (dist(o) > 2600) continue;
    const base = cam.project(o.x, o.y, o.z);
    if (!base || base.x < -160 || base.x > W + 160 || base.y < -80 || base.y > H + 120) continue;
    if (o.kind === "tree") {
      const top = cam.project(o.x + o.leanX, o.y + o.s, o.z + o.leanZ);
      if (!top) continue;
      const crown = o.crown * base.scale;
      // Contact shadow on the ground the trunk stands on.
      ctx.fillStyle = "rgba(6,60,40,.3)";
      ctx.beginPath(); ctx.ellipse(base.x + crown * 0.35, base.y + crown * 0.08, crown * 0.85, crown * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(101,67,33,.95)"; ctx.lineWidth = Math.max(1.2, 2.6 * base.scale); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(base.x, base.y);
      ctx.quadraticCurveTo((base.x + top.x) / 2, (base.y + top.y) / 2, top.x, top.y);
      ctx.stroke();
      for (const [ox, oy, orad, tone] of [[0, 0, 1, "#0e7a3d"], [-0.55, 0.32, 0.72, "#22a355"], [0.58, 0.3, 0.72, "#2fbf71"], [0.1, -0.42, 0.66, "#57d977"]]) {
        ctx.beginPath();
        ctx.ellipse(top.x + ox * crown, top.y + oy * crown, orad * crown, orad * crown * 0.66, 0, 0, Math.PI * 2);
        ctx.fillStyle = o.tone > 0.5 ? tone : "#1d9e57"; ctx.fill();
      }
    } else {
      // House: floor corners and roof ridge projected from the world, so the
      // building turns with the island instead of facing the screen.
      const hw = o.s / 2, hh = o.s * 0.55, cosH = Math.cos(o.heading), sinH = Math.sin(o.heading);
      const corner = (lx, ly, lz) => cam.project(o.x + lx * cosH - lz * sinH, o.y + ly, o.z + lx * sinH + lz * cosH);
      const fl = corner(-hw, 0, -hw * 0.7), fr = corner(hw, 0, -hw * 0.7);
      const bl = corner(-hw, 0, hw * 0.7), br = corner(hw, 0, hw * 0.7);
      const tl = corner(-hw, hh, -hw * 0.7), tr = corner(hw, hh, -hw * 0.7);
      const tbl = corner(-hw, hh, hw * 0.7), tbr = corner(hw, hh, hw * 0.7);
      const ridgeF = corner(0, hh * 1.75, -hw * 0.85), ridgeB = corner(0, hh * 1.75, hw * 0.85);
      if (!fl || !fr || !bl || !br || !tl || !tr || !tbl || !tbr || !ridgeF || !ridgeB) continue;
      ctx.fillStyle = "rgba(6,60,40,.3)";
      ctx.beginPath(); ctx.ellipse(base.x + o.s * base.scale * 0.3, base.y + 2, o.s * base.scale * 0.75, o.s * base.scale * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [bl, br, tbr, tbl], "#f3e3c2");
      poly(ctx, [fl, bl, tbl, tl], "#fff7e6");
      poly(ctx, [fr, br, tbr, tr], "rgba(255,183,102,.65)");
      poly(ctx, [fl, fr, tr, tl], "#fff7e6");
      poly(ctx, [tl, ridgeF, ridgeB, tbl], o.roof);
      poly(ctx, [tr, tbr, ridgeB, ridgeF], o.roof);
    }
  }
  // Fishing boats: hull, mast and wake all projected from the boat's world
  // heading on the sea surface, so they swing with the strait as you turn.
  for (const boat of [...(world.boats || [])].sort((a, b) => dist(b) - dist(a))) {
    if (dist(boat) > 2600) continue;
    const sinB = Math.sin(boat.heading), cosB = Math.cos(boat.heading);
    const at = (along, side, y) => cam.project(boat.x + along * sinB + side * cosB, y, boat.z + along * cosB - side * sinB);
    const bow = at(boat.s * 0.62, 0, 2), sternL = at(-boat.s * 0.55, -boat.s * 0.3, 2), sternR = at(-boat.s * 0.55, boat.s * 0.3, 2);
    const mastTop = at(0, 0, boat.s * 1.05), mastFoot = at(0, 0, 3);
    if (!bow || !sternL || !sternR || !mastTop || !mastFoot) continue;
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = Math.max(1.2, 2.4 * mastFoot.scale); ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      const wake = at(-boat.s * 2.1, side * boat.s * 0.85, 0.5), from = at(-boat.s * 0.5, side * boat.s * 0.28, 0.5);
      if (wake && from) { ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(wake.x, wake.y); ctx.stroke(); }
    }
    poly(ctx, [sternL, sternR, bow], "#7c4a21");
    poly(ctx, [mastTop, mastFoot, bow], boat.sail);
    poly(ctx, [mastTop, sternL, mastFoot], "rgba(255,255,255,.9)");
  }
  drawDropZone(ctx, cam, world, plane, t);
  drawRunway(ctx, cam, world.runway, plane, t);
  // Star lanterns: glowing orbs with halos along the ring line.
  for (const coin of world.coins) {
    if (coin.taken) continue;
    const p = cam.project(coin.x, coin.y + Math.sin(t * 3 + coin.spin) * 7, coin.z);
    if (!p || p.fwd > 2400) continue;
    const r = Math.max(4, 19 * p.scale);
    const haloC = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r * 2.4);
    haloC.addColorStop(0, "rgba(255,209,102,.8)"); haloC.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = haloC;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * Math.abs(Math.cos(t * 4 + coin.spin)) + r * 0.3, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd166"; ctx.fill();
    ctx.lineWidth = Math.max(1.5, 4 * p.scale); ctx.strokeStyle = "#b45309"; ctx.stroke();
    drawStar(ctx, p.x, p.y, r * 0.55, "#b45309");
  }
  // Golden rings: the next one glows with a light pillar and entry chevrons
  // pointing down the line the pilot must fly; cleared rings turn green.
  const next = world.rings.find(r => !r.done);
  for (const ring of [...world.rings].sort((a, b) => dist(b) - dist(a))) {
    const p = cam.project(ring.x, ring.y, ring.z);
    if (!p || p.fwd > 3400 || (ring.done && p.fwd < 1450)) continue;
    const r = ring.r * p.scale;
    if (ring === next) {
      const foot = cam.project(ring.x, 0, ring.z);
      if (foot) {
        const beam = ctx.createLinearGradient(0, p.y, 0, foot.y);
        beam.addColorStop(0, "rgba(255,209,102,.5)"); beam.addColorStop(1, "rgba(255,209,102,0)");
        ctx.fillStyle = beam; ctx.fillRect(p.x - r * 0.15, p.y, r * 0.3, foot.y - p.y);
      }
      ctx.save();
      ctx.shadowColor = "rgba(255,183,3,.95)"; ctx.shadowBlur = 34;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(4, 19 * p.scale); ctx.strokeStyle = "#ffb703"; ctx.stroke();
      ctx.restore();
      // Pulsing chevrons under the ring: enter here, along this line.
      const pulse = 0.65 + Math.sin(t * 4) * 0.35;
      ctx.strokeStyle = `rgba(255,240,200,${pulse})`;
      ctx.lineWidth = Math.max(3, 9 * p.scale); ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const cy = p.y + r + (18 + i * 26) * p.scale * 2.2;
        const cw = r * (0.42 - i * 0.09);
        ctx.beginPath();
        ctx.moveTo(p.x - cw, cy); ctx.lineTo(p.x, cy + 16 * p.scale * 2); ctx.lineTo(p.x + cw, cy);
        ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(3, 16 * p.scale);
      ctx.strokeStyle = ring.done ? "rgba(46,230,107,.55)" : "rgba(255,183,3,.7)";
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, 5.5 * p.scale); ctx.strokeStyle = "#fff7d6"; ctx.stroke();
    if (r > 30) {
      const badgeY = p.y - r - 20 * p.scale;
      ctx.beginPath(); ctx.arc(p.x, badgeY, Math.max(13, r * 0.24), 0, Math.PI * 2);
      ctx.fillStyle = ring.done ? "#16a34a" : "#b45309"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#fff7d6"; ctx.stroke();
      ctx.font = `900 ${Math.max(14, r * 0.3)}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff"; ctx.fillText(String(ring.index + 1), p.x, badgeY + 1);
      ctx.textBaseline = "alphabetic";
    }
    if (ring === next && p.fwd > 240) {
      // Gate label with live distance, like a proper course marker.
      const label = `RING ${ring.index + 1}/8 · ${Math.round(Math.hypot(ring.x - plane.x, ring.z - plane.z))} m`;
      ctx.font = `800 ${Math.max(12, Math.min(17, 15 * p.scale + 9))}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const lx = p.x - tw / 2 - 9, ly = p.y - r - Math.max(52, r * 0.62);
      ctx.beginPath(); ctx.roundRect(lx, ly, tw + 18, 24, 7);
      ctx.fillStyle = "rgba(24,20,8,.78)"; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,183,3,.8)"; ctx.stroke();
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd166";
      ctx.fillText(label, p.x, ly + 17);
      // Corner brackets framing the gate.
      const b = r * 1.22, bl = Math.max(10, r * 0.34);
      ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(p.x + sx * b - sx * bl, p.y + sy * b);
        ctx.lineTo(p.x + sx * b, p.y + sy * b);
        ctx.lineTo(p.x + sx * b, p.y + sy * b - sy * bl);
        ctx.stroke();
      }
    }
  }
  // Clouds: warm-lit tops, cool shaded bellies.
  for (const cloud of world.clouds) {
    const p = cam.project(cloud.x, cloud.y, cloud.z);
    if (!p || p.fwd > 3600 || p.fwd < 1500) continue;
    const w = cloud.s * p.scale * 0.95;
    for (const [ox, oy, ow] of [[-0.34, 0.1, 0.62], [0, -0.08, 0.88], [0.37, 0.08, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w + w * 0.05, ow * w / 2, ow * w / 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(196,226,244,.55)"; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w, ow * w / 2, ow * w / 4.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,244,228,.88)"; ctx.fill();
    }
  }
  // The plane's shadow racing over sea and island below.
  const shadowAt = cam.project(plane.x + Math.sin(plane.heading) * 170 + 40, groundHeight(world, plane.x + Math.sin(plane.heading) * 170, plane.z + Math.cos(plane.heading) * 170), plane.z + Math.cos(plane.heading) * 170);
  if (shadowAt && plane.state === "flying") {
    ctx.beginPath();
    ctx.ellipse(shadowAt.x, shadowAt.y, 190 * shadowAt.scale, 34 * shadowAt.scale, -plane.roll * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(4,40,66,.32)"; ctx.fill();
  }
  ctx.restore();

  // Speed streaks at the frame edges when the plane is fast.
  if (plane.speed > 128 && plane.state === "flying") {
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const y = ((i * 173 + t * 900) % H);
      const x = side > 0 ? W - (i * 37) % 130 : (i * 41) % 130;
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - side * 46, y + 14); ctx.stroke();
    }
  }
  drawAircraft(ctx, W, H, plane, t, { offLine: cam.offLine });
  // Soft vignette to seat the scene.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, "rgba(6,32,54,0)"); vig.addColorStop(1, "rgba(6,32,54,.28)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  return cam;
}

function drawDropZone(ctx, cam, world, plane, t) {
  const dz = world.dropZone;
  if (!dz) return;
  const dzY = groundHeight(world, dz.x, dz.z) + 3;
  const centre = cam.project(dz.x, dzY, dz.z);
  if (!centre || centre.fwd > 3200) return;
  // Painted target rings on the shore, seen in perspective.
  for (const [frac, color] of [[1, "rgba(255,45,85,.85)"], [0.66, "rgba(255,255,255,.9)"], [0.36, "rgba(255,45,85,.9)"]]) {
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 28; i++) {
      const a = i / 28 * Math.PI * 2;
      const p = cam.project(dz.x + Math.cos(a) * dz.r * frac, dzY, dz.z + Math.sin(a) * dz.r * frac);
      if (!p) { started = false; continue; }
      started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true;
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  if (centre.fwd < 1500) {
    ctx.font = `900 ${Math.max(13, Math.min(22, 900 * centre.scale))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(90,10,30,.8)";
    ctx.strokeText("📦 CARGO DROP", centre.x, centre.y - 64 * centre.scale * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("📦 CARGO DROP", centre.x, centre.y - 64 * centre.scale * 2);
  }
  // The crate under its parachute once dropped.
  if (plane.crate && plane.cargo !== "aboard") {
    const p = cam.project(plane.crate.x, plane.crate.y, plane.crate.z);
    if (p) {
      const w = Math.max(10, 44 * p.scale);
      ctx.beginPath(); ctx.arc(p.x, p.y - w * 0.9, w * 0.85, Math.PI, 0);
      ctx.closePath(); ctx.fillStyle = "#ff8fa3"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#9d2449"; ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 2;
      for (const ox of [-0.8, 0, 0.8]) {
        ctx.beginPath(); ctx.moveTo(p.x + ox * w * 0.85, p.y - w * 0.9); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.fillStyle = "#b07a3f"; ctx.fillRect(p.x - w * 0.34, p.y, w * 0.68, w * 0.58);
      ctx.strokeStyle = "#6e4517"; ctx.strokeRect(p.x - w * 0.34, p.y, w * 0.68, w * 0.58);
    }
  }
}

function drawRunway(ctx, cam, rw, plane, t) {
  const hw = rw.width / 2, hl = rw.length / 2;
  const nearZ = Math.max(rw.z - hl, plane.z + 36);
  const corners = [
    cam.project(rw.x - hw, 4, nearZ), cam.project(rw.x + hw, 4, nearZ),
    cam.project(rw.x + hw, 4, rw.z + hl), cam.project(rw.x - hw, 4, rw.z + hl),
  ];
  if (corners.filter(Boolean).length < 3) return;
  // Apron grass shoulder, then the asphalt strip with a warm edge line.
  const apron = [
    cam.project(rw.x - hw * 1.9, 3, nearZ), cam.project(rw.x + hw * 1.9, 3, nearZ),
    cam.project(rw.x + hw * 1.9, 3, rw.z + hl), cam.project(rw.x - hw * 1.9, 3, rw.z + hl),
  ];
  poly(ctx, apron, "#2f9e57");
  poly(ctx, corners, "#2e3a4a", "#ffd166");
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const z = rw.z - hl + 60 + i * 78;
    const a = cam.project(rw.x - 4, 6, z), b = cam.project(rw.x + 4, 6, z + 38);
    if (a && b) ctx.fillRect(a.x, b.y, Math.max(2, b.x - a.x), Math.max(2, a.y - b.y));
  }
  for (let i = -3; i <= 3; i++) {
    const a = cam.project(rw.x + i * 12 - 3, 6, rw.z - hl + 8), b = cam.project(rw.x + i * 12 + 3, 6, rw.z - hl + 58);
    if (a && b) ctx.fillRect(a.x, b.y, Math.max(2, b.x - a.x), Math.max(2, a.y - b.y));
  }
  // PAPI glide-slope lights beside the threshold: two white, two red = on slope.
  for (let i = 0; i < 4; i++) {
    const p = cam.project(rw.x - hw - 26, 12, rw.z - hl + 90 + i * 16);
    if (!p) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(10, Math.max(2.5, 8 * p.scale)), 0, Math.PI * 2);
    ctx.fillStyle = i < 2 ? "#ffffff" : "#ff2d55"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#26384d"; ctx.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    for (const side of [-1, 1]) {
      const p = cam.project(rw.x + side * (hw + 7), 10, rw.z - hl + i * (rw.length / 10));
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(9, Math.max(2, 7 * p.scale)), 0, Math.PI * 2);
      ctx.fillStyle = (Math.floor(t * 2) + i) % 2 ? "#ffd166" : "#fff3a6"; ctx.fill();
    }
  }
  const sign = cam.project(rw.x, 96, rw.z - hl - 40);
  if (sign && sign.fwd < 2600) {
    ctx.font = `900 ${Math.max(15, Math.min(34, 1500 * sign.scale))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(4,47,66,.8)";
    ctx.strokeText("✈ RUNWAY 09", sign.x, sign.y);
    ctx.fillStyle = "#ffffff"; ctx.fillText("✈ RUNWAY 09", sign.x, sign.y);
  }
}
