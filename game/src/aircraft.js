// The hero aircraft: a big red-and-white chase-view plane, banked with the flight model.
export function drawAircraft(ctx, W, H, plane, t) {
  const cx = W / 2, cy = H * 0.70 - plane.pitch * H * 0.10;
  const s = Math.min(W, H * 1.55) / 1300;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);
  ctx.scale(s, s);
  // exhaust / slipstream
  const grad = ctx.createLinearGradient(0, 40, 0, 230);
  grad.addColorStop(0, "rgba(255,255,255,.55)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 330, 58); ctx.lineTo(side * 392, 225); ctx.lineTo(side * 300, 225); ctx.lineTo(side * 268, 66);
    ctx.closePath(); ctx.fill();
  }
  // main wing (red top, white tips, gold trim)
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 38, 6); ctx.lineTo(side * 398, 74); ctx.lineTo(side * 430, 104);
    ctx.lineTo(side * 404, 132); ctx.lineTo(side * 52, 82); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, 140);
    g.addColorStop(0, "#ff5a4e"); g.addColorStop(0.55, "#d7263d"); g.addColorStop(1, "#8f1225");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#5e0b18"; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 330, 58); ctx.lineTo(side * 398, 74); ctx.lineTo(side * 430, 104); ctx.lineTo(side * 404, 132); ctx.lineTo(side * 330, 112);
    ctx.closePath(); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(side > 0 ? 120 : -330, 52, 210, 10);
    // aileron line + roundel
    ctx.strokeStyle = "rgba(70,5,15,.55)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 150, 34); ctx.lineTo(side * 150, 96); ctx.stroke();
    ctx.beginPath(); ctx.arc(side * 245, 72, 27, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 245, 72, 19, 0, Math.PI * 2); ctx.fillStyle = "#d7263d"; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 245, 72, 9, 0, Math.PI * 2); ctx.fillStyle = "#ffd166"; ctx.fill();
  };
  wing(-1); wing(1);
  // tailplanes
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 24, 128); ctx.lineTo(side * 178, 168); ctx.lineTo(side * 190, 192); ctx.lineTo(side * 30, 176);
    ctx.closePath(); ctx.fillStyle = "#e63946"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#5e0b18"; ctx.stroke();
  }
  // fuselage, seen from behind-above: nose far, tail near
  const body = ctx.createLinearGradient(-70, 0, 70, 0);
  body.addColorStop(0, "#cfd8e3"); body.addColorStop(0.32, "#ffffff"); body.addColorStop(0.62, "#f4f7fb"); body.addColorStop(1, "#9fb2c8");
  ctx.beginPath();
  ctx.moveTo(0, -238);
  ctx.bezierCurveTo(46, -190, 58, -90, 56, 20);
  ctx.bezierCurveTo(54, 105, 38, 168, 18, 198);
  ctx.lineTo(-18, 198);
  ctx.bezierCurveTo(-38, 168, -54, 105, -56, 20);
  ctx.bezierCurveTo(-58, -90, -46, -190, 0, -238);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = "#334155"; ctx.stroke();
  // red cheatline
  ctx.beginPath();
  ctx.moveTo(-55, -28); ctx.quadraticCurveTo(0, 2, 55, -28); ctx.lineTo(53, 26); ctx.quadraticCurveTo(0, 54, -53, 26);
  ctx.closePath(); ctx.fillStyle = "#d7263d"; ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-54, 30, 108, 8);
  // canopy with sky reflection
  const canopy = ctx.createLinearGradient(0, -205, 0, -70);
  canopy.addColorStop(0, "#bfe9ff"); canopy.addColorStop(0.45, "#2b7bbb"); canopy.addColorStop(1, "#123a5f");
  ctx.beginPath();
  ctx.moveTo(0, -208);
  ctx.bezierCurveTo(34, -178, 40, -118, 34, -74);
  ctx.quadraticCurveTo(0, -54, -34, -74);
  ctx.bezierCurveTo(-40, -118, -34, -178, 0, -208);
  ctx.closePath(); ctx.fillStyle = canopy; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#0f2c47"; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-13, -150, 9, 42, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill();
  // vertical fin with gold star
  ctx.beginPath();
  ctx.moveTo(-8, 196); ctx.lineTo(0, 62); ctx.lineTo(14, 60); ctx.lineTo(24, 196);
  ctx.closePath(); ctx.fillStyle = "#d7263d"; ctx.fill(); ctx.strokeStyle = "#5e0b18"; ctx.lineWidth = 4; ctx.stroke();
  drawStar(ctx, 7, 128, 17, "#ffd166");
  // tail cone + nav lights
  ctx.beginPath(); ctx.ellipse(0, 198, 20, 13, 0, 0, Math.PI * 2); ctx.fillStyle = "#334155"; ctx.fill();
  const blink = (t % 1) < 0.55;
  ctx.beginPath(); ctx.arc(-424, 104, blink ? 11 : 7, 0, Math.PI * 2); ctx.fillStyle = "#ff2d55"; ctx.fill();
  ctx.beginPath(); ctx.arc(424, 104, blink ? 11 : 7, 0, Math.PI * 2); ctx.fillStyle = "#2ee66b"; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 204, 7, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.restore();
}

export function drawStar(ctx, x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
