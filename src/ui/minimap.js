// src/ui/minimap.js — Minimapa (Fase 4)
// Desenha um mini mapa do campo na tela.
// Recebe o contexto 2D (g) como primeiro parâmetro.
export function minimap(g) {
  if (!S || !M) return;
  const u = S.u || 1;
  const pad = 10 * u;
  const size = 140 * u;
  const half = size / 2;

  // Fundo escuro
  g.fillStyle = 'rgba(0,0,0,0.7)';
  g.fillRect(640 - size - pad, pad, size, size);

  // Campo miniatura
  g.strokeStyle = '#173d22';
  g.lineWidth = 2 * u;
  g.strokeRect(640 - size - pad + 2 * u, pad + 2 * u, size - 4 * u, size - 4 * u);

  // Bola posição
  if (MO && MO.ball) {
    const bx = 640 - size - pad + 2 * u + (MO.ball.x / 105) * (size - 4 * u);
    const by = pad + 2 * u + (1 - MO.ball.y / 68) * (size - 4 * u); // inverter Y
    g.fillStyle = '#ffd23a';
    g.beginPath();
    g.arc(bx, by, 5 * u, 0, 2 * Math.PI);
    g.fill();
  }

  // Jogadores (resumido)
  if (MO && MO.pl) {
    g.fillStyle = '#fff';
    MO.pl.slice(0, 5).forEach(p => {
      if (p.x !== undefined && p.y !== undefined) {
        const px = 640 - size - pad + 2 * u + (p.x / 105) * (size - 4 * u);
        const py = pad + 2 * u + (1 - p.y / 68) * (size - 4 * u);
        g.fillRect(px - 3 * u, py - 3 * u, 6 * u, 6 * u);
      }
    });
  }
}