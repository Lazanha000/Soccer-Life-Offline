// src/render/drawRef.js — Desenha o árbitro (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais: P3, R, TT, REFW, drawPlayer (global ou importado).
export function drawRef(g, r) {
  drawPlayer(g, r);
  if (TT - REFW < 0.7) {
    const q = P3(r.x, r.y, 1.62);
    R(q.x + q.s * 0.12, q.y, Math.max(2, q.s * 0.22), Math.max(1, q.s * 0.1), '#d9dde3');
  }
}