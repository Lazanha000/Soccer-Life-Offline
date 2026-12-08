// src/audio/crowd.js — Áudio de torcida, estádio e samples MP3 (Fase 5)
// Extraído de www/index.html mantendo comportamento idêntico ao original.

export const AU = { ctx: null, on: true, step: 0, next: 0 };
try {
  if (typeof localStorage !== 'undefined') {
    AU.on = localStorage.getItem('ps_snd') !== '0';
  }
} catch (e) {}

export const SMP = {};
export const SMPL = [
  'bed-small',
  'bed-big',
  'chant-1',
  'chant-2',
  'goal-1',
  'goal-2',
  'goal-3',
  'ooh-1',
  'ooh-2',
  'ooh-3',
  'whistle-short',
  'whistle-long',
];
export const SMPOFF = { 'goal-3': 2.4 };

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function crowdTo(v, tc) {
  if (!AU.ctx || !AU.crowd) return;
  AU.crowd.gain.setTargetAtTime(v, AU.ctx.currentTime, tc || 0.5);
}

export async function smpLoad() {
  if (typeof fetch !== 'function' || !AU.ctx) return;
  await Promise.all(
    SMPL.map(async (n) => {
      try {
        const r = await fetch('audio/' + n + '.mp3');
        if (r.ok) {
          SMP[n] = await AU.ctx.decodeAudioData(await r.arrayBuffer());
        }
      } catch (e) {}
    })
  );
  AU.bedN = null;
  bedSet(AU.tier);
}

export function smp(n, gain, out, t) {
  const b = SMP[n];
  if (!b || !AU.ctx) return null;
  const s = AU.ctx.createBufferSource();
  const gn = AU.ctx.createGain();
  s.buffer = b;
  gn.gain.value = gain;
  s.connect(gn);
  gn.connect(out || AU.sfx);
  const offset = Math.min(SMPOFF[n] || 0, Math.max(0, b.duration - 1));
  s.start(t || AU.ctx.currentTime, offset);
  return { s, g: gn };
}

export function smpAny(p, n) {
  const L = [];
  for (let i = 1; i <= n; i++) {
    if (SMP[p + i]) L.push(p + i);
  }
  if (!L.length) return null;
  const pickFn = globalThis.pick || ((a) => a[Math.floor(Math.random() * a.length)]);
  return pickFn(L);
}

export function bedSet(t) {
  AU.tier = t === undefined ? AU.tier : t;
  if (!AU.ctx || !AU.bedMix) return;
  const n = (AU.tier === undefined ? 3 : AU.tier) <= 1 ? 'bed-big' : 'bed-small';
  if (AU.bedN === n || !SMP[n]) return;
  AU.bedN = n;
  const c = AU.ctx;
  const now = c.currentTime;
  if (AU.bed) {
    const o = AU.bed;
    o.g.gain.setTargetAtTime(0, now, 0.4);
    setTimeout(() => {
      try {
        o.s.stop();
      } catch (e) {}
    }, 2500);
  }
  const b = smp(n, 0, AU.bedMix);
  if (b) {
    b.s.loop = true;
    b.g.gain.setTargetAtTime(1, now, 0.6);
    AU.bed = b;
  }
  try {
    if (AU.noiseOut && AU.crowd) AU.noiseOut.disconnect(AU.crowd);
  } catch (e) {}
}

export function chantTick(ctx) {
  const c0 = getCtx(ctx);
  const GS = c0 ? c0.GS : globalThis.GS;
  const M = c0 ? c0.M : globalThis.M;
  const TT = c0 ? c0.TT : (globalThis.TT || 0);
  const rrFn = (c0 && c0.rr) || globalThis.rr || ((a, b) => a + Math.random() * (b - a));
  if (!AU.ctx || !AU.on || GS !== 'match' || !M || M.comp === 'train') return;
  if (!AU.chantAt || AU.chantAt > TT + 80) AU.chantAt = TT + rrFn(6, 14);
  if (TT < AU.chantAt) return;
  AU.chantAt = TT + rrFn(28, 55);
  const n = smpAny('chant-', 2);
  if (n) smp(n, (AU.tier || 0) <= 1 ? 0.5 : 0.22);
}

export function crowdRoar(ctx) {
  if (!AU.ctx || !AU.crowd) return;
  const c0 = getCtx(ctx);
  const GS = c0 ? c0.GS : globalThis.GS;
  const t = AU.ctx.currentTime;
  AU.crowd.gain.cancelScheduledValues(t);
  AU.crowd.gain.setValueAtTime(AU.crowd.gain.value, t);
  AU.crowd.gain.linearRampToValueAtTime(0.6, t + 0.25);
  AU.crowd.gain.setTargetAtTime(GS === 'hub' ? 0.04 : 0.14, t + 1.6, 0.8);
}
