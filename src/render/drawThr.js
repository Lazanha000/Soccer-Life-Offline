// src/render/drawThr.js — Desenha a linha de passe (thru pass) (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais: MO, thrOn, isOffside, P3, hyp, TT, clamp.
export function drawThr(g) {
  if (MO.ball.owner !== MO.me) return;
  for (const p of MO.pl) {
    if (!thrOn(p)) continue;
    const off = isOffside(p, MO.ball);
    const col = off ? 'rgba(255,74,58,0.9)' : 'rgba(255,210,58,0.9)';
    const a = P3(p.x, p.y, 0);
    const e = P3(p.thr.x, p.thr.y, 0);
    g.save();
    g.strokeStyle = col;
    g.lineWidth = Math.max(2, a.s * 0.14);
    g.setLineDash([a.s * 0.5, a.s * 0.35]);
    g.lineDashOffset = -TT * a.s * 2;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(e.x, e.y);
    g.stroke();
    g.setLineDash([]);
    const dx = e.x - a.x, dy = e.y - a.y, dl = hyp(dx, dy) || 1;
    const ux = dx / dl, uy = dy / dl, h = a.s * 0.7;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(e.x + ux * h * 0.4, e.y + uy * h * 0.4);
    g.lineTo(e.x - ux * h - uy * h * 0.6, e.y - uy * h + ux * h * 0.6);
    g.lineTo(e.x - ux * h + uy * h * 0.6, e.y - uy * h - ux * h * 0.6);
    g.fill();
    g.restore();
  }
}