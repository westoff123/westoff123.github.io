/* Combat Lab only. The base prisoner already carries a knife. */
(function () {
  "use strict";

  // Hand, blade angle in degrees, and off hand relative to the feet, facing left.
  const poses = {
    prisoner:       [-9.5, -14.5, 138,   8.5, -14],
    prisonerRun:    [-10,  -13,   151,   6.5, -15],
    prisonerPass:   [-8,   -16,   164,   8,   -21],
    prisonerLoad:   [ 9.5, -26.5, 197, -14,   -16],
    prisonerStrike: [-16,  -19.5, 176,   9.5, -19],
  };

  function shade(g, x, y, light, mid, dark) {
    const grad = g.createLinearGradient(x, y, -x, -y);
    grad.addColorStop(0, light);
    grad.addColorStop(0.38, mid);
    grad.addColorStop(1, dark);
    return grad;
  }

  function buckler(g) {
    g.rotate(0.16);
    g.scale(0.78, 1);
    g.lineWidth = 0.38;
    g.strokeStyle = "#241512";
    for (const r of [5.6, 4.5, 1.8]) {
      g.fillStyle = r === 4.5
        ? shade(g, -2, -4, "#a36b3e", "#744028", "#341b11")
        : shade(g, -r * 0.5, -r * 0.8, "#f6d09e", "#8a643e", "#39241b");
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (r === 4.5) {
        g.fillStyle = "#230e0866";
        for (let i = -3; i <= 3; i += 2) {
          const h = Math.sqrt(r * r - i * i);
          g.fillRect(i, -h, 0.28, h * 2);
        }
      }
    }
    g.fillStyle = "#f5d9a0";
    g.fillRect(-0.8, -1, 1, 0.6);
  }

  function weapon(g, spear) {
    // Start just beyond the fist so its fingers still wrap the grip.
    const end = spear ? 13 : 5;
    g.fillStyle = "#291913";
    g.fillRect(0.7, -1.15, end, 2.3);
    g.fillStyle = shade(g, 0, 0.8, "#f3bc79", "#985e33", "#432518");
    g.fillRect(0.7, -0.86, end, 1.72);

    g.translate(end, 0);
    g.lineWidth = 0.35;
    g.strokeStyle = "#291913";
    g.fillStyle = spear
      ? shade(g, 0, 1.5, "#fae0c6", "#b7a18e", "#3c281f")
      : shade(g, 0, 2, "#d49f64", "#90562f", "#341911");
    g.beginPath();
    g.moveTo(-1, -0.9);
    if (spear) {
      g.lineTo(0, -1.6);
      g.lineTo(5, 0);
      g.lineTo(0, 1.6);
    } else {
      g.lineTo(4, -2);
      g.lineTo(6, -1.6);
      g.lineTo(6, 1.7);
      g.lineTo(4, 2.1);
    }
    g.lineTo(-1, 0.9);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = spear ? "#ffe7cf" : "#512614";
    if (spear) g.fillRect(0, 0, 3.5, 0.25);
    else g.fillRect(4, -2, 0.7, 4);
  }

  window.drawLabGear = function (g, key, x, y, faceRight, gear, guarding) {
    const pose = poses[key];
    if (!pose || (gear !== "club" && gear !== "spear" && gear !== "shield")) return;
    const [hx, hy, angle, sx, sy] = pose;
    g.save();
    g.translate(x, y);
    if (faceRight) g.scale(-1, 1);
    if (gear === "shield") {
      if (guarding && hx < 0) g.translate(hx, hy - 0.5);
      else g.translate(sx, sy);
      buckler(g);
    } else {
      g.translate(hx, hy);
      g.rotate(angle * Math.PI / 180);
      weapon(g, gear === "spear");
    }
    g.restore();
  };
})();
