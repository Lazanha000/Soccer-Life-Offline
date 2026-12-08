// src/persist/storage.js — Persistência de slots, meta e load/save (Fase 5)
// Extraído de www/index.html preservando exatamente as chaves ps_save, ps_slots e ps_meta.

import { LGS } from '../data/leagues.js';
import { bkLater, bkNow } from './backup.js';
import { migrate, ecoMig, mgrMigrate } from './migrations.js';

export const SL = { cur: 0, sum: {} };
try {
  if (typeof localStorage !== 'undefined') {
    Object.assign(SL, JSON.parse(localStorage.getItem('ps_slots') || '{}'));
  }
} catch (e) {}

export const META = { mgr: 0 };
try {
  if (typeof localStorage !== 'undefined') {
    Object.assign(META, JSON.parse(localStorage.getItem('ps_meta') || '{}'));
  }
} catch (e) {}

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

function getStorage(storage) {
  if (storage) return storage;
  return typeof localStorage !== 'undefined' ? localStorage : null;
}

export const slotKey = (k) => (k ? 'ps_save_' + k : 'ps_save');

export function slotMax(ctx) {
  const c0 = getCtx(ctx);
  const IAP = c0 && c0.IAP ? c0.IAP : globalThis.IAP;
  return IAP && IAP.slots ? 6 : 2;
}

export function saveSL(storage) {
  const ls = getStorage(storage);
  try {
    if (ls) ls.setItem('ps_slots', JSON.stringify(SL));
  } catch (e) {}
}

export function saveMeta(storage) {
  const ls = getStorage(storage);
  try {
    if (ls) ls.setItem('ps_meta', JSON.stringify(META));
  } catch (e) {}
}

export function slotSum(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  if (!S) return null;
  const clubName = (c0 && c0.clubName) || globalThis.clubName || ((t, i) => String(i));
  const isMgr = (c0 && c0.isMgr) || (() => S.mode === 'manager');
  try {
    return {
      n: S.name,
      nat: S.nat,
      lg: S.lgNat,
      c: clubName(S.tier, S.club),
      t: S.tier,
      y: S.year,
      a: S.age,
      m: isMgr() ? (S.mgr && S.mgr.pm ? 'pm' : 'mgr') : 'pl',
      pos: S.pos,
      f: S.fmt === 'full' ? 1 : 0,
      r: S.phase === 'retired' ? 1 : 0,
    };
  } catch (e) {
    return null;
  }
}

export function save(ctx) {
  const c0 = getCtx(ctx);
  const SLGO = c0 ? c0.SLGO : false;
  if (SLGO) return;
  bkLater(c0);
  const S = c0 ? c0.S : null;
  const ls = getStorage(c0 && c0.storage);
  const fanCap = (c0 && c0.fanCap) || (() => {});
  const faRole = (c0 && c0.faRole) || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  try {
    if (S && ls) {
      fanCap();
      faRole();
      ls.setItem(slotKey(SL.cur), JSON.stringify(S));
      const m = slotSum(c0);
      const j = JSON.stringify(m);
      if (m && JSON.stringify(SL.sum[SL.cur]) !== j) {
        SL.sum[SL.cur] = m;
        saveSL(ls);
      }
    }
  } catch (e) {
    if (!save.ko) {
      save.ko = 1;
      try {
        fa('save_fail', {
          n: String(e && e.name).slice(0, 30),
          kb: Math.round(JSON.stringify(S).length / 1024),
        });
      } catch (_) {}
    }
  }
}

export function ecoDeck(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const money = (c0 && c0.money) || ((v) => String(v));
  const rf = (S && S.ecoRef) || 0;
  return {
    pause: true,
    closable: false,
    title: T('ecoT'),
    cards: [
      {
        art: 'item',
        data: { em: '🪙' },
        title: T('ecoT'),
        text: esc(T('ecoD')) + (rf ? '<br><br><b>' + esc(T('ecoRef', { c: money(rf) })) + '</b>' : ''),
        raw: true,
        btns: [
          {
            l: T('cont'),
            cls: 'hot',
            fn: () => {
              if (S) S.ecoShow = 0;
              save(c0);
              return null;
            },
          },
        ],
      },
    ],
  };
}

export function load(ctx) {
  const c0 = getCtx(ctx);
  const ls = getStorage(c0 && c0.storage);
  let loaded = null;
  try {
    const s = ls ? JSON.parse(ls.getItem(slotKey(SL.cur)) || 'null') : null;
    if (s && (s.v === 1 || s.v === 2)) loaded = s;
  } catch (e) {
    loaded = null;
  }
  if (c0) c0.S = loaded;

  const S = loaded;
  if (S) {
    const fanCap = (c0 && c0.fanCap) || (() => {});
    const setObj = (c0 && c0.setObj) || (() => {});
    const SPON_OLD = (c0 && c0.SPON_OLD) || ['Volta Energy', 'Kickster', 'Nova Telecom', 'Aurum Watches', 'Stellar Motors'];
    const SPON = (c0 && c0.SPON) || ['Quiosque Tropical', 'The Playground', 'Beach Volleyball World Tour', 'Retro Airport', 'IMPERIUM'];

    if (!S.style) S.style = { boot: 0, hs: 0, cel: 'rand' };
    migrate(c0);
    fanCap();
    if (S.sponsor && SPON_OLD.includes(S.sponsor.n)) {
      S.sponsor.n = SPON[SPON_OLD.indexOf(S.sponsor.n)];
    }
    if (S.tier > 2) S.tier = 2;
    if (!LGS[S.lgNat]) S.lgNat = 'IT';
    if (S.ph && S.ph.q) S.ph.q = S.ph.q.filter((x) => x.w !== 'developer');
    if (!S.mode) S.mode = 'player';
    if (S.pos === 'GK' && S.st && S.st.pos == null) {
      S.st.pos = Math.round((S.st.pac + S.st.dri) / 2);
    }
    if (S.pos === 'CB') {
      S.pos = 'CM';
      setObj();
    }
    if (S.lg && !S.obj) setObj();
    if (S.mode === 'manager') mgrMigrate(c0);
    ecoMig(c0);
    if (S.ft && ((S.car && S.car.apps > 0) || S.year > 2026 || S.lvl > 1)) {
      if (c0) c0.FT_STALE = (S.car && S.car.apps) || 0;
      delete S.ft;
      delete S.ftf;
      save(c0);
    }
  }
  return loaded;
}

export function slotGo(k, newc, ctx) {
  const c0 = getCtx(ctx);
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const closeDeckQuiet = (c0 && c0.closeDeckQuiet) || globalThis.closeDeckQuiet || (() => {});
  save(c0);
  if (c0) c0.SLGO = true;
  SL.cur = k;
  saveSL(c0 && c0.storage);
  bkNow(c0);
  fa(newc ? 'slot_new' : 'slot_switch', { slot: k });
  try {
    if (newc && typeof sessionStorage !== 'undefined') sessionStorage.setItem('ps_newc', '1');
  } catch (e) {}
  closeDeckQuiet();
  if (typeof location !== 'undefined') {
    setTimeout(() => {
      if (/vedi=/.test(location.search)) location.href = location.pathname;
      else location.reload();
    }, 60);
  }
}

export function slotDelCur(k, ctx) {
  const c0 = getCtx(ctx);
  const ls = getStorage(c0 && c0.storage);
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const closeDeckQuiet = (c0 && c0.closeDeckQuiet) || globalThis.closeDeckQuiet || (() => {});
  try {
    if (ls) ls.removeItem(slotKey(k));
  } catch (e) {}
  delete SL.sum[k];
  saveSL(ls);
  bkNow(c0);
  fa('slot_delete', { slot: k, cur: 1 });
  if (c0) {
    c0.SLGO = true;
    c0.S = null;
  }
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('ps_newc', '1');
  } catch (e) {}
  closeDeckQuiet();
  if (typeof location !== 'undefined') {
    setTimeout(() => {
      if (/vedi=/.test(location.search)) location.href = location.pathname;
      else location.reload();
    }, 60);
  }
}

export const slotOthers = (ctx) => Object.keys(SL.sum).some((k) => +k !== SL.cur && +k < slotMax(ctx));
