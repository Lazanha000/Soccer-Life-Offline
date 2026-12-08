// src/audio/sfx.js — Sintetizador WebAudio, música de fundo e efeitos sonoros (Fase 5)
// Extraído de www/index.html preservando exatamente todos os efeitos e cooldowns.

import { VIBM, vib } from './vib.js';
import { AU, SMP, crowdTo, smpLoad, smp, smpAny } from './crowd.js';

export const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
export const MUS = ['musica1', 'musica2', 'musica3'];
let MUSI = 0;
let lastS = {};
let schedStarted = false;

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function env(gn, t, a, p, dec) {
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, p), t + a);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

export function tone(t, type, f0, f1, dur, p, out, a, send) {
  const c = AU.ctx;
  const o = c.createOscillator();
  const gn = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.connect(gn);
  gn.connect(out);
  if (send && AU.revIn) gn.connect(AU.revIn);
  env(gn, t, a || 0.004, p, dur);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

export function nz(t, dur, type, f, q, p, out, a) {
  const c = AU.ctx;
  const s = c.createBufferSource();
  const fl = c.createBiquadFilter();
  const gn = c.createGain();
  s.buffer = AU.noise;
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = q || 1;
  s.connect(fl);
  fl.connect(gn);
  gn.connect(out);
  env(gn, t, a || 0.003, p, dur);
  s.start(t, Math.random() * 2);
  s.stop(t + dur + 0.1);
  return fl;
}

export function auIR(c, sec) {
  const len = Math.round(c.sampleRate * sec);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
  }
  return ir;
}

export function musInit() {
  if (AU.mus) return;
  if (typeof Audio === 'undefined') return;
  try {
    const a = new Audio();
    a.preload = 'auto';
    a.loop = false;
    a.volume = 0.4;
    a.src = 'audio/' + MUS[MUSI] + '.mp3';
    a.addEventListener('ended', () => {
      MUSI = (MUSI + 1) % MUS.length;
      a.src = 'audio/' + MUS[MUSI] + '.mp3';
    });
    AU.mus = { a, on: false };
  } catch (e) {}
}

export function musPlay() {
  const m = AU.mus;
  if (!m) return;
  try {
    const p = m.a.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

export function auSched(ctx) {
  const m = AU.mus;
  if (!m) return;
  const c0 = getCtx(ctx);
  const GS = c0 ? c0.GS : globalThis.GS;
  const LOWB = c0 ? c0.LOWB : globalThis.LOWB;
  const play = GS === 'hub' && AU.on && !LOWB;
  if (play) {
    m.on = true;
    if (m.a.paused) musPlay();
  } else if (m.on) {
    m.on = false;
    m.a.pause();
  }
}

export function auInit(ctx) {
  if (AU.ctx) return;
  if (typeof window === 'undefined') return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  let c;
  try {
    c = new AC({ latencyHint: 'balanced' });
  } catch (e) {
    try {
      c = new AC();
    } catch (e2) {
      return;
    }
  }
  const c0 = getCtx(ctx);
  const LOWB = c0 ? !!c0.LOWB : false;
  const LQ = c0 && typeof c0.LQ === 'function' ? c0.LQ : () => false;
  const GS = c0 ? c0.GS : 'hub';

  AU.ctx = c;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 3;
  AU.master = c.createGain();
  AU.master.gain.value = AU.on ? 0.85 : 0;
  AU.master.connect(comp);
  comp.connect(c.destination);
  AU.comp = comp;

  AU.music = c.createGain();
  AU.music.gain.value = LOWB ? 0 : 0.36;
  AU.music.connect(AU.master);

  AU.sfx = c.createGain();
  AU.sfx.gain.value = 0.8;
  AU.sfx.connect(AU.master);

  AU.revIn = c.createGain();
  AU.revIn.gain.value = 0.3;
  if (!LQ()) {
    AU.rev = c.createConvolver();
    AU.rev.buffer = auIR(c, 1.2);
    AU.revIn.connect(AU.rev);
    AU.rev.connect(AU.master);
  }

  const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  const d = nb.getChannelData(0);
  let l = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    l = l * 0.6 + w * 0.4;
    d[i] = l;
  }
  AU.noise = nb;

  const src = c.createBufferSource();
  src.buffer = nb;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 650;
  bp.Q.value = 0.5;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2400;
  AU.crowd = c.createGain();
  AU.crowd.gain.value = 0;
  src.connect(bp);
  bp.connect(lp);
  lp.connect(AU.crowd);

  AU.amb = c.createGain();
  AU.amb.gain.value = LOWB ? 0 : 1;
  AU.amb.connect(AU.master);
  AU.crowd.connect(AU.amb);
  src.start();

  AU.noiseOut = lp;
  AU.bedMix = c.createGain();
  AU.bedMix.gain.value = 2;
  AU.bedMix.connect(AU.crowd);
  smpLoad();

  AU.next = c.currentTime + 0.15;
  musInit();
  if (!schedStarted) {
    schedStarted = true;
    setInterval(() => auSched(globalThis.__SL_CTX), 250);
  }
  crowdTo(GS === 'hub' ? 0.04 : 0.13);
}

export function auResume(ctx) {
  const c0 = getCtx(ctx);
  auInit(c0);
  if (AU.ctx && AU.ctx.state !== 'running' && AU.ctx.state !== 'closed') {
    try {
      const r = AU.ctx.resume();
      if (r && r.catch) r.catch(() => {});
    } catch (e) {}
  }
  const GS = c0 ? c0.GS : globalThis.GS;
  const LOWB = c0 ? c0.LOWB : globalThis.LOWB;
  if (AU.mus && GS === 'hub' && AU.on && !LOWB && AU.mus.a.paused) musPlay();
}

export function sfx(k, ctx) {
  const c0 = getCtx(ctx);
  const GS = c0 ? c0.GS : globalThis.GS;
  const M = c0 ? c0.M : globalThis.M;
  const TT = c0 ? c0.TT : (globalThis.TT || 0);

  if (k.startsWith('whistle') && c0) {
    c0.REFW = TT;
  }
  if (VIBM[k] && GS === 'match' && M && M.ph === 'mo') {
    vib(VIBM[k]);
  }
  if (!AU.ctx || !AU.on) return;
  const c = AU.ctx;
  const t = c.currentTime + 0.01;
  const o = AU.sfx;
  if (lastS[k] && t - lastS[k] < 0.06) return;
  lastS[k] = t;

  switch (k) {
    case 'click':
      tone(t, 'sine', 900, null, 0.04, 0.05, o);
      break;
    case 'tick':
      tone(t, 'sine', 1400, null, 0.03, 0.04, o);
      break;
    case 'kick':
      tone(t, 'sine', 190, 70, 0.09, 0.4, o, 0.002);
      nz(t, 0.04, 'bandpass', 1400, 1, 0.15, o);
      break;
    case 'shot':
      tone(t, 'sine', 160, 50, 0.14, 0.7, o, 0.002);
      nz(t, 0.06, 'bandpass', 900, 1, 0.35, o);
      break;
    case 'touch':
      tone(t, 'sine', 220, 110, 0.05, 0.18, o, 0.002);
      break;
    case 'tackle':
      nz(t, 0.12, 'lowpass', 600, 0.8, 0.35, o);
      tone(t, 'sine', 120, 60, 0.1, 0.25, o);
      break;
    case 'whoosh':
      nz(t, 0.2, 'bandpass', 2200, 0.7, 0.12, o, 0.05);
      break;
    case 'block':
      tone(t, 'sine', 140, 60, 0.1, 0.5, o);
      nz(t, 0.06, 'lowpass', 800, 1, 0.3, o);
      break;
    case 'header':
      tone(t, 'sine', 260, 120, 0.07, 0.5, o, 0.002);
      nz(t, 0.05, 'bandpass', 1200, 1, 0.25, o);
      break;
    case 'catch':
      nz(t, 0.08, 'lowpass', 500, 1, 0.35, o);
      tone(t, 'sine', 180, 90, 0.06, 0.3, o);
      break;
    case 'save':
      nz(t, 0.09, 'bandpass', 700, 1, 0.4, o);
      break;
    case 'post':
      for (const f of [880, 1320, 2090]) {
        tone(t, 'sine', f, f * 0.98, 0.6, 0.12, o, 0.002, true);
      }
      tone(t, 'sine', 200, 90, 0.08, 0.4, o);
      break;
    case 'net':
      nz(t, 0.35, 'highpass', 2500, 0.6, 0.18, o, 0.02);
      break;
    case 'goal':
      [62, 66, 69, 74].forEach((n, i) =>
        tone(t + i * 0.06, 'sawtooth', NOTE(n), null, 0.6, 0.05, o, 0.01, true)
      );
      if (!smp(smpAny('goal-', 3), 0.95, o, t)) {
        nz(t, 1.8, 'bandpass', 900, 0.4, 0.3, o, 0.2);
      }
      break;
    case 'ooh': {
      if (smp(smpAny('ooh-', 3), 0.75, o, t)) break;
      const f = nz(t, 0.9, 'bandpass', 500, 2, 0.25, o, 0.15);
      f.frequency.setValueAtTime(420, t);
      f.frequency.linearRampToValueAtTime(820, t + 0.5);
      break;
    }
    case 'bad':
      tone(t, 'triangle', 300, 180, 0.2, 0.08, o);
      break;
    case 'coin':
      tone(t, 'square', 1318, null, 0.06, 0.05, o);
      tone(t + 0.06, 'square', 1760, null, 0.12, 0.05, o);
      break;
    case 'level':
      [69, 73, 76, 81].forEach((n, i) =>
        tone(t + i * 0.07, 'square', NOTE(n), null, 0.14, 0.05, o)
      );
      break;
    case 'whistle1':
    case 'whistle2':
    case 'whistle3': {
      const n = +k.slice(-1);
      if (SMP['whistle-short']) {
        for (let i = 0; i < n; i++) {
          smp(i === n - 1 && n > 1 ? 'whistle-long' : 'whistle-short', 0.55, o, t + i * 0.42);
        }
        break;
      }
      for (let i = 0; i < n; i++) {
        const t0 = t + i * 0.32;
        const dur = i === n - 1 ? 0.55 : 0.2;
        const os = c.createOscillator();
        const lf = c.createOscillator();
        const lg = c.createGain();
        const gn = c.createGain();
        os.type = 'sine';
        os.frequency.value = 2950;
        lf.frequency.value = 34;
        lg.gain.value = 140;
        lf.connect(lg);
        lg.connect(os.frequency);
        os.connect(gn);
        gn.connect(o);
        env(gn, t0, 0.01, 0.12, dur);
        os.start(t0);
        lf.start(t0);
        os.stop(t0 + dur + 0.05);
        lf.stop(t0 + dur + 0.05);
      }
      break;
    }
  }
}

export function sfxQ(k, ctx) {
  const randFn = (ctx && ctx.rand) || globalThis.rand || Math.random;
  if (randFn() < 0.6) sfx(k, ctx);
}

export function setSound(on, ctx) {
  AU.on = on;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ps_snd', on ? '1' : '0');
    }
  } catch (e) {}
  if (AU.ctx && AU.master) {
    AU.master.gain.setTargetAtTime(on ? 0.85 : 0, AU.ctx.currentTime, 0.05);
  }
  const c0 = getCtx(ctx);
  const $ = (c0 && c0.$) || (typeof document !== 'undefined' ? (id) => document.getElementById(id) : null);
  const el = $ ? $('sndB') : null;
  if (el) el.textContent = on ? '♪ ON' : '♪ OFF';
  auSched(c0);
}

export function resetSfxState() {
  lastS = {};
}
