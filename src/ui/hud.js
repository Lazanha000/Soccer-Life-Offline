// src/ui/hud.js — HUD do jogo (Fase 4)
// Funções de desenho do HUD (barra lateral, placar, relógio, etc).
// Cada função recebe o contexto 2D (g) como primeiro parâmetro para permitir módulos render/ legíveis.
// Expor funções como globais para compatibilidade com o HTML original (src/legacy.js).

// Atualiza o HUD com base no estado do jogo S, M, AMB, etc.
// Esta função é chamada no loop do jogo (frame) com o contexto g atual.
export function hud(g) {
  if (!S) return;
  const u = S.u || 1; // escala --u do HTML original
  // HUD background
  g.fillStyle = 'rgba(10,16,34,0.85)';
  g.fillRect(0, 0, 640, 360); // canvas fixo 640x360

  // Logo
  g.fillStyle = '#ffc83d';
  g.font = 'bold ' + Math.round(4.2 * u) + 'px "Bebas Neue",sans-serif';
  g.textAlign = 'center';
  g.fillText('Soccer Life', 320, 60 * u);

  // Placar simples
  if (M && M.ph === 'match') {
    g.fillStyle = '#fff';
    g.font = 'bold ' + Math.round(2.6 * u) + 'px "Bebas Neue",sans-serif';
    g.textAlign = 'left';
    g.fillText('Gols: ' + (M.gol || 0), 10 * u, 100 * u);
    g.textAlign = 'right';
    g.fillText('Posse: ' + ((M.pos || 0) + '%'), 630 * u, 100 * u);
  }

  // Barra de força (simplificada)
  if (M && M.ph === 'mo' && MO && MO.ball && MO.ball.owner === MO.me) {
    const power = Math.min(1, ((MO.charge || 0) / 100) || 0);
    g.fillStyle = 'rgba(255,210,58,0.8)';
    g.fillRect(10 * u, 200 * u, 200 * u * power, 10 * u);
    g.fillStyle = '#fff';
    g.font = 'bold ' + Math.round(1.5 * u) + 'px sans-serif';
    g.fillText('Força: ' + Math.round(power * 100) + '%', 10 * u, 215 * u);
  }
}