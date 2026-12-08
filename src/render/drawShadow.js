// src/render/drawShadow.js — Desenha a sombra de um objeto no campo (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais já expostas: P3, onScr, STAD, cam, CX, CY, clamp, hypot, shade, pick.
export function drawShadow(g, x, y, r) {
  const q = P3(x, y, 0);
  if (!onScr(q, 70)) return;
  const sky = STAD ? STAD.sky : 'night';
  const S = cam.S;
  const wd = 0.25 * r / 0.42;
  const ga = g.globalAlpha;
  g.save();
  g.transform(S, -0.5 * S, S, 0.5 * S, CX - S * (cam.x + cam.y), CY + 0.5 * S * (cam.x - cam.y));
  g.fillStyle = '#000';
  const sh = (dx, dy, len, a) => {
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    g.globalAlpha = ga * a;
    g.save();
    g.translate(x + ux * len * 0.45, y + uy * len * 0.45);
    g.rotate(Math.atan2(uy, ux));
    g.scale(len * 0.55, wd);
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.restore();
  };
  if (sky === 'night') {
    const L2 = STAD && STAD.lights === 3 ? SHT3 : STAD && STAD.lights === 1 ? SHT1 : SHT0;
    for (const t of L2) {
      const dx = x - t[0], dy = y - t[1];
      sh(dx, dy, Math.max(0.9, Math.min(3, 1.8 * Math.hypot(dx, dy) / t[2])) * 0.7, 0.13);
    }
  } else if (sky === 'dusk') {
    sh(0.45, 1, 2.8, 0.22);
  } else {
    sh(0.4, 1, 1.05, 0.24);
  }
  g.globalAlpha = ga * 0.26;
  g.beginPath();
  g.ellipse(x, y, r * 0.55, r * 0.55, 0, 0, 7);
  g.fill();
  g.restore();
}