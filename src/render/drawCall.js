// src/render/drawCall.js — Desenha a indicação de chamada de passe (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais: MO, T, P3, clamp.
export function drawCall(g) {
  if (!MO || MO.callT == null || MO.t - MO.callT > 1.1) return;
  const me = MO.me;
  const q = P3(me.x, me.y, 0);
  const y = q.y - q.s * 2.4 - 16 - Math.sin((MO.t - MO.callT) * 9) * 2;
  g.save();
  g.font = 'bold ' + Math.round(Math.max(13, q.s * 0.9)) + 'px "Bebas Neue",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const t = T('callB');
  const w = g.measureText(t).width + 14;
  g.fillStyle = '#ffffff';
  g.fillRect(q.x - w / 2, y - 10, w, 20);
  g.beginPath();
  g.moveTo(q.x - 4, y + 10);
  g.lineTo(q.x + 4, y + 10);
  g.lineTo(q.x, y + 16);
  g.fill();
  g.strokeStyle = '#15171c';
  g.lineWidth = 2;
  g.strokeRect(q.x - w / 2, y - 10, w, 20);
  g.fillStyle = '#15171c';
  g.fillText(t, q.x, y + 1);
  g.restore();
}