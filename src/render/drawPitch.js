git status// src/render/drawPitch.js — Desenha o campo de jogo (Fase 3)
// Recebe o contexto 2D como primeiro parâmetro (g).
// Depende de globais: gq, DIRT, drawDirt, WX, GS, STAD, ptxOn, ptxGet, cam, CX, CY,
// PTX_X0, PTX_Y0, PTX_X1, PTX_Y1, rainPuddles, pitchLinesM, cornerFlag,
// sn, rn, clamp.
export function drawPitch(g) {
  if (DIRT()) { drawDirt(g); return; }
  const sn = WX && WX.k === 'snow' && GS === 'match';
  const rn = WX && WX.k === 'rain' && GS === 'match';
  gq(-40, -40, 150, 120, sn ? '#b7c3ca' : STAD && STAD.sky !== 'night' ? (rn ? '#255a2b' : '#2e6b33') : '#173d22');
  const P = ptxOn() ? ptxGet() : null;
  const S = cam.S;
  if (P) {
    g.save();
    g.transform(S, -0.5 * S, S, 0.5 * S, CX - S * (cam.x + cam.y), CY + 0.5 * S * (cam.x - cam.y));
    g.imageSmoothingEnabled = false;
    g.drawImage(P.cv, PTX_X0, PTX_Y0, PTX_X1 - PTX_X0, PTX_Y1 - PTX_Y0);
    g.restore();
  } else {
    gq(-6, -2.6, 107.6, 74, sn ? '#cdd7dc' : rn ? '#24692f' : '#2c7a39');
    for (let k = 0; k < 20; k++) {
      gq(k * 5.25, -1.5, (k + 1) * 5.25, 69.5, sn ? (k % 2 ? '#d8e0e4' : '#cdd7dc') : rn ? (k % 2 ? '#2f8040' : '#2a7539') : (k % 2 ? '#3c9649' : '#358b42'));
    }
  }
  if (rn) rainPuddles();
  const sky = STAD ? STAD.sky : 'night';
  const lc = sn ? 'rgba(40,90,170,0.85)' : sky === 'night' ? 'rgba(232,240,255,0.9)' : sky === 'dusk' ? 'rgba(255,244,222,0.92)' : 'rgba(255,255,255,0.92)';
  const ls = P ? (sn ? 'rgba(40,90,170,0.1)' : 'rgba(255,255,255,0.1)') : null;
  const sh = P && sky !== 'night' ? {
    y: sky === 'dusk' ? 9 + STAD.rows * 0.9 : 2.5 + STAD.rows * 0.45,
    c: sn ? 'rgba(32,72,140,0.85)' : sky === 'dusk' ? 'rgba(184,182,196,0.9)' : 'rgba(206,210,222,0.9)',
    m: sn ? 'rgba(36,81,155,0.85)' : sky === 'dusk' ? 'rgba(220,213,209,0.91)' : 'rgba(230,232,238,0.91)'
  } : null;
  pitchLinesM(lc, ls, sh);
  for (const [X, Y] of [[105, 0], [105, 68], [0, 0], [0, 68]]) cornerFlag(X, Y);
}