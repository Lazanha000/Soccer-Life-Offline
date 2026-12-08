// src/modes/fullteam.js — Modo Controle Total 11v11 (Fase 6)
// Camada por cima do motor AMB quando M.fullTeam está ativo.

import { clamp, hyp, rand, rr } from '../core/index.js';
import { FTK, FTMAP } from '../input/keymap.js';
import { ftWire } from '../input/touch.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX;
}

function getGP(c0) {
  if (!c0) return {};
  if (typeof c0.getGP === 'function') return c0.getGP() || {};
  return c0.GP || {};
}

function moveToPlayer(p, tx, ty, spd, dt, c0) {
  if (c0 && typeof c0.moveTo === 'function') {
    return c0.moveTo(p, tx, ty, spd, dt);
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = hyp(dx, dy);
  let vx = 0;
  let vy = 0;
  if (d > 0.08) {
    const v = spd * Math.min(1, d / 0.7);
    vx = (dx / d) * v;
    vy = (dy / d) * v;
  }
  const a = Math.min(1, dt * 7);
  p.vx += (vx - p.vx) * a;
  p.vy += (vy - p.vy) * a;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.ph += hyp(p.vx, p.vy) * dt * 2.4;
}

export function ftCharge(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  const p = M && M.fullTeam && M.ph === 'play' && M.ftMe;
  if (p && AMB && AMB.ball.owner === p && !M.ftCh) {
    M.ftCh = performance.now();
  }
}

export function ftPower(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  return clamp((performance.now() - M.ftCh) / 900, 0.25, 1);
}

export function ftRelease(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (!M || !M.ftCh) return;
  const pw = ftPower(c0);
  M.ftCh = 0;
  const gp = getGP(c0);
  ftShoot(pw, null, !!(FTK.KeyC || gp.curve), c0);
}

export function setActivePlayer(p, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  if (!p || !M || p === M.ftMe) return;
  if (M.ftMe) M.ftMe.me = false;
  M.ftMe = p;
  p.me = true;
  M.switchCooldown = 0.35;
}

export function ftSwitch(auto, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!M || !M.fullTeam || M.ph !== 'play' || M.switchCooldown > 0) return;
  const b = AMB.ball;
  const cur = M.ftMe;
  let best = null;
  let bd = 1e9;
  for (const p of AMB.pl) {
    if (p.team !== 0 || p === cur || p.role === 'gk') continue;
    const d = hyp(p.x - b.x, p.y - b.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  if (!best) return;
  if (auto && cur && bd >= hyp(cur.x - b.x, cur.y - b.y)) return;
  setActivePlayer(best, c0);
}

export function ftAutoSw(o, b, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  const cur = M.ftMe;
  if (!cur || AMB.scr) return;
  if (o && o.team === 0 && o !== cur && o.role !== 'gk') {
    setActivePlayer(o, c0);
    return;
  }
  if (
    !o &&
    b.intended &&
    b.kicker &&
    b.kicker.team === 0 &&
    b.intended.team === 0 &&
    b.intended !== cur &&
    b.intended.role !== 'gk' &&
    !b.shot
  ) {
    setActivePlayer(b.intended, c0);
    M.switchCooldown = 0.9;
    return;
  }
  if ((o && o.team === 0) || b.shot) return;
  const px = o ? b.x : b.x + b.vx * 0.35;
  const py = o ? b.y : b.y + b.vy * 0.35;
  let best = null;
  let bd = 1e9;
  for (const q of AMB.pl) {
    if (q.team !== 0 || q === cur || q.role === 'gk' || q.stun > 0) continue;
    const d = hyp(q.x - px, q.y - py);
    if (d < bd) {
      bd = d;
      best = q;
    }
  }
  const dc = hyp(cur.x - px, cur.y - py);
  if (best && (dc - bd >= 4 || (dc > 18 && bd < dc))) {
    setActivePlayer(best, c0);
    M.switchCooldown = 0.9;
  }
}

export function ftPass(lob, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!M || !M.fullTeam || M.ph !== 'play') return;
  const me = M.ftMe;
  const b = AMB && AMB.ball;
  if (!me || !b || b.owner !== me) return;
  const dv = M.ftDV || [1, 0];
  let best = null;
  let bs = 1e9;
  for (const p of AMB.pl) {
    if (p.team !== 0 || p === me || p.role === 'gk') continue;
    const dx = p.x - me.x;
    const dy = p.y - me.y;
    const D = hyp(dx, dy);
    if (D < (lob ? 12 : 4) || D > 45) continue;
    const al = (dx * dv[0] + dy * dv[1]) / D;
    const sc = D - al * 14;
    if (sc < bs) {
      bs = sc;
      best = p;
    }
  }
  if (best) c0.ambPass(me, best, !!lob);
  if (best) M.ftLPto = best;
}

export function ftShoot(pw, aim, fin, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!M || !M.fullTeam || M.ph !== 'play') return;
  const p = M.ftMe;
  const b = AMB && AMB.ball;
  if (!p || !b || b.owner !== p) return;
  const G = c0.G || 9.8;
  const dv = M.ftDV || [1, 0];
  const ay = dv[1];
  const bell = () => rr(-1, 1) + rr(-1, 1);
  const press = AMB.pl.some((q) => q.team !== p.team && hyp(q.x - p.x, q.y - p.y) < 2.5);
  const gx = 106;
  const err =
    0.2 +
    hyp(gx - b.x, 34 - b.y) * 0.02 * (fin ? 0.7 : 1) +
    (press ? 0.7 : 0) +
    Math.max(0, pw - 0.8) * 3;
  const Y = 34 + (aim != null ? aim : clamp(ay * 1.5, -1, 1)) * 3.1 + bell() * 0.5 * err;
  const D = hyp(gx - b.x, Y - b.y);
  const T = clamp(D / ((18 + pw * 14) * (fin ? 0.85 : 1)), 0.35, 2);
  const zt = Math.max(
    0.1,
    0.25 + pw * 1.6 + Math.max(0, pw - 0.8) * 6 + bell() * 0.15 * err
  );

  b.owner = null;
  b.kicker = p;
  b.kt = 0;
  b.chk = new Set();
  b.intended = null;
  b.vx = (gx - b.x) / T;
  b.vy = (Y - b.y) / T;
  b.vz = (zt + 0.5 * G * T * T) / T;
  b.curve = fin ? (Y >= 34 ? -10 : 10) : 0;
  b.vy -= 0.5 * b.curve * T;
  M.ftShooter = p;
  b.shot = true;
  b.shotTeam = 0;
  b.shotY = Y;
  b.free = 0;
  b.gkDove = false;
  p.kick = 0.3;
  p.hold = 0;
  b.sg = false;
  c0.sfxQ('shot');
}

export function ftTackle(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!M || !M.fullTeam || M.ph !== 'play') return;
  const me = M.ftMe;
  const o = AMB.ball.owner;
  if (!me || me.tkcd > 0 || me.aslide) return;
  if (o && o.team === 1 && o.role !== 'gk' && hyp(o.x - me.x, o.y - me.y) < 3.2) {
    if (rand() < 0.6) c0.ambTackleWin(me, o);
    else c0.ambTackleMiss(me, o);
    return;
  }
  const dv = M.ftDV || [1, 0];
  me.aslide = { t: 0, vx: dv[0] * 7, vy: dv[1] * 7 };
  me.tkcd = 1.2;
}

export function ftAI(rdt, o, ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!o || o.team !== 0) return;
  M.ftAiT = (M.ftAiT || 0) - rdt;
  let c1 = null;
  let d1 = 1e9;
  let c2 = null;
  let d2 = 1e9;
  for (const p of AMB.pl) {
    if (p.team !== 1 || p.role === 'gk' || p.aslide) continue;
    const d = hyp(p.x - o.x, p.y - o.y);
    if (d < d1) {
      d2 = d1;
      c2 = c1;
      d1 = d;
      c1 = p;
    } else if (d < d2) {
      d2 = d;
      c2 = p;
    }
  }
  if (c2 && d2 < 14 && d2 > 2) {
    const dx = o.x - c2.x;
    const dy = o.y - c2.y;
    const l = hyp(dx, dy) || 1;
    c2.x += (dx / l) * 2.4 * rdt;
    c2.y += (dy / l) * 2.4 * rdt;
  }
  if (c1 && d1 > 1.9 && d1 < 22) {
    const dx = o.x - c1.x;
    const dy = o.y - c1.y;
    const l = hyp(dx, dy) || 1;
    c1.x += (dx / l) * 3 * rdt;
    c1.y += (dy / l) * 3 * rdt;
  }
  if (c1 && d1 < 1.9 && M.ftAiT <= 0 && !(c1.tkcd > 0)) {
    M.ftAiT = 0.9;
    if (o.ftDrib > 0 ? rand() < 0.15 : rand() < 0.4) c0.ambTackleWin(c1, o);
    else c0.ambTackleMiss(c1, o);
  }
}

export function ftDurDeck(ctx) {
  const c0 = getCtx(ctx);
  const go = (m) => () => {
    c0.FTMIN = m;
    startFullTeamMatch(c0);
    return null;
  };
  return {
    closable: true,
    pause: false,
    cards: [
      {
        art: 'title',
        title: c0.T('fullTeamMode'),
        text: 'Duração da partida (tempo real)',
        btns: [
          { l: '5 min', cls: '', fn: go(5) },
          { l: '10 min', cls: 'hot', fn: go(10) },
          { l: '20 min', cls: '', fn: go(20) },
          {
            l: 'Personalizado',
            cls: '',
            fn: () => {
              const v = parseFloat(prompt('Duração em minutos (1 a 60):', '15'));
              if (!(v >= 1)) return null;
              c0.FTMIN = Math.min(60, v);
              startFullTeamMatch(c0);
              return null;
            },
          },
          { l: '🎮 Controles', fn: () => ({ deck: ftCtlDeck(c0) }) },
        ],
      },
    ],
  };
}

export function ftDribble(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  const AMB = c0.AMB;
  if (!M || !M.fullTeam || M.ph !== 'play') return;
  const me = M.ftMe;
  if (!me || AMB.ball.owner !== me || me.ftDrib > 0) return;
  const dv = M.ftDV || [1, 0];
  const sd = (M.ftSide = -(M.ftSide || 1));
  me.ftDrib = 0.7;
  me.vx = (dv[0] * 0.8 - dv[1] * sd * 0.6) * 9;
  me.vy = (dv[1] * 0.8 + dv[0] * sd * 0.6) * 9;
  try {
    c0.sfxQ('whoosh');
  } catch (e) {}
}

export function ftMobDeck(ctx) {
  const c0 = getCtx(ctx);
  const md = [
    ['touch', 'Toque na tela'],
    ['joy', 'Joystick'],
    ['btn', 'Botões'],
    ['slide', 'Deslizar'],
  ];
  const cur = c0.CTRL === 'touch' ? 'touch' : c0.BTNM ? 'btn' : c0.SLM ? 'slide' : 'joy';
  return {
    title: 'Controles',
    pause: true,
    isPause: true,
    cards: [
      {
        art: 'match',
        title: 'Celular',
        text: 'Mesmos modos de controle do menu de opções do jogo.',
        btns: [
          ...md.map((m) => ({
            l: (cur === m[0] ? '✔ ' : '') + m[1],
            cls: cur === m[0] ? 'hot' : '',
            fn: () => {
              c0.setCtrl(m[0]);
              try {
                c0.ACTH = '-';
                c0.updAct();
              } catch (e) {}
              return { deck: ftMobDeck(c0) };
            },
          })),
          { l: '↩ Voltar', fn: () => ({ deck: ftCtlDeck(c0) }) },
        ],
      },
    ],
  };
}

export function ftCtlDeck(ctx) {
  const c0 = getCtx(ctx);
  const M = c0.M;
  return {
    title: 'Controles',
    pause: true,
    isPause: true,
    cards: [
      {
        art: 'match',
        title: 'Controles',
        text: 'Personalize as teclas do PC e o modo do celular.',
        btns: [
          { l: '⌨ Teclado (PC)', cls: 'hot', fn: () => ({ deck: c0.ftKeysDeck() }) },
          { l: '📱 Celular', fn: () => ({ deck: ftMobDeck(c0) }) },
          { l: '🎮 Controle (gamepad)', fn: () => ({ deck: c0.ftPadDeck() }) },
          {
            l: '▶ Voltar',
            fn: () =>
              M && M.fullTeam
                ? null
                : M && c0.GS === 'match'
                  ? { deck: c0.pauseDeck() }
                  : { deck: ftDurDeck(c0) },
          },
        ],
      },
    ],
  };
}

export function drawFtMark(p, ctx) {
  const c0 = getCtx(ctx);
  const { g, M, AMB, P3, TT } = c0;
  const q = P3(p.x, p.y, 0);
  const a = P3(p.x, p.y, 2.5);
  const pu = 0.5 + 0.5 * Math.sin(TT * 8);
  g.save();
  g.strokeStyle = 'rgba(255,230,60,' + (0.7 + 0.3 * pu) + ')';
  g.lineWidth = 2.5;
  g.beginPath();
  g.ellipse(q.x, q.y, q.s * 0.75, q.s * 0.38, 0, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#ffe63c';
  const h = q.s * 0.45;
  const y0 = a.y - q.s * 0.2 - pu * q.s * 0.15;
  g.beginPath();
  g.moveTo(a.x, y0);
  g.lineTo(a.x - h * 0.6, y0 - h);
  g.lineTo(a.x + h * 0.6, y0 - h);
  g.closePath();
  g.fill();
  if (M.ftCh && AMB.ball.owner !== p) M.ftCh = 0;
  if (M.ftCh) {
    const pw = ftPower(c0);
    const w = 46;
    const x = a.x - w / 2;
    const y = y0 - h - 12;
    g.fillStyle = 'rgba(0,0,0,0.65)';
    g.fillRect(x - 1, y - 1, w + 2, 8);
    g.fillStyle = pw > 0.85 ? '#ff4d3d' : pw > 0.6 ? '#ffd23a' : '#55d66b';
    g.fillRect(x, y, w * pw, 6);
  }
  g.restore();
}

export function updateFullTeam(rdt, ctx) {
  const c0 = getCtx(ctx);
  const { M, AMB, DECK } = c0;
  if (!M || !M.fullTeam || M.ph !== 'play') return;
  M.ftMatchTime += rdt;
  if (M.switchCooldown > 0) M.switchCooldown -= rdt;
  if (DECK && DECK.pause) return;
  if (M.wait > 0) {
    M.wait -= rdt;
    return;
  }
  const nw = performance.now();
  const cdt = Math.min(0.25, (nw - (M.ftT || nw)) / 1000);
  M.ftT = nw;
  M.min += (cdt * 90) / ((M.ftDurMin || 10) * 60);
  if (!M.half && M.min >= 45) {
    M.min = 45;
    M.half = true;
    M.wait = 1.4;
    c0.banner(c0.T('half'), '', 1.3);
    c0.sfx('whistle2');
    c0.updSB();
    return;
  }
  if (M.min >= 91) {
    M.min = 90;
    c0.updSB();
    c0.finishMatch();
    return;
  }
  if (Math.floor(M.min) !== M.ftLast) {
    M.ftLast = Math.floor(M.min);
    c0.updSB();
  }
  const b = AMB.ball;
  if (b.y > 30.66 && b.y < 37.34 && b.z < 2.44 && (b.x > 104.7 || b.x < 0.3)) {
    if (b.x > 52 && b.kicker) {
      if (b.kicker === M.ftShooter) M.st.g++;
      else if (b.kicker === M.ftLPto) M.st.a++;
    }
    M.ftShooter = M.ftLPto = null;
    c0.evGoal(b.x > 52 ? 0 : 1);
    M.ftMe = null;
    const nb = AMB.ball;
    let n = null;
    let nd = 1e9;
    for (const p of AMB.pl) {
      if (p.team !== 0 || p.role === 'gk') continue;
      const d = hyp(p.x - nb.x, p.y - nb.y);
      if (d < nd) {
        nd = d;
        n = p;
      }
    }
    if (n) setActivePlayer(n, c0);
    return;
  }
  const o = b.owner;
  ftAI(rdt, o, c0);
  if (M.ftMe && M.switchCooldown <= 0) {
    ftAutoSw(o, b, c0);
  }
  const me = M.ftMe;
  if (!me) return;
  if (me.aslide) {
    c0.ambSlide(me, rdt);
    return;
  }
  if (me.ftDrib > 0) me.ftDrib -= rdt;
  const hb = !!(o && o.team === 0);
  if (hb !== M.ftHB) {
    M.ftHB = hb;
    c0.updAct();
  }
  const gp = getGP(c0);
  const FTJ = c0.FTJ;
  let sx =
    (FTK[FTMAP.right] || FTK.ArrowRight ? 1 : 0) -
    (FTK[FTMAP.left] || FTK.ArrowLeft ? 1 : 0);
  let sy =
    (FTK[FTMAP.down] || FTK.ArrowDown ? 1 : 0) -
    (FTK[FTMAP.up] || FTK.ArrowUp ? 1 : 0);
  let mag = 1;
  if (FTJ) {
    const dx = FTJ.x - FTJ.x0;
    const dy = FTJ.y - FTJ.y0;
    const l = hyp(dx, dy);
    if (l > 8) {
      sx = dx / l;
      sy = dy / l;
      mag = Math.max(0.5, Math.min(1, l / 45));
    }
  }
  if (gp.move && !FTJ) {
    sx = gp.move[0];
    sy = gp.move[1];
    mag = gp.move[2];
  }
  if (!sx && !sy) {
    moveToPlayer(me, me.x, me.y, 0, rdt, c0);
    return;
  }
  let gx = (sx - 2 * sy) / 2;
  let gy = (sx + 2 * sy) / 2;
  const l2 = hyp(gx, gy) || 1;
  gx /= l2;
  gy /= l2;
  M.ftDV = [gx, gy];
  moveToPlayer(
    me,
    me.x + gx * 10,
    me.y + gy * 10,
    (FTK[FTMAP.sprint] || FTK.ShiftRight || gp.sprint ? 7.5 : 5.8) *
      mag *
      (me.ftDrib > 0 ? 1.35 : 1),
    rdt,
    c0
  );
  me.x = clamp(me.x, 0, 105);
  me.y = clamp(me.y, 0, 68);
}

export function ftSetup(ctx) {
  const c0 = getCtx(ctx);
  const { M, AMB } = c0;
  if (!M || !AMB) return;
  try {
    if (M.ph === 'walk') c0.woEnd(true);
    if (M.ph === 'intro') c0.tifoEnd();
  } catch (e) {
    console.error(e);
  }
  M.ftDurMin = c0.FTMIN;
  M.fullTeam = true;
  M.ph = 'play';
  M.ftPhase = 'kickoff';
  M.ftMatchTime = 0;
  M.switchCooldown = 0;
  M.ftMe = null;
  M.ftHB = null;
  c0.FTJ = null;
  try {
    c0.$('hint').classList.add('hidden');
  } catch (e) {}
  ftWire(c0);
  const b = AMB.ball;
  let st = null;
  let sd = 1e9;
  for (const p of AMB.pl) {
    if (p.team !== 0 || p.role === 'gk') continue;
    const d = hyp(p.x - b.x, p.y - b.y);
    if (d < sd) {
      sd = d;
      st = p;
    }
  }
  if (st) setActivePlayer(st, c0);
  c0.updAct();
}

export function startFullTeamMatch(ctx) {
  const c0 = getCtx(ctx);
  const S = c0.S;
  if (!S) return;
  const me = c0.club(S.tier, S.club);
  const opp = c0.club(S.tier, (S.club + 1) % c0.NCL(S.tier, S.lgNat));
  c0.createMatch({
    comp: 'league',
    usName: me.name,
    oppName: opp.name,
    k0: c0.kitClub(me),
    k1: c0.kitClub(opp),
    usStr: me.str,
    oppStr: opp.str,
    home: true,
    fired: false,
  });
  if (c0.M && c0.AMB && c0.GS === 'match') ftSetup(c0);
  else c0.FTWANT = true;
}
