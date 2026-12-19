// The hero aircraft from a chase camera behind and above it, looking along the
// entry line to the next ring. The fuselage is strongly foreshortened — nose
// small and far toward the horizon, tail wide and near the camera — so the
// plane reads as flying away from us into the ring, never as a vertical
// top-down rocket. Wings span wide and near-horizontal with a slight sweep;
// banking shows as roll of the whole airframe, pitch as a gentle rise/fall of
// the nose, and yaw skew plus a sideways offset show sideslip in a turn.
export function drawAircraft(ctx, W, H, plane, t, view = {}) {
  const slip = Math.max(-0.4, Math.min(0.4, plane.sideslip || 0));
  const turn = Math.max(-0.6, Math.min(0.6, plane.headingRate || 0));
  // Where the nose sits against the camera's ring-entry line: when the pilot is
  // still turning in, the plane hangs off-centre and yaws toward its travel.
  const offLine = Math.max(-0.45, Math.min(0.45, view.offLine || 0));
  const cx = W / 2 + slip * W * 0.05; // centred on its own track; the ring moves, not the plane
  const climbTilt = Math.max(-0.3, Math.min(0.3, (plane.climb || 0) / 130));
  const cy = H * (H < 500 ? 0.64 : 0.72) - plane.pitch * H * 0.045 - climbTilt * H * 0.025;
  const s = Math.min(W, H * 1.55) / 2080;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.88 + slip * 0.35);
  // Yaw skew: the airframe shears a touch toward the direction of travel.
  ctx.transform(1, 0, -slip * 0.4 - turn * 0.12, 1, 0, 0);
  ctx.scale(s, s * (1 + plane.pitch * 0.1));

  // Wingtip contrails streaming back toward the camera, widening as they come.
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(side * 405, 45, side * 475, 215);
    grad.addColorStop(0, "rgba(255,255,255,.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 398, 42);
    ctx.quadraticCurveTo(side * (438 + turn * 55), 125, side * (482 + turn * 80), 212);
    ctx.lineTo(side * (404 + turn * 62), 212);
    ctx.quadraticCurveTo(side * 402, 120, side * 378, 56);
    ctx.closePath(); ctx.fill();
  }

  // Main wings: wide, near-horizontal, swept slightly back toward the camera.
  // The chord is thin because we see them almost edge-on from behind-above.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 26, -20); ctx.lineTo(side * 408, 2); ctx.lineTo(side * 440, 22);
    ctx.lineTo(side * 410, 38); ctx.lineTo(side * 38, 24); ctx.closePath();
    const g = ctx.createLinearGradient(0, -40, 0, 80);
    g.addColorStop(0, "#ff7a5c"); g.addColorStop(0.45, "#e02b3c"); g.addColorStop(1, "#7d0e22");
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = "#4d0814"; ctx.stroke();
    ctx.save(); ctx.clip();
    // Batik mega-mendung swirls in gold and teal across the wing — Srikandi's colours.
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const bx = side * (118 + i * 76), by = 2 + i * 11;
      ctx.strokeStyle = i % 2 ? "rgba(45,212,191,.85)" : "rgba(255,209,102,.9)";
      ctx.beginPath(); ctx.ellipse(bx, by, 30 - i * 3, 15 - i * 1.5, side * 0.16, Math.PI * 0.1, Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx, by, 17 - i * 2, 8 - i, side * 0.16, Math.PI * 1.05, Math.PI * 2.65); ctx.stroke();
    }
    // Sunlit leading edge, shadowed trailing edge.
    ctx.fillStyle = "rgba(255,224,178,.55)";
    ctx.beginPath();
    ctx.moveTo(side * 30, -38); ctx.lineTo(side * 402, 22); ctx.lineTo(side * 410, 34); ctx.lineTo(side * 36, -24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(40,2,10,.35)";
    ctx.beginPath();
    ctx.moveTo(side * 44, 42); ctx.lineTo(side * 406, 74); ctx.lineTo(side * 398, 58); ctx.lineTo(side * 42, 28);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // White tip with a gold band.
    ctx.beginPath();
    ctx.moveTo(side * 340, -4); ctx.lineTo(side * 408, 0); ctx.lineTo(side * 440, 22);
    ctx.lineTo(side * 410, 38); ctx.lineTo(side * 340, 30); ctx.closePath();
    ctx.fillStyle = "#fffaf0"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffb703";
    ctx.beginPath();
    ctx.moveTo(side * 330, -5); ctx.lineTo(side * 344, -4); ctx.lineTo(side * 344, 31); ctx.lineTo(side * 330, 29);
    ctx.closePath(); ctx.fill();
    // Aileron hinge and roundel, flattened by the viewing angle.
    ctx.strokeStyle = "rgba(70,5,15,.5)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(side * 150, -18); ctx.lineTo(side * 150, 48); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(side * 246, 26, 27, 15, side * 0.14, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(side * 246, 26, 19, 10.5, side * 0.14, 0, Math.PI * 2); ctx.fillStyle = "#d7263d"; ctx.fill();
    ctx.save(); ctx.translate(side * 246, 26); ctx.scale(1, 0.55); drawStar(ctx, 0, 0, 10, "#ffd166"); ctx.restore();
  };
  wing(-1); wing(1);

  // Tailplanes near the camera, wider apart and lower than the main wing.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 20, 72); ctx.lineTo(side * 184, 102); ctx.lineTo(side * 198, 126); ctx.lineTo(side * 26, 112);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 70, 0, 128);
    g.addColorStop(0, "#f0444f"); g.addColorStop(1, "#8f1225");
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = "#4d0814"; ctx.stroke();
    ctx.fillStyle = "rgba(255,224,178,.45)";
    ctx.beginPath();
    ctx.moveTo(side * 20, 72); ctx.lineTo(side * 184, 102); ctx.lineTo(side * 188, 110); ctx.lineTo(side * 22, 82);
    ctx.closePath(); ctx.fill();
  }

  // Fuselage, foreshortened: a short teardrop from the small distant nose at
  // the horizon side down to the wide tail facing us. Pitch nudges the nose
  // up or down a little; it never stretches into a vertical climb.
  const noseY = -112 - plane.pitch * 22;
  const body = ctx.createLinearGradient(-60, 0, 60, 0);
  body.addColorStop(0, "#8fa6bd"); body.addColorStop(0.3, "#ffffff");
  body.addColorStop(0.58, "#fdf6ec"); body.addColorStop(1, "#7e93ab");
  ctx.beginPath();
  ctx.moveTo(0, noseY);
  ctx.bezierCurveTo(22, noseY + 30, 34, -52, 38, 6);
  ctx.bezierCurveTo(41, 52, 33, 96, 17, 118);
  ctx.lineTo(-17, 118);
  ctx.bezierCurveTo(-33, 96, -41, 52, -38, 6);
  ctx.bezierCurveTo(-34, -52, -22, noseY + 30, 0, noseY);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = "#26384d"; ctx.stroke();
  // Red cheatline with a gold pinstripe, wrapping the rear fuselage.
  ctx.beginPath();
  ctx.moveTo(-39, 8); ctx.quadraticCurveTo(0, 24, 39, 8); ctx.lineTo(37, 44);
  ctx.quadraticCurveTo(0, 58, -37, 44); ctx.closePath();
  ctx.fillStyle = "#d7263d"; ctx.fill();
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(-37, 47); ctx.quadraticCurveTo(0, 61, 37, 47); ctx.lineTo(36, 55);
  ctx.quadraticCurveTo(0, 68, -36, 55); ctx.closePath(); ctx.fill();
  // Panel lines converging toward the nose — perspective doing the talking.
  ctx.strokeStyle = "rgba(38,56,77,.35)"; ctx.lineWidth = 3;
  for (const px of [-32, 32]) {
    ctx.beginPath(); ctx.moveTo(px * 0.4, noseY + 44); ctx.quadraticCurveTo(px, 20, px * 0.62, 104); ctx.stroke();
  }

  // Propeller blur disc at the nose, shimmering with throttle.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, noseY + 6, 58, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(230,240,250,${0.16 + plane.throttle * 0.2})`; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, noseY + 6, 34, 8, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(38,56,77,.35)"; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, noseY + 8, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#d7263d"; ctx.fill();
  ctx.restore();

  // Canopy: a compact glass teardrop just behind the nose, sky reflected.
  const canopy = ctx.createLinearGradient(0, noseY + 14, 0, -34);
  canopy.addColorStop(0, "#ffe3b3"); canopy.addColorStop(0.32, "#7cc7e8");
  canopy.addColorStop(0.68, "#1d6fa8"); canopy.addColorStop(1, "#0d2f52");
  ctx.beginPath();
  ctx.moveTo(0, noseY + 16);
  ctx.bezierCurveTo(24, noseY + 34, 31, -74, 27, -44);
  ctx.quadraticCurveTo(0, -30, -27, -44);
  ctx.bezierCurveTo(-31, -74, -24, noseY + 34, 0, noseY + 16);
  ctx.closePath(); ctx.fillStyle = canopy; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = "#0b2745"; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-10, noseY + 58, 6, 22, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, -58, 4, 12, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,209,102,.55)"; ctx.fill();

  // Vertical fin rising toward the camera from the tail: seen almost edge-on,
  // a slim red ridge with a gold star, leaning with the bank.
  ctx.beginPath();
  ctx.moveTo(-8, 118); ctx.lineTo(-5, 34); ctx.quadraticCurveTo(2, 22, 10, 32); ctx.lineTo(17, 118);
  ctx.closePath();
  const fin = ctx.createLinearGradient(-8, 0, 17, 0);
  fin.addColorStop(0, "#ff5a4e"); fin.addColorStop(1, "#8f1225");
  ctx.fillStyle = fin; ctx.fill(); ctx.strokeStyle = "#4d0814"; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); ctx.translate(4, 76); ctx.scale(0.62, 1); drawStar(ctx, 0, 0, 15, "#ffd166"); ctx.restore();

  // Tail cone, engine glow scaled by throttle, and blinking nav lights.
  ctx.beginPath(); ctx.ellipse(0, 118, 21, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#26384d"; ctx.fill();
  const glowR = 9 + plane.throttle * 15;
  const glow = ctx.createRadialGradient(0, 122, 2, 0, 122, glowR * 2.1);
  glow.addColorStop(0, "rgba(255,190,90,.95)"); glow.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 122, glowR * 2.1, 0, Math.PI * 2); ctx.fill();
  const blink = (t % 1) < 0.55;
  for (const [lx, color] of [[-430, "#ff2d55"], [430, "#2ee66b"]]) {
    ctx.beginPath(); ctx.arc(lx, 52, blink ? 16 : 10, 0, Math.PI * 2);
    ctx.fillStyle = color + "55"; ctx.fill();
    ctx.beginPath(); ctx.arc(lx, 52, blink ? 9.5 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 126, 6, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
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
