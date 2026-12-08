// src/ui/panel.js — Painel tático (Fase 4)
// Funções para desenhar o painel tático, formações, substituições, etc.
// Recebe o contexto 2D (g) como primeiro parâmetro.
export function panel(g) {
  if (!S || !M) return;
  const u = S.u || 1;
  const x0 = 10 * u;
  const y0 = 10 * u;
  const w = 200 * u;
  const h = 260 * u;

  // Painel de fundo
  g.fillStyle = 'rgba(10,16,34,0.9)';
  g.fillRect(x0, y0, w, h);

  // Título
  g.fillStyle = '#ffc83d';
  g.font = 'bold ' + Math.round(3 * u) + 'px "Bebas Neue",sans-serif';
  g.textAlign = 'center';
  g.fillText('Painel Tático', x0 + w / 2, y0 + 30 * u);

  // Formação simples
  g.fillStyle = '#fff';
  g.font = 'bold ' + Math.round(2 * u) + 'px sans-serif';
  g.textAlign = 'left';
  if (M && M.formation) {
    g.fillText('Formação: ' + M.formation, x0 + 10 * u, y0 + 50 * u);
  } else {
    g.fillText('Formação: 4-3-3 (padrão)', x0 + 10 * u, y0 + 50 * u);
  }

  // Substituições (resumido)
  if (M && M.subs) {
    g.fillText('Subs: ' + M.subs.length, x0 + 10 * u, y0 + 80 * u);
  } else {
    g.fillText('Subs: 0', x0 + 10 * u, y0 + 80 * u);
  }

  // Botão voltar (simulado)
  g.fillStyle = '#15171c';
  g.fillRect(x0 + 150 * u, y0 + 210 * u, 40 * u, 30 * u);
  g.fillStyle = '#ffc83d';
  g.font = 'bold ' + Math.round(2 * u) + 'px sans-serif';
  g.textAlign = 'center';
  g.fillText('Fechar', x0 + 170 * u, y0 + 235 * u);
}