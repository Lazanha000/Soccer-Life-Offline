// src/ui/bar.js — Barra de força e estatísticas (Fase 4)
// Desenha a barra de força e estatísticas do jogador.
// Recebe o contexto 2D (g) como primeiro parâmetro.
export function bar(g) {
  if (!S || !M) return;
  const u = S.u || 1;
  const x0 = 10 * u;
  const y0 = 340 * u;
  const w = 620 * u;
  const h = 20 * u;

  // Fundo da barra
  g.fillStyle = 'rgba(10,16,34,0.8)';
  g.fillRect(x0, y0, w, h);

  // Estatísticas básicas
  g.fillStyle = '#fff';
  g.font = 'bold ' + Math.round(1.2 * u) + 'px sans-serif';

  // Gols
  const gtext = 'Gols: ' + (M.gol || 0);
  g.fillText(gtext, x0, y0 + 15 * u);

  // Cartões
  const ctext = 'Cartões: Y=' + (M.yc || 0) + ' R=' + (M.rc || 0);
  g.fillText(ctext, x0 + 100 * u, y0 + 15 * u);

  // Posse
  const ptext = 'Posse: ' + ((M.pos || 0) + '%');
  g.fillText(ptext, x0 + 200 * u, y0 + 15 * u);

  // Barra de carga (se em momento de tiro)
  if (M && M.ph === 'mo' && MO && MO.ball && MO.ball.owner === MO.me && MO.charge) {
    const pct = Math.min(1, MO.charge / 100);
    g.fillStyle = 'rgba(255,210,58,0.8)';
    g.fillRect(x0 + 300 * u, y0, 200 * u * pct, h);
    g.fillStyle = '#fff';
    g.fillText('Carga: ' + Math.round(pct * 100) + '%', x0 + 300 * u, y0 + 15 * u);
  }
}