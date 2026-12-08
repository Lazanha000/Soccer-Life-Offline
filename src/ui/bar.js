// src/ui/bar.js — Barras de ação, força de chute, mira do joystick/botões, deslize e barra de atalhos (Fase 4)
// Extrai hwBtn, updAct, xhPos, drawBtnAim, drawJoyAim, drawJoy, drawSlide e kbBar.

import { clamp, hyp } from '../core/index.js';
import { JOYF, joyBase, joyR, joyShotDir, slk, slideIsPass, slidePow } from '../input/touch.js';

let hwBtnText = null;

function getEl(id) {
  return typeof document !== 'undefined' ? document.getElementById(id) : null;
}

export function hwBtn(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const hwDate = c.hwDate || (() => false);
  const isMgr = c.isMgr || (() => false);
  const META = c.META || {};
  const v = hwDate() && !!c.S && c.GS === 'hub' && !isMgr();
  const t = v ? (META.deco !== 0 ? '🎃 ON' : '🎃 OFF') : '';
  if (hwBtnText === t) return;
  hwBtnText = t;
  const el = getEl('hwB');
  if (el) {
    el.classList.toggle('hidden', !v);
    el.textContent = t;
  }
}

export function updAct(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  hwBtn(c);
  if (typeof document === 'undefined') return;

  const M = c.M;
  const AMB = c.AMB;
  const MO = c.MO;
  const BTNM = !!c.BTNM;
  const SLM = !!c.SLM;
  const CTRL = c.CTRL || 'touch';
  const JLAY = c.JLAY;
  const JSH = c.JSH;
  const T = c.T || ((k) => k);
  const joyB = getEl('joyB');
  const act = getEl('act');
  const hide = (id) => {
    const e = getEl(id);
    if (e) e.classList.add('hidden');
  };
  const show = (id) => {
    const e = getEl(id);
    if (e) e.classList.remove('hidden');
  };

  if (M && M.fullTeam) {
    const hasBall = !!(AMB && AMB.ball && AMB.ball.owner && AMB.ball.owner.team === 0);
    if (joyB) {
      joyB.classList.remove('hidden');
      joyB.classList.toggle('btnm', BTNM);
    }
    if (act) act.classList.remove('hidden');
    const jcB = getEl('jcB');
    if (jcB && jcB.firstChild) jcB.firstChild.textContent = T('jLob');
    hide('lpB');
    hide('cpB');
    if (hasBall) {
      show('spB');
      show('ftB');
      show('jpB');
      show('jsB');
      show('jcB');
      hide('tkB');
      hide('swB');
    } else {
      show('spB');
      show('swB');
      show('tkB');
      hide('jpB');
      hide('jsB');
      hide('jcB');
      hide('ftB');
    }
    return;
  }

  if (JLAY) {
    if (c.ACTH !== 'jl') {
      c.ACTH = 'jl';
      if (joyB) {
        joyB.classList.remove('hidden');
        joyB.classList.toggle('btnm', BTNM);
      }
      if (act) act.classList.remove('hidden');
      for (const k of ['ftB', 'tkB', 'cpB', 'lpB']) {
        const el = getEl(k);
        if (el) el.classList.remove('hidden', 'off');
      }
    }
    return;
  }

  hide('swB');

  let h = '';
  const inMo =
    c.GS === 'match' &&
    M &&
    M.ph === 'mo' &&
    MO &&
    !MO.ai &&
    M.comp !== 'demo' &&
    !MO.res &&
    !MO.rp &&
    !(MO.frozen > 0) &&
    !(MO.static && !MO.kicked) &&
    !MO.contact &&
    !MO.aim &&
    !MO.gkMode;

  if (inMo) {
    const me = MO.me;
    const o = MO.ball.owner;
    h = 's' + (MO.sprint ? 1 : 0);
    if (o === me) h += 'f' + (MO.fcd > 0 ? 0 : 1) + 'l1';
    if (o && o.team === 1 && o.role !== 'gk') {
      h += 't' + (hyp(o.x - me.x, o.y - me.y) <= 3.4 && !me.slide && me.stun <= 0 ? 1 : 0);
    }
    if (o && o.team === 1 && o.opp && !MO.won && !MO.gkMode) h += 'c' + (MO.cpCd > 0 ? 0 : 1);
    const v = Math.round((M.sta === undefined ? 1 : M.sta) * 100) + '%';
    const b = getEl('spB');
    if (b && b._s !== v) {
      b._s = v;
      b.style.setProperty('--s', v);
    }
  }

  if (c.GS === 'match' && c.mgrMatch && c.mgrMatch()) {
    const iso = !!(MO && M.ph === 'mo') || !!c.CER;
    const feed = getEl('feed');
    const benchB = getEl('benchB');
    if (feed) feed.classList.toggle('hidden', iso);
    if (benchB) benchB.classList.toggle('hidden', iso);
  }

  if (!JLAY) {
    const jv =
      CTRL === 'joy' &&
      c.GS === 'match' &&
      M &&
      M.ph === 'mo' &&
      MO &&
      !MO.ai &&
      !MO.res &&
      !MO.rp &&
      !(MO.frozen > 0) &&
      !MO.gkMode &&
      !(MO.aim && MO.aim.st === 'spot');
    if (joyB) {
      joyB.classList.toggle('hidden', !jv || SLM);
      joyB.classList.toggle('btnm', BTNM);
    }
    if (jv) {
      const mh = c.mateHas ? c.mateHas() : false;
      const canKick = c.canKick ? c.canKick() : false;
      const jpB = getEl('jpB');
      const jsB = getEl('jsB');
      const jcB = getEl('jcB');
      if (jpB) {
        jpB.textContent = T(mh ? 'jCall' : 'jPass');
        jpB.classList.toggle('hidden', !!MO.pso);
        jpB.classList.toggle('off', !mh && (!canKick || (!!MO.contact && MO.contact.type === 'header')));
      }
      if (jsB) {
        if (jsB.firstChild) jsB.firstChild.textContent = T('jShoot');
        jsB.classList.toggle('off', !canKick);
      }
      if (jcB) {
        if (jcB.firstChild) jcB.firstChild.textContent = T('jCurl');
        jcB.classList.toggle('off', !canKick);
      }
      const pc = JSH ? Math.round(clamp((Date.now() - JSH.t0) / 900, 0, 1) * 100) + '%' : '0%';
      for (const [id, kd] of [
        ['jsB', 'shot'],
        ['jcB', 'curl'],
      ]) {
        const el = getEl(id);
        if (el) el.style.setProperty('--p', JSH && (JSH.kind || 'shot') === kd ? pc : '0%');
      }
    }
  }

  if (h === c.ACTH) return;
  c.ACTH = h;
  if (act) act.classList.toggle('hidden', !inMo);
  const tog = (id, cls, val) => {
    const el = getEl(id);
    if (el) el.classList.toggle(cls, val);
  };
  tog('spB', 'on', h.includes('s1'));
  tog('ftB', 'hidden', !h.includes('f'));
  tog('ftB', 'off', h.includes('f0'));
  tog('tkB', 'hidden', !h.includes('t'));
  tog('tkB', 'off', h.includes('t0'));
  tog('cpB', 'hidden', !h.includes('c'));
  tog('cpB', 'off', h.includes('c0'));
  tog('lpB', 'hidden', !h.includes('l'));
}

export function xhPos(a) {
  const t = a.el * a.w * a.dr;
  let Y;
  let Z;
  if (a.k === 'h') {
    Y = 34 + 4.2 * Math.sin(t + a.ph);
    Z = 1.3 + 0.75 * Math.sin(t * 0.37 + a.ph2);
  } else if (a.k === 'v') {
    Z = 1.45 + 1.38 * Math.sin(t + a.ph);
    Y = 34 + 3.3 * Math.sin(t * 0.33 + a.ph2);
  } else if (a.k === 'd') {
    const u = Math.sin(t + a.ph);
    Y = 34 + 4.2 * u;
    Z = 1.45 + 1.3 * u * a.sg + 0.08 * Math.sin(t * 2.1);
  } else {
    Y = 34 + 4.2 * Math.sin(t + a.ph);
    Z = 1.45 + 1.32 * Math.sin(t * 1.6 + a.ph2);
  }
  if (a.head) Z = 1.2;
  return { Y, Z: Math.max(0.1, Z) };
}

export function drawBtnAim(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  const g = c.g;
  if (!MO || MO.res || MO.ai || !g) return;
  const a = MO.aim;
  const JSH = c.JSH;
  const P3 = c.P3;
  const cam = c.cam || { S: 15 };
  const W = c.W || 640;
  const H = c.H || 360;

  if (JSH && !a && P3) {
    const b = MO.ball;
    const q = P3(b.x, b.y, 0);
    const pw = clamp((Date.now() - JSH.t0) / 900, 0.12, 1);
    const bw = 58;
    const bx = q.x - bw / 2;
    const by = q.y - q.s * 2.6 - 14;
    g.fillStyle = 'rgba(4,8,20,0.85)';
    g.fillRect(bx - 2, by - 2, bw + 4, 12);
    g.fillStyle = pw > 0.85 ? '#e5484d' : pw >= 0.58 && pw <= 0.82 ? '#3ddc4a' : pw > 0.55 ? '#ffc83d' : '#2fb35a';
    g.fillRect(bx, by, Math.round(bw * pw), 8);
    g.fillStyle = '#fff';
    g.fillRect(bx + Math.round(bw * 0.58), by - 3, 2, 14);
    g.fillRect(bx + Math.round(bw * 0.82), by - 3, 2, 14);
    g.font = 'bold 12px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(4,8,20,0.85)';
    const tx = Math.round(pw * 100) + '%';
    g.strokeText(tx, q.x, by - 3);
    g.fillStyle = '#fff';
    g.fillText(tx, q.x, by - 3);
    return;
  }

  if (!a || a.st !== 'xh' || !P3) return;
  const { Y, Z } = xhPos(a);
  const pt = P3(105, Y, Z);
  const r = Math.max(14, cam.S * 0.6);
  g.save();
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 2;
  g.setLineDash([5, 4]);
  g.beginPath();
  for (const [y, z] of [
    [30.34, 0],
    [30.34, 2.44],
    [37.66, 2.44],
    [37.66, 0],
  ]) {
    const q = P3(105, y, z);
    g.lineTo(q.x, q.y);
  }
  g.stroke();
  g.setLineDash([]);

  const inG = Y > 30.5 && Y < 37.5 && Z < 2.38;
  const col = inG ? '#3ddc4a' : '#e5484d';
  g.lineWidth = 5;
  g.strokeStyle = 'rgba(4,8,20,0.85)';
  g.beginPath();
  g.arc(pt.x, pt.y, r, 0, 7);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = col;
  g.beginPath();
  g.arc(pt.x, pt.y, r, 0, 7);
  g.stroke();

  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(pt.x - r * 1.5, pt.y);
  g.lineTo(pt.x - r * 0.45, pt.y);
  g.moveTo(pt.x + r * 0.45, pt.y);
  g.lineTo(pt.x + r * 1.5, pt.y);
  g.moveTo(pt.x, pt.y - r * 1.5);
  g.lineTo(pt.x, pt.y - r * 0.45);
  g.moveTo(pt.x, pt.y + r * 0.45);
  g.lineTo(pt.x, pt.y + r * 1.5);
  g.stroke();
  g.fillStyle = col;
  g.beginPath();
  g.arc(pt.x, pt.y, 2.5, 0, 7);
  g.fill();

  const left = Math.max(0, Math.ceil(10 - a.el));
  g.font = 'bold 22px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 5;
  g.strokeStyle = 'rgba(4,8,20,0.85)';
  g.strokeText(String(left), W / 2, H * 0.2);
  g.fillStyle = left <= 3 ? '#e5484d' : '#ffd23a';
  g.fillText(String(left), W / 2, H * 0.2);
  g.restore();
}

export function drawJoyAim0(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const MO = c.MO;
  const g = c.g;
  const P3 = c.P3;
  if (!MO || !g || !P3 || (c.canKick && !c.canKick()) || MO.aim) return;
  const b = MO.ball;
  const d = joyShotDir(c);
  if (d.x < 0.1) return;
  const t = (105 - b.x) / d.x;
  const ty = b.y + d.y * t;
  if (t > 42) return;
  const on = ty > 30.6 && ty < 37.4;
  const JSH = c.JSH;
  const pw = JSH ? clamp((Date.now() - JSH.t0) / 900, 0.3, 1) : 0;
  const a = P3(b.x, b.y, 0);
  const e = P3(105, clamp(ty, 22, 46), 0);

  g.save();
  g.setLineDash([7, 6]);
  g.lineWidth = JSH ? 4 : 2.5;
  g.strokeStyle = on ? 'rgba(61,220,74,0.95)' : 'rgba(255,255,255,0.75)';
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(e.x, e.y);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = on ? '#3ddc4a' : '#ffffff';
  g.beginPath();
  g.arc(e.x, e.y, JSH ? 9 : 6, 0, 7);
  g.fill();
  g.strokeStyle = '#0a1022';
  g.lineWidth = 2;
  g.stroke();
  if (JSH) {
    g.font = 'bold 14px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(4,8,20,0.8)';
    const tx = Math.round(pw * 100) + '%';
    g.strokeText(tx, a.x, a.y - 14);
    g.fillStyle = '#ffd23a';
    g.fillText(tx, a.x, a.y - 14);
  }
  g.restore();
}

export function drawJoyAim(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  if (c.snowHalo) c.snowHalo(() => drawJoyAim0(c));
  else drawJoyAim0(c);
}

export function drawSlide(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const SLD = c.SLD;
  const MO = c.MO;
  const g = c.g;
  const P3 = c.P3;
  if (!SLD || SLD.pts.length < 2 || !MO || !MO.ball || !g || !P3) return;
  const H = c.H || 360;
  const q = SLD.pts;
  const ok = !!SLD.dir && SLD.L >= 24 * slk(H);
  const pass = ok && slideIsPass(SLD, H);
  const col = pass ? '#5ad1ff' : '#ffd23a';

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = 1; i < q.length; i++) {
    const a = q[i - 1];
    const b = q[i];
    const f = i / q.length;
    g.globalAlpha = 0.15 + 0.8 * f;
    g.strokeStyle = col;
    g.lineWidth = 3 + 6 * f;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.globalAlpha = 1;
  if (ok && c.canKick && c.canKick()) {
    const b = MO.ball;
    const d = SLD.dir;
    const pw = slidePow(SLD, H);
    const a0 = P3(b.x, b.y, 0);
    if (pass) {
      const e0 = P3(b.x + d.x * 30, b.y + d.y * 30, 0);
      g.setLineDash([7, 6]);
      g.lineWidth = 3;
      g.strokeStyle = col;
      g.beginPath();
      g.moveTo(a0.x, a0.y);
      g.lineTo(e0.x, e0.y);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = col;
      g.beginPath();
      g.arc(e0.x, e0.y, 7, 0, 7);
      g.fill();
      g.strokeStyle = '#0a1022';
      g.lineWidth = 2;
      g.stroke();
      const t = c.passTarget ? c.passTarget(d) : null;
      if (t) {
        const m = P3(t.x, t.y, 0);
        g.strokeStyle = '#5ad1ff';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(m.x, m.y - m.s * 1.1, Math.max(14, m.s * 1.4), 0, 7);
        g.stroke();
      }
    } else if (c.simPath) {
      let kp;
      if (MO.contact && MO.contact.type === 'header' && c.headParams) {
        const hp = c.headParams(d, pw);
        kp = { vx: hp.vx, vy: hp.vy, vz: hp.vz, ca: 0, cax: 0 };
      } else if (c.kickParams) {
        kp = c.kickParams(d, pw, SLD.cv || 0, SLD.lv);
      }
      const pa = kp ? c.simPath(kp, 100) : [];
      if (pa.length > 1) {
        g.globalAlpha = 0.3;
        g.setLineDash([]);
        g.lineWidth = 3;
        g.strokeStyle = col;
        g.beginPath();
        pa.forEach((p, i) => {
          const r = P3(p.x, p.y, 0);
          i ? g.lineTo(r.x, r.y) : g.moveTo(r.x, r.y);
        });
        g.stroke();
        g.globalAlpha = 1;
        g.setLineDash([7, 6]);
        g.lineWidth = 3;
        g.beginPath();
        pa.forEach((p, i) => {
          const r = P3(p.x, p.y, p.z);
          i ? g.lineTo(r.x, r.y) : g.moveTo(r.x, r.y);
        });
        g.stroke();
        g.setLineDash([]);
        const l = pa[pa.length - 1];
        const e0 = P3(l.x, l.y, l.z);
        g.fillStyle = col;
        g.beginPath();
        g.arc(e0.x, e0.y, 7, 0, 7);
        g.fill();
        g.strokeStyle = '#0a1022';
        g.lineWidth = 2;
        g.stroke();
      }
      g.font = 'bold 14px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(4,8,20,0.8)';
      const tx = Math.round(pw * 100) + '%';
      g.strokeText(tx, a0.x, a0.y - 14);
      g.fillStyle = '#ffd23a';
      g.fillText(tx, a0.x, a0.y - 14);
    }
  }
  g.restore();
}

export function drawJoy(ctx = globalThis.__SL_CTX) {
  const c = ctx || {};
  const g = c.g;
  if (!g) return;
  drawSlide(c);
  const jf = c.JOYF || JOYF;
  const JOY = c.JOY;
  const B0 = joyBase(c.CVL || 0, c.W || 640, c.H || 360, jf);
  const bx = JOY ? JOY.x0 : B0.x;
  const by = JOY ? JOY.y0 : B0.y;
  const r = joyR(c.H || 360, jf);

  g.save();
  g.globalAlpha = JOY ? 0.85 : jf.fix ? 0.5 : 0.35;
  g.fillStyle = 'rgba(10,16,34,0.55)';
  g.beginPath();
  g.arc(bx, by, r, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(bx, by, r, 0, 7);
  g.stroke();
  let kx = bx;
  let ky = by;
  if (JOY) {
    const dx = JOY.x - bx;
    const dy = JOY.y - by;
    const l = hyp(dx, dy) || 1;
    const m = Math.min(l, r * 0.7);
    kx = bx + (dx / l) * m;
    ky = by + (dy / l) * m;
  }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.arc(kx, ky, r * 0.42, 0, 7);
  g.fill();
  g.restore();
}

const KBT = 'WASD mover · Espaço chutar · K passe · Shift correr · P pausa · H ajuda';

export function kbBar(SLB, modalOpen, minigame) {
  if (typeof document === 'undefined') return;
  const a = document.getElementById('app');
  if (!a) return;
  let b = document.getElementById('kbBar');
  if (!b) {
    const st = document.createElement('style');
    st.textContent =
      '#kbBar{position:absolute;left:50%;bottom:calc(var(--u)*.5);transform:translateX(-50%);z-index:5;padding:calc(var(--u)*.25) calc(var(--u)*.9);border-radius:calc(var(--u)*.8);background:rgba(10,13,20,.5);color:#fff;font:600 calc(var(--u)*1.1)/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;opacity:.7;transition:opacity .4s}#kbBar.off{opacity:0}';
    document.head.appendChild(st);
    b = document.createElement('div');
    b.id = 'kbBar';
    b.className = 'off';
    b.textContent = KBT;
    a.appendChild(b);
  }
  let on = false;
  try {
    const helpEl = document.getElementById('kbhelp');
    on =
      !!SLB &&
      SLB.GS === 'match' &&
      !!SLB.M &&
      SLB.M.ph === 'mo' &&
      !(modalOpen && modalOpen()) &&
      !(minigame && minigame()) &&
      !(helpEl && !helpEl.classList.contains('hidden'));
  } catch (e) {}
  b.classList.toggle('off', !on);
}