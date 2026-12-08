// src/persist/migrations.js — Migrações de salvamentos antigos (Fase 5)
// Extraído de www/index.html mantendo compatibilidade com saves v1, economia pré-x25, manager e provino.

import { LN, ECO_K } from '../data/leagues.js';
import { FORMS } from '../data/formations.js';

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

export function migrate(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  if (!S || S.v >= 2) return;
  S.v = 2;
  S.lgNat = LN.includes(S.nat) ? S.nat : 'GB';
  const mt = (t) => Math.max(0, t - 1);
  S.tier = mt(S.tier);
  if (S.lg) {
    S.lg.t = S.tier;
    S.lg.nat = S.lgNat;
  }
  S.offers = null;
  for (const t of S.trophies || []) {
    if (t.k === 'lg0') t.k = 'elite';
    else if (/^lg[123]$/.test(t.k)) t.k = 'lg' + (+t.k[2] - 1);
  }
  for (const h of S.hist || []) h.t = mt(h.t);
  if (S.ss) {
    S.ss.gc = S.ss.gc || 0;
    S.ss.cs = S.ss.cs || 0;
    S.ss.sv = S.ss.sv || 0;
  }
  const saveFn = (c0 && c0.save) || (globalThis.__SL_PERSIST && globalThis.__SL_PERSIST.save);
  if (saveFn) saveFn(c0);
}

export function ecoMig(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  if (!S || S.eco) return;
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const K = ECO_K;
  const m = (v) => (typeof v === 'number' ? Math.round(v * K) : v);

  S.coins = m(S.coins || 0);
  S.wage = m(S.wage);
  if (S.gbon) S.gbon = m(S.gbon);
  if (S.sponsor) {
    for (const k of ['pm', 'pg', 'pcs']) {
      if (S.sponsor[k]) S.sponsor[k] = m(S.sponsor[k]);
    }
  }
  if (Array.isArray(S.offers)) {
    S.offers = S.offers.map((o) => (Array.isArray(o) ? [o[0], o[1], m(o[2]), o[3]] : o));
  }
  if (S.pre && S.pre.w) S.pre.w = m(S.pre.w);
  if (S.trOff && Array.isArray(S.trOff.L)) {
    S.trOff.L = S.trOff.L.map((o) => (Array.isArray(o) ? [o[0], o[1], m(o[2]), o[3]] : o));
  }
  if (S.biz) {
    for (const k in S.biz) {
      const o = S.biz[k];
      if (o) {
        o.tot = m(o.tot || 0);
        o.wk = (o.wk || []).map(m);
      }
    }
  }
  if (S.luna) {
    S.luna.tot = m(S.luna.tot || 0);
    S.luna.wk = (S.luna.wk || []).map(m);
  }
  if (S.mgr) {
    const g = S.mgr;
    g.budget = m(g.budget || 0);
    if (g.fin) {
      g.fin.in = m(g.fin.in || 0);
      g.fin.out = m(g.fin.out || 0);
    }
    for (const q of (g.squad || []).concat(g.youth || [])) {
      if (q.wage) q.wage = m(q.wage);
    }
    if (g.market && g.market.list) {
      for (const q of g.market.list) {
        if (q.wage) q.wage = m(q.wage);
        if (q.ask) q.ask = m(q.ask);
      }
    }
    for (const o of g.inbox || []) {
      if (o.price) o.price = m(o.price);
    }
    if (g.sponsor && g.sponsor.pm) g.sponsor.pm = m(g.sponsor.pm);
    g.lastFin = null;
  }
  S.paid = {};
  S.ecoShow = 1;
  const rf = 0;
  S.ecoY = S.year;
  S.eco = K;
  try {
    fa('eco_migrate', { k: K, ref: rf });
  } catch (e) {}
}

export function mgrMigrate(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  const m = S && S.mgr;
  if (!m) return;
  const ri = (c0 && c0.ri) || globalThis.ri || ((a, b) => a + Math.floor(Math.random() * (b - a + 1)));
  const skList = (c0 && c0.skList) || ((p) => (p.pos === 'GK' ? ['ref', 'han', 'pos', 'rus', 'kic'] : ['pac', 'sho', 'pas', 'dri', 'def']));
  const genSkills = (c0 && c0.genSkills) || (() => ({}));
  const genSta = (c0 && c0.genSta) || (() => 65);
  const autoXI = (c0 && c0.autoXI) || (() => {});

  m.form = FORMS[m.form] ? m.form : '4-3-3';
  m.xi = m.xi || [];
  m.staff = m.staff || {};
  m.youth = m.youth || [];
  m.inbox = m.inbox || [];
  m.news = m.news || [];
  for (const p of m.squad || []) {
    if (p.fm === undefined) p.fm = 0;
    if (p.mor === undefined) p.mor = 65;
    if (p.inj === undefined) p.inj = 0;
    if (p.con === undefined) p.con = p.id === 'me' ? 9 : ri(1, 3);
    if (p.id !== 'me' && (!p.sk || p.sk[skList(p)[0]] === undefined)) p.sk = genSkills(p);
    if (p.sta === undefined) p.sta = genSta(p.age);
    delete p.loan;
  }
  for (const y of m.youth) {
    if (y.sta === undefined) y.sta = genSta(y.age);
    if (!y.sk || y.sk[skList(y)[0]] === undefined) y.sk = genSkills(y);
  }
  if (!m.xi.length) autoXI();
}

export function fnMigrate(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  if (!S || S.fn == null) return;
  const FN_PH = (c0 && c0.FN_PH) || ['fmt', 'redo', 'ctry', 'les', 'gkask', 'gkles', 'trdone', 'role', 'debut', 'club', 'unv'];
  const isMgr = (c0 && c0.isMgr) || (() => S.mode === 'manager');
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const saveFn = (c0 && c0.save) || (globalThis.__SL_PERSIST && globalThis.__SL_PERSIST.save);
  const staleFunnelPhases = ['fmt', 'redo', 'ctry', 'les', 'gkask', 'gkles', 'trdone', 'role'];

  if (
    !FN_PH.includes(S.fn) ||
    isMgr() ||
    S.year > 2026 ||
    (S.round || 0) > 0 ||
    (S.hist && S.hist.length) ||
    (staleFunnelPhases.includes(S.fn) && S.car && S.car.apps > 0)
  ) {
    fa('fn_stale', { ph: String(S.fn) });
    delete S.fn;
    delete S.fnCl;
    if (saveFn) saveFn(c0);
  }
}
