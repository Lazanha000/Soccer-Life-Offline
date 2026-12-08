// src/input/touch.js — Controles touch, joystick virtual, botões, deslizar e 11v11 touch (Fase 4)
// Extrai JOYF, CTRL/BTNM/SLM, joyGrab, joyTick, btnDown/Up, slide*, ftWire e wireActionButtons.

import { clamp, hyp, pick } from '../core/index.js';
import { FTK, FTMAP } from './keymap.js';

export const SLT = {
  min: 24,
  passL: 90,
  passT: 260,
  strongL: 150,
  vRef: 0.9,
  vPk: 1.8,
  cDead: 0.04,
  cGain: 3.4,
  liftLo: 0.45,
};

export const SLX = {
  name: { pt: 'Deslizar' },
  helpT: { pt: 'Chute deslizando' },
  helpD: {
    pt: 'Polegar esquerdo: mover o jogador.|Polegar direito: deslize na tela para chutar.|Direção = para onde você desliza.|Velocidade do deslize = força e altura.|Traço em curva = efeito na bola.|Deslize curto e rápido = passe.',
  },
  ok: { pt: 'Entendi' },
  hint: { pt: 'Joystick: mover · deslize na tela: chutar (curto e rápido = passe) · depois toque na bola' },
  cross: { pt: 'Corra até o círculo amarelo com o joystick e chegue antes do zagueiro, depois deslize para o gol' },
  tr_shoot: { pt: 'Deslize na tela em direção ao alvo, depois toque na bola onde quer chutar' },
  tr_pass: { pt: 'Deslize curto e rápido na direção do companheiro marcado' },
  wait: { pt: 'Aguarde o início da jogada…' },
};

export const JOYF = { fix: 0, sz: 1 };

export function loadJoyF(target = JOYF) {
  try {
    if (typeof localStorage !== 'undefined') {
      const sv = JSON.parse(localStorage.getItem('ps_joyf') || '{}');
      if (sv && typeof sv === 'object') Object.assign(target, sv);
    }
  } catch (e) {}
  return target;
}

export function applyJoyF(ctx = globalThis.__SL_CTX) {
  if (typeof document === 'undefined') return;
  const jb = document.getElementById('joyB');
  if (!jb || !jb.parentElement) return;
  const jf = (ctx && ctx.JOYF) || JOYF;
  const r = jb.parentElement.getBoundingClientRect();
  const t = jf.bx || jf.by ? 'translate(' + Math.round((jf.bx || 0) * r.width) + 'px,' + Math.round((jf.by || 0) * r.height) + 'px)' : '';
  for (const id of ['joyB', 'act']) {
    const el = document.getElementById(id);
    if (el) el.style.transform = t;
  }
}

export function saveJoyF(ctx = globalThis.__SL_CTX) {
  const jf = (ctx && ctx.JOYF) || JOYF;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ps_joyf', JSON.stringify(jf));
    }
  } catch (e) {}
  applyJoyF(ctx);
}

export function joyR(H = 360, jf = JOYF) {
  return Math.min(46, H * 0.13) * ([0.8, 1, 1.3][jf.sz] || 1);
}

export function joyBase(CVL = 0, W = 640, H = 360, jf = JOYF) {
  return {
    x: CVL + W * (jf.jx != null ? jf.jx : 0.12),
    y: H * (jf.jy != null ? jf.jy : 0.66),
  };
}

export function joyGrab(p, id, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const CVL = c.CVL || 0;
  const W = c.W || 640;
  const H = c.H || 360;
  const jf = c.JOYF || JOYF;
  const JOY = c.JOY;
  const BTNM = !!c.BTNM;
  const B = joyBase(CVL, W, H, jf);
  const nb = hyp(p.x - B.x, p.y - B.y) < Math.max(joyR(H, jf) * 2.6, W * 0.16);
  const lf = p.x < Math.max(CVL + W * 0.5, B.x + W * 0.2);
  if (JOY && JOY.id !== id && !nb) return null;
  if (!jf.fix) return p.x < W * 0.25 || (BTNM && lf) ? { id, x0: p.x, y0: p.y, x: p.x, y: p.y, dir: null } : null;
  return (BTNM && lf) || nb ? { id, x0: B.x, y0: B.y, x: p.x, y: p.y, dir: null, fix: 1 } : null;
}

export function loadCtrlMode(isMob = false) {
  let CTRL = 'touch';
  let BTNM = false;
  let SLM = false;
  try {
    if (typeof localStorage !== 'undefined') {
      const c0 = localStorage.getItem('ps_ctrl');
      CTRL = c0 === 'joy' || c0 === 'btn' || c0 === 'slide' ? 'joy' : 'touch';
      BTNM = c0 === 'btn';
      SLM = c0 === 'slide';
      if (!c0) {
        const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
        if (!isMob && !coarse) CTRL = 'joy';
        else {
          CTRL = 'joy';
          SLM = true;
        }
      }
    }
  } catch (e) {}
  return { CTRL, BTNM, SLM };
}

export function setCtrlMode(k, ctx = globalThis.__SL_CTX) {
  const CTRL = k === 'touch' ? 'touch' : 'joy';
  const BTNM = k === 'btn';
  const SLM = k === 'slide';
  if (ctx) {
    ctx.CTRL = CTRL;
    ctx.BTNM = BTNM;
    ctx.SLM = SLM;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ps_ctrl', k);
    }
  } catch (e) {}
  return { CTRL, BTNM, SLM };
}

export function btnDown(kind, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  if (MO && MO.aim && MO.aim.st === 'xh' && !MO.res) {
    if (c.xhFire) c.xhFire();
    return;
  }
  if (!MO || MO.res || MO.ai || MO.aim) return;
  if (c.canKick && !c.canKick()) {
    if (c.toast && c.T) c.toast(c.T('jNoBall'));
    return;
  }
  c.JSH = { t0: Date.now(), kind };
}

export function btnAimY(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  const JOY = c.JOY;
  const b = MO.ball;
  return JOY && JOY.dir && Math.abs(JOY.dir.y) > 0.2 ? 34 + clamp(JOY.dir.y * 1.6, -1, 1) * 3.0 : b.y < 34 ? 36.4 : 31.6;
}

export function btnUp(kind, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const JSH = c.JSH;
  if (!JSH || JSH.kind !== kind) return;
  const ch = clamp((Date.now() - JSH.t0) / 900, 0.12, 1);
  c.JSH = null;
  const MO = c.MO;
  if (!MO || MO.res || (c.canKick && !c.canKick()) || MO.aim) return;
  const sho = c.stat ? c.stat('sho') : 50;
  const per = 1.2 + (sho / 100) * 2.2;
  const ks = ['h', 'v', 'd', 'l'];
  const head = !!(MO.contact && MO.contact.type === 'header');
  MO.aim = {
    st: 'xh',
    perf: ch >= 0.58 && ch <= 0.82,
    pow: 0.25 + 0.75 * ch,
    el: 0,
    w: (Math.PI * 2) / per,
    k: head ? 'h' : pick(ks),
    dr: Math.random() < 0.5 ? 1 : -1,
    ph: Math.random() * 6.28,
    ph2: Math.random() * 6.28,
    sg: Math.random() < 0.5 ? 1 : -1,
    head,
  };
  if (c.fa) c.fa('btn_shot', { kind: 'xh' });
  if (c.sfx) c.sfx('tick');
  if (c.setHint) c.setHint();
}

export function joyTick(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const JOY = c.JOY;
  const MO = c.MO;
  if (!JOY || !MO || MO.res || MO.ai) return;
  const dx = JOY.x - JOY.x0;
  const dy = JOY.y - JOY.y0;
  const l = hyp(dx, dy);
  if (l < 8) {
    JOY.dir = null;
    if (MO.ball.owner !== MO.me) {
      MO.meT = null;
      MO.joyStop = true;
    }
    return;
  }
  const w = c.vecToWorld ? c.vecToWorld(dx, dy) : { x: dx, y: dy };
  const wl = hyp(w.x, w.y) || 1;
  const me = MO.me;
  JOY.dir = { x: w.x / wl, y: w.y / wl };
  MO.joyStop = false;
  if (!(MO.static && !MO.kicked) && !MO.contact && !MO.aim) {
    MO.meT = { x: clamp(me.x + JOY.dir.x * 3, 1, 104.5), y: clamp(me.y + JOY.dir.y * 3, 0.5, 67.5) };
  }
}

export function joyShotDir(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  const JOY = c.JOY;
  const BTNM = !!c.BTNM;
  const b = MO.ball;
  const ma = c.mAim ? c.mAim() : null;
  if (ma && !BTNM) return ma;
  if (BTNM) {
    const dx = 105.3 - b.x;
    const dy = btnAimY(c) - b.y;
    const l = hyp(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  }
  if (JOY && JOY.dir) return JOY.dir;
  const dx = 105 - b.x;
  const dy = 34 - b.y;
  const l = hyp(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

export function joyPass(lob, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  if (c.mateHas && c.mateHas()) {
    if (c.callBall) c.callBall();
    return;
  }
  const MO = c.MO;
  const S = c.S;
  const JOY = c.JOY;
  if (!MO || MO.pso || MO.res || MO.ai || (c.canKick && !c.canKick()) || MO.aim || (MO.contact && MO.contact.type !== 'volley')) {
    return;
  }
  const b = MO.ball;
  let t = null;
  const pd0 = (c.mAim ? c.mAim() : null) || (JOY && JOY.dir);
  if (pd0 && c.passTarget) t = c.passTarget(pd0);
  if (!t && c.bestPass) {
    const bp = c.bestPass(MO.me);
    if (bp) t = { p: bp.q, x: bp.lx, y: bp.ly, d: hyp(bp.lx - b.x, bp.ly - b.y), thr: bp.thr, T: bp.T };
  }
  if (t) {
    if (c.passMe) c.passMe(t, lob ? 0.95 : 0.6);
    if (c.sfx) c.sfx('kick');
    if (lob && S && !S.lpH) {
      S.lpH = 1;
      if (c.save) c.save();
      if (c.toast && c.T) c.toast(c.T('lpHint'));
    }
  } else if (c.toast && c.T) {
    c.toast(c.T('jNoMate'));
  }
}

export function joyShootDown(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  if (!MO || MO.res || MO.ai || MO.aim) return;
  if (c.canKick && !c.canKick()) {
    if (c.toast && c.T) c.toast(c.T('jNoBall'));
    return;
  }
  c.JSH = { t0: Date.now() };
}

export function joyShootUp(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const JSH = c.JSH;
  if (!JSH) return;
  const pow = clamp((Date.now() - JSH.t0) / 900, 0.3, 1);
  c.JSH = null;
  const MO = c.MO;
  if (!MO || MO.res || (c.canKick && !c.canKick()) || MO.aim) return;
  const dir = joyShotDir(c);
  if (MO.contact && MO.contact.type === 'header') {
    if (c.kickHead) c.kickHead(dir, pow);
    return;
  }
  MO.aim = { st: 'spot', dir, pow, u: 0, v: 0, touch: false };
  const hint = typeof document !== 'undefined' ? document.getElementById('hint') : null;
  if (hint && c.T) hint.textContent = c.T('hintSpot');
  if (c.sfx) c.sfx('tick');
}

export function sx(k, ctx = globalThis.__SL_CTX) {
  const o = SLX[k];
  if (!o) return '';
  const langs = (ctx && ctx.LANGS) || [];
  const li = (ctx && ctx.LI) || 0;
  return o[langs[li]] || o.pt || o.en || '';
}

export function slk(H = 360) {
  return H / 360;
}

let slWarnTime = 0;
export function slWait(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  if (c.SLM && c.GS === 'match' && MO && !MO.res && !MO.ai && MO.frozen > 0 && !MO.cd && performance.now() - slWarnTime > 1500) {
    slWarnTime = performance.now();
    if (c.toast) c.toast(sx('wait', c), 900);
  }
}

export function slideDown(p, id, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  if (!c.SLM || (c.canKick && !c.canKick()) || !MO || MO.static || MO.aim || c.SLD) return false;
  c.SLD = { id, pts: [{ x: p.x, y: p.y, t: performance.now() }], dir: null, L: 0, v: 0 };
  return true;
}

export function slidePeak(sld) {
  const q = sld.pts;
  let pk = 0;
  for (let i = 1; i < q.length; i++) {
    let j = i - 1;
    while (j > 0 && q[i].t - q[j].t < 40) j--;
    const dt = q[i].t - q[j].t;
    if (dt >= 16) {
      const v = hyp(q[i].x - q[j].x, q[i].y - q[j].y) / dt;
      if (v > pk) pk = v;
    }
  }
  return pk;
}

export function slideCurve(sld, H = 360) {
  const q = sld.pts;
  const a = q[0];
  const z = q[q.length - 1];
  const dx = z.x - a.x;
  const dy = z.y - a.y;
  const L = hyp(dx, dy);
  if (L < SLT.min * slk(H) || q.length < 4) return 0;
  let best = 0;
  for (const t of q) {
    const c = (dx * (t.y - a.y) - dy * (t.x - a.x)) / L;
    if (Math.abs(c) > Math.abs(best)) best = c;
  }
  const r = best / L;
  const m = Math.abs(r);
  return m < SLT.cDead ? 0 : clamp(Math.sign(r) * (m - SLT.cDead) * SLT.cGain, -1, 1);
}

export function slideSp(sld, H = 360) {
  return Math.min(1, (sld.pk || 0) / (SLT.vPk * slk(H)));
}

export function slideLift(sld, H = 360) {
  return -0.1 + 0.65 * clamp((slideSp(sld, H) - SLT.liftLo) / (1 - SLT.liftLo), 0, 1);
}

export function slideCalc(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const sld = c.SLD;
  if (!sld) return;
  const H = c.H || 360;
  const q = sld.pts;
  const a = q[0];
  const z = q[q.length - 1];
  const dx = z.x - a.x;
  const dy = z.y - a.y;
  sld.L = hyp(dx, dy);
  let k = 0;
  while (k < q.length - 1 && z.t - q[k].t > 160) k++;
  const w0 = q[k];
  sld.v = hyp(z.x - w0.x, z.y - w0.y) / Math.max(16, z.t - w0.t);
  sld.pk = slidePeak(sld);
  sld.dur = z.t - a.t;
  if (sld.L >= SLT.min * slk(H)) {
    const w = c.vecToWorld ? c.vecToWorld(dx, dy) : { x: dx, y: dy };
    const wl = hyp(w.x, w.y) || 1;
    sld.dir = { x: w.x / wl, y: w.y / wl };
  } else {
    sld.dir = null;
  }
  sld.cv = slideCurve(sld, H);
  sld.lv = slideLift(sld, H);
}

export function slideMove(p, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const sld = c.SLD;
  if (!sld) return;
  sld.pts.push({ x: p.x, y: p.y, t: performance.now() });
  if (sld.pts.length > 60) sld.pts.splice(1, 1);
  slideCalc(c);
}

export function slidePow(sld, H = 360) {
  const k = slk(H);
  return clamp(0.22 + 0.78 * (0.7 * slideSp(sld, H) + 0.3 * Math.min(1, sld.L / (SLT.strongL * k))), 0.25, 1);
}

export function slideIsPass(sld, H = 360) {
  return sld.L < SLT.passL * slk(H) && sld.dur < SLT.passT;
}

export function slideUp(p, ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  slideMove(p, c);
  const S0 = c.SLD;
  const MO = c.MO;
  const H = c.H || 360;
  if (!S0 || !MO || MO.res || MO.aim || S0.L < SLT.min * slk(H) || !S0.dir) {
    c.SLD = null;
    return;
  }
  if (c.canKick && !c.canKick()) {
    c.SLD = null;
    if (c.toast && c.T) c.toast(c.T('jNoBall'));
    return;
  }
  const pass = slideIsPass(S0, H);
  const pow = slidePow(S0, H);
  const dir = S0.dir;
  c.SLD = null;
  if (pass) {
    if (c.mateHas && c.mateHas()) {
      if (c.callBall) c.callBall();
      return;
    }
    if (MO.pso || (MO.contact && MO.contact.type !== 'volley')) return;
    const t = c.passTarget ? c.passTarget(dir) : null;
    if (t) {
      if (c.passMe) c.passMe(t, 0.6);
      if (c.sfx) c.sfx('kick');
      if (c.vib) c.vib(12);
    } else if (c.toast && c.T) {
      c.toast(c.T('jNoMate'));
    }
    return;
  }
  if (MO.contact && MO.contact.type === 'header') {
    if (c.kickHead) c.kickHead(dir, pow);
    return;
  }
  MO.aim = { st: 'spot', dir, pow, u: S0.cv || 0, v: S0.lv, touch: false };
  if (c.kickMe) c.kickMe();
  if (c.sfx) c.sfx('kick');
  if (pow > 0.8 && c.sfx) c.sfx('whoosh');
  if (c.vib) c.vib(Math.round(10 + pow * 25));
}

export function ftWire(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  if (c.FTWIRED || typeof document === 'undefined' || typeof addEventListener === 'undefined') return;
  c.FTWIRED = true;
  const $ = (id) => document.getElementById(id);

  const on = (id, fn) => {
    const e = $(id);
    if (!e) return;
    e.addEventListener(
      'pointerdown',
      (ev) => {
        const M = c.M;
        if (!(M && M.fullTeam && M.ph === 'play')) return;
        ev.stopImmediatePropagation();
        ev.preventDefault();
        fn(true);
      },
      true
    );
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) {
      e.addEventListener(
        t,
        (ev) => {
          const M = c.M;
          if (!(M && M.fullTeam && M.ph === 'play')) return;
          ev.stopImmediatePropagation();
          fn(false);
        },
        true
      );
    }
  };

  on('jsB', (d) => {
    if (d && c.ftCharge) c.ftCharge();
    else if (!d && c.ftRelease) c.ftRelease();
  });
  on('jpB', (d) => {
    if (d && c.ftPass) c.ftPass(false);
  });
  on('jcB', (d) => {
    if (d && c.ftPass) c.ftPass(true);
  });
  on('tkB', (d) => {
    if (d && c.ftTackle) c.ftTackle();
  });
  on('swB', (d) => {
    if (d && c.ftSwitch) c.ftSwitch(false);
  });
  on('spB', (d) => {
    FTK[FTMAP.sprint] = d ? 1 : 0;
  });
  on('ftB', (d) => {
    if (d && c.ftDribble) c.ftDribble();
  });

  const cv = c.cv || $('cv');
  if (!cv) return;

  cv.addEventListener('pointerdown', (e) => {
    const M = c.M;
    if (!(M && M.fullTeam && M.ph === 'play') || c.FTJ) return;
    const p = c.cpos(e);
    if (p.x < (c.W || 640) * 0.5) c.FTJ = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y };
  });
  addEventListener('pointermove', (e) => {
    if (c.FTJ && e.pointerId === c.FTJ.id) {
      const p = c.cpos(e);
      c.FTJ.x = p.x;
      c.FTJ.y = p.y;
    }
  });
  const end = (e) => {
    if (c.FTJ && e.pointerId === c.FTJ.id) c.FTJ = null;
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  let sw = null;
  cv.addEventListener('pointerdown', (e) => {
    const M = c.M;
    if (!(M && M.fullTeam && M.ph === 'play')) return;
    const p = c.cpos(e);
    if (e.pointerType === 'mouse' ? e.button === 0 : p.x >= (c.W || 640) * 0.5) {
      sw = { id: e.pointerId, x: p.x, y: p.y, pts: [] };
      if (e.pointerType === 'mouse') c.FTJ = null;
    }
  });
  addEventListener('pointercancel', (e) => {
    if (sw && e.pointerId === sw.id) sw = null;
  });
  addEventListener('pointermove', (e) => {
    if (sw && e.pointerId === sw.id) sw.pts.push(c.cpos(e));
  });
  addEventListener('pointerup', (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const s0 = sw;
    sw = null;
    const M = c.M;
    const AMB = c.AMB;
    const me = M && M.fullTeam && M.ftMe;
    if (!me || !AMB || AMB.ball.owner !== me) return;
    const p = c.cpos(e);
    const dx = p.x - s0.x;
    const dy = p.y - s0.y;
    const len = hyp(dx, dy);
    const W = c.W || 640;
    if (len < W * 0.05) return;
    const o = c.P3(me.x, me.y, 0);
    const c0 = c.P3(105, 34, 0);
    const r = c.P3(105, 37.1, 0);
    const ang = (q) => Math.atan2(q.y - o.y, q.x - o.x);
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const off = wrap(Math.atan2(dy, dx) - ang(c0));
    if (Math.abs(off) > 1.75) return;
    const arc = s0.pts.some((q) => Math.abs((q.x - s0.x) * dy - (q.y - s0.y) * dx) / len > len * 0.15);
    M.ftCh = 0;
    if (c.ftShoot) {
      c.ftShoot(clamp(len / (W * 0.28), 0.25, 1), clamp(off / 0.5, -1, 1) * (Math.sign(wrap(ang(r) - ang(c0))) || 1), arc || !!FTK.KeyC);
    }
  });
}

export function wireActionButtons(ctx = globalThis.__SL_CTX) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const c = ctx || {};
  const $ = (id) => document.getElementById(id);

  const actDown = (id, fn) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (c.auResume) c.auResume();
      const MO = c.MO;
      if ((MO && MO.ctry) || (c.DEMOIN && !c.SYN)) return;
      fn();
    });
  };

  actDown('spB', () => {
    const MO = c.MO;
    const M = c.M;
    if (MO && !MO.res) {
      MO.sprint = !MO.sprint && M && M.sta > 0.08;
      if (c.sfx) c.sfx('tick');
    }
  });
  actDown('ftB', () => {
    if (c.doFeint) c.doFeint();
  });
  actDown('tkB', () => {
    if (c.doSlide) c.doSlide();
  });
  actDown('cpB', () => {
    if (c.pressCall) c.pressCall();
  });
  actDown('lpB', () => joyPass(true, c));
  actDown('jpB', () => joyPass(false, c));
  actDown('jsB', () => (c.BTNM ? btnDown('shot', c) : joyShootDown(c)));

  const jsB = $('jsB');
  if (jsB) {
    jsB.addEventListener('pointerup', (e) => {
      e.preventDefault();
      if (c.DEMOIN && !c.SYN) return;
      if (c.BTNM) btnUp('shot', c);
      else joyShootUp(c);
    });
    jsB.addEventListener('pointercancel', () => {
      c.JSH = null;
    });
  }

  for (const [id, kd] of [['jcB', 'curl']]) {
    actDown(id, () => btnDown(kd, c));
    const el = $(id);
    if (el) {
      el.addEventListener('pointerup', (e) => {
        e.preventDefault();
        btnUp(kd, c);
      });
      el.addEventListener('pointercancel', () => {
        c.JSH = null;
      });
    }
  }

  window.addEventListener('pointerup', () => {
    if (c.JSH) joyShootUp(c);
  });
}

loadJoyF();
