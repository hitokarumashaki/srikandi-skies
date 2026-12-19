// Chase-camera renderer: bright sky, turquoise sea, green islands, volcano, runway and rings.
import { groundHeight } from "./world.js";
import { drawAircraft, drawStar } from "./aircraft.js";

export function makeCamera(W, H, plane) {
  const f = H * 1.18, cx = W / 2;
  const horizon = H * 0.44 + plane.pitch * H * 0.34;
  const sin = Math.sin(plane.heading), cos = Math.cos(plane.heading);
  return {
    f, cx, horizon,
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
  if (pts.length < 3 || pts.some(p => !p)) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

export function renderScene(ctx, W, H, world, plane, t) {
  const cam = makeCamera(W, H, plane);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon + H * 0.25);
  sky.addColorStop(0, "#2f9df4"); sky.addColorStop(0.55, "#79c9f7"); sky.addColorStop(1, "#dff6ff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun with rays
  const sunX = W * 0.84, sunY = H * 0.13;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, "rgba(255,246,180,.95)"); glow.addColorStop(1, "rgba(255,246,180,0)");
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fillStyle = "#fff3a6"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#ffd166"; ctx.stroke();

  ctx.save();
  ctx.translate(W / 2, H * 0.52); ctx.rotate(-plane.roll * 0.42); ctx.translate(-W / 2, -H * 0.52);
  // sea
  const sea = ctx.createLinearGradient(0, cam.horizon, 0, H);
  sea.addColorStop(0, "#37c8d9"); sea.addColorStop(0.35, "#1597c4"); sea.addColorStop(1, "#0b6fa8");
  ctx.fillStyle = sea; ctx.fillRect(-W * 0.4, cam.horizon, W * 1.8, H);
  // sparkling wave flecks, drifting with the world
  ctx.fillStyle = "rgba(255,255,255,.5)";
  for (let i = 0; i < 90; i++) {
    const wx = ((i * 613) % 4400) - 2200 + Math.floor(plane.x / 4400) * 0;
    const wz = plane.z + 260 + ((i * 389) % 2600);
    const p = cam.project(plane.x + wx * 0.7, 0, wz);
    if (p && p.y > cam.horizon && p.y < H) ctx.fillRect(p.x, p.y, Math.max(3, 26 * p.scale), 2.5);
  }
  // distant island silhouettes on the horizon
  ctx.fillStyle = "rgba(64,145,160,.55)";
  for (const [fx, fw, fh] of [[0.06, 0.24, 46], [0.34, 0.18, 30], [0.66, 0.27, 54], [0.9, 0.2, 36]]) {
    ctx.beginPath();
    ctx.moveTo(W * fx - W * fw / 2, cam.horizon + 3);
    ctx.quadraticCurveTo(W * fx, cam.horizon - fh, W * fx + W * fw / 2, cam.horizon + 3);
    ctx.closePath(); ctx.fill();
  }

  const dist = o => Math.hypot(o.x - plane.x, o.z - plane.z);
  // islands far to near: sand rim, green body, peak / volcano cone
  for (const isl of [...world.islands].sort((a, b) => dist(b) - dist(a))) {
    if (dist(isl) > 4600) continue;
    for (const [scale, color] of [[1.06, "#ffe3a3"], [0.94, "#35b558"], [0.68, "#1e8f46"], [0.4, "#157347"]]) {
      const pts = [];
      for (let i = 0; i <= 26; i++) {
        const a = i / 26 * Math.PI * 2;
        const x = isl.x + Math.cos(a) * isl.r * scale, z = isl.z + Math.sin(a) * isl.r * scale;
        pts.push(cam.project(x, groundHeight(world, x, z) * (scale < 0.5 ? 1 : 0.55), z));
      }
      if (pts.every(Boolean)) poly(ctx, pts, color);
    }
    const peak = cam.project(isl.x, isl.peak, isl.z);
    const baseL = cam.project(isl.x - isl.r * 0.30, 0, isl.z);
    const baseR = cam.project(isl.x + isl.r * 0.30, 0, isl.z);
    if (peak && baseL && baseR && isl.peak > 120) {
      poly(ctx, [baseL, peak, baseR], isl.volcano ? "#7a5c48" : "#1c7a3f");
      if (isl.volcano) {
        const lip = cam.project(isl.x, isl.peak - 26, isl.z);
        if (lip) {
          ctx.beginPath(); ctx.ellipse(lip.x, lip.y, 105 * lip.scale, 26 * lip.scale, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#ff6b35"; ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.8)";
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.ellipse(peak.x + i * 55 * peak.scale, peak.y - 26 - i * 62 * peak.scale, (58 + i * 26) * peak.scale, (30 + i * 13) * peak.scale, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    const label = cam.project(isl.x, isl.peak + 70, isl.z);
    if (label && label.fwd < 2800 && label.fwd > 500) {
      ctx.font = `700 ${Math.max(13, Math.min(24, 900 * label.scale))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(4,47,66,.75)";
      ctx.strokeText(isl.name, label.x, label.y);
      ctx.fillStyle = "#ffffff"; ctx.fillText(isl.name, label.x, label.y);
    }
  }
  // rice-terrace stripes on the near island slopes
  ctx.strokeStyle = "rgba(190,242,100,.55)"; ctx.lineWidth = 3;
  for (const isl of world.islands) {
    if (dist(isl) > 2200) continue;
    for (const scale of [0.8, 0.62, 0.46]) {
      ctx.beginPath(); let started = false;
      for (let i = 0; i <= 26; i++) {
        const a = i / 26 * Math.PI * 2;
        const x = isl.x + Math.cos(a) * isl.r * scale, z = isl.z + Math.sin(a) * isl.r * scale;
        const p = cam.project(x, groundHeight(world, x, z) + 3, z);
        if (!p) { started = false; continue; }
        started ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); started = true;
      }
      ctx.stroke();
    }
  }
  // trees and village houses
  for (const tree of world.trees) {
    const d = dist(tree); if (d > 1900 || d < 170) continue;
    const base = cam.project(tree.x, groundHeight(world, tree.x, tree.z), tree.z);
    if (!base) continue;
    const h = Math.min(96, tree.s * base.scale * 1.6);
    ctx.fillStyle = tree.tone > 0.5 ? "#0e7a3d" : "#22a355";
    ctx.beginPath(); ctx.moveTo(base.x, base.y - h); ctx.lineTo(base.x - h * 0.42, base.y); ctx.lineTo(base.x + h * 0.42, base.y);
    ctx.closePath(); ctx.fill();
  }
  for (const house of world.houses) {
    const d = dist(house); if (d > 2100 || d < 80) continue;
    const p = cam.project(house.x, groundHeight(world, house.x, house.z), house.z);
    if (!p) continue;
    const w = house.s * p.scale * 1.7, h = w * 0.62;
    ctx.fillStyle = "#fff7e6"; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.65); ctx.lineTo(p.x + w * 0.62, p.y - h);
    ctx.closePath(); ctx.fillStyle = house.roof; ctx.fill();
  }
  drawRunway(ctx, cam, world.runway, plane, t);
  // coins
  for (const coin of world.coins) {
    if (coin.taken) continue;
    const p = cam.project(coin.x, coin.y + Math.sin(t * 3 + coin.spin) * 7, coin.z);
    if (!p || p.fwd > 2400) continue;
    const r = Math.max(3, 17 * p.scale * Math.abs(Math.cos(t * 4 + coin.spin)) + 5 * p.scale);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, 20 * p.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd166"; ctx.fill(); ctx.lineWidth = Math.max(1.5, 4 * p.scale); ctx.strokeStyle = "#b45309"; ctx.stroke();
    drawStar(ctx, p.x, p.y, 10 * p.scale, "#b45309");
  }
  // golden rings: next one glows with a light pillar, cleared ones turn green
  const next = world.rings.find(r => !r.done);
  for (const ring of [...world.rings].sort((a, b) => dist(b) - dist(a))) {
    const p = cam.project(ring.x, ring.y, ring.z);
    if (!p || p.fwd > 3400) continue;
    const r = ring.r * p.scale;
    if (ring === next) {
      const foot = cam.project(ring.x, 0, ring.z);
      if (foot) {
        const beam = ctx.createLinearGradient(0, p.y, 0, foot.y);
        beam.addColorStop(0, "rgba(255,209,102,.55)"); beam.addColorStop(1, "rgba(255,209,102,0)");
        ctx.fillStyle = beam; ctx.fillRect(p.x - r * 0.16, p.y, r * 0.32, foot.y - p.y);
      }
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(3, 17 * p.scale);
    ctx.strokeStyle = ring.done ? "#2ee66b" : ring === next ? "#ffb703" : "rgba(255,183,3,.72)";
    ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, 6 * p.scale); ctx.strokeStyle = "#fff7d6"; ctx.stroke();
    if (r > 26) {
      ctx.font = `900 ${Math.min(44, r * 0.5)}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 6; ctx.strokeStyle = "rgba(120,53,15,.85)";
      ctx.strokeText(String(ring.index + 1), p.x, p.y - r - 16 * p.scale);
      ctx.fillStyle = "#ffffff"; ctx.fillText(String(ring.index + 1), p.x, p.y - r - 16 * p.scale);
      ctx.textBaseline = "alphabetic";
    }
  }
  // clouds
  for (const cloud of world.clouds) {
    const p = cam.project(cloud.x, cloud.y, cloud.z);
    if (!p || p.fwd > 3600 || p.fwd < 520) continue;
    const w = cloud.s * p.scale * 1.35;
    ctx.fillStyle = "rgba(255,255,255,.88)";
    for (const [ox, oy, ow] of [[-0.34, 0.08, 0.62], [0, -0.1, 0.85], [0.36, 0.06, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w, ow * w / 2, ow * w / 4.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  drawAircraft(ctx, W, H, plane, t);
  return cam;
}

function drawRunway(ctx, cam, rw, plane, t) {
  const hw = rw.width / 2, hl = rw.length / 2;
  const nearZ = Math.max(rw.z - hl, plane.z + 36);
  const corners = [
    cam.project(rw.x - hw, 4, nearZ), cam.project(rw.x + hw, 4, nearZ),
    cam.project(rw.x + hw, 4, rw.z + hl), cam.project(rw.x - hw, 4, rw.z + hl),
  ];
  if (corners.some(p => !p)) return;
  poly(ctx, corners, "#334155", "#f8fafc");
  // threshold bars + centreline dashes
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
  // edge lights
  for (let i = 0; i <= 10; i++) {
    for (const side of [-1, 1]) {
      const p = cam.project(rw.x + side * (hw + 7), 10, rw.z - hl + i * (rw.length / 10));
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(9, Math.max(2, 7 * p.scale)), 0, Math.PI * 2);
      ctx.fillStyle = (Math.floor(t * 2) + i) % 2 ? "#ffd166" : "#fff3a6"; ctx.fill();
    }
  }
  const sign = cam.project(rw.x, 90, rw.z - hl - 40);
  if (sign && sign.fwd < 2600) {
    ctx.font = `900 ${Math.max(15, Math.min(34, 1500 * sign.scale))}px system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(4,47,66,.8)";
    ctx.strokeText("✈ RUNWAY 09", sign.x, sign.y);
    ctx.fillStyle = "#ffffff"; ctx.fillText("✈ RUNWAY 09", sign.x, sign.y);
  }
}
