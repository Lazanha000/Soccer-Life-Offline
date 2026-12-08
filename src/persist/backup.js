// src/persist/backup.js — Backup em arquivo (.txt assinado) e cópia nativa (Fase 5)
// Extraído de www/index.html mantendo formato BKFH, checksum FNV-1a e fluxo de restauração idênticos.

export const BKFK = /^ps_(save(_\d+)?(_gs)?|slots|meta|clubs|codes|daily|lang|snd|ctrl|cam|joyf|joyhelp|tip)$/;
export const BKFH = 'Soccer Life SAVE 1';

let BKT = 0;

function getCtx(ctx) {
  return ctx || globalThis.__SL_CTX || null;
}

function getStorage(storage) {
  if (storage) return storage;
  return typeof localStorage !== 'undefined' ? localStorage : null;
}

export function bkfB64(s) {
  const b = new TextEncoder().encode(s);
  let o = '';
  for (let i = 0; i < b.length; i += 0x8000) {
    o += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  }
  return btoa(o);
}

export function bkfUnB64(s) {
  const a = atob(s);
  const u = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i);
  return new TextDecoder().decode(u);
}

export function bkfSum(s) {
  let h = 0x811c9dc5;
  const t = 'pS4dic·' + s;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36);
}

export function bkfKeys(storage) {
  const ls = getStorage(storage);
  const o = {};
  if (!ls) return o;
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i);
    if (k && BKFK.test(k)) o[k] = ls.getItem(k);
  }
  return o;
}

export const bkfCount = (o) => Object.keys(o).filter((k) => /^ps_save(_\d+)?$/.test(k)).length;

export function bkfHas(storage) {
  try {
    return bkfCount(bkfKeys(storage)) > 0;
  } catch (e) {
    return false;
  }
}

export function bkfText(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  const SLGO = c0 ? c0.SLGO : false;
  const APPV = c0 ? c0.APPV : '';
  const saveFn = c0 && c0.save ? c0.save : globalThis.__SL_PERSIST && globalThis.__SL_PERSIST.save;
  if (S && !SLGO && saveFn) saveFn(c0);
  const storage = c0 && c0.storage ? c0.storage : undefined;
  const b = bkfB64(
    JSON.stringify({
      app: 'SoccerLife',
      v: 1,
      at: new Date().toISOString(),
      ver: APPV || '',
      keys: bkfKeys(storage),
    })
  );
  return BKFH + '\n' + b + '\n' + bkfSum(b) + '\n';
}

export function bkfName(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return 'Soccer-Life-save-' + date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) + '.txt';
}

export async function bkfExport(ctx) {
  const c0 = getCtx(ctx);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const toast = (c0 && c0.toast) || globalThis.toast || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const openDeck = (c0 && c0.openDeck) || globalThis.openDeck || (() => {});
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const NATIVE = !!(c0 && c0.NATIVE);
  const IOS = !!(c0 && c0.IOS);
  const PLUG = (c0 && c0.PLUG) || {};

  let txt;
  try {
    txt = bkfText(c0);
  } catch (e) {
    toast(T('bkfExpFail'));
    fa('save_file', { action: 'export_fail' });
    return;
  }
  const name = bkfName();
  fa('save_file', { action: 'export', n: bkfCount(bkfKeys(c0 && c0.storage)), kb: Math.round(txt.length / 1024) });
  if (NATIVE && PLUG.Filesystem) {
    let docs = false;
    if (!IOS) {
      try {
        await PLUG.Filesystem.writeFile({ path: name, data: txt, directory: 'DOCUMENTS', encoding: 'utf8' });
        docs = true;
      } catch (e) {}
    }
    if (PLUG.Share) {
      try {
        const w = await PLUG.Filesystem.writeFile({ path: name, data: txt, directory: 'CACHE', encoding: 'utf8' });
        await PLUG.Share.share({ title: 'Soccer Life', files: [w.uri], dialogTitle: T('bkfShare') });
        fa('save_file', { action: 'shared', docs: docs ? 1 : 0 });
        return;
      } catch (e) {
        if (/cancel/i.test(String(e && (e.message || e)))) {
          fa('save_file', { action: 'share_cancel', docs: docs ? 1 : 0 });
          if (docs) toast(T('bkfSaved', { f: name }));
          return;
        }
      }
    }
    if (docs) {
      openDeck({
        title: T('bkfT'),
        cards: [{ art: 'item', data: { em: '💾' }, title: T('bkfT'), text: esc(T('bkfSaved', { f: name })), btns: [{ l: T('cont'), cls: 'hot' }] }],
      });
      return;
    }
    toast(T('bkfExpFail'));
    fa('save_file', { action: 'export_fail' });
    return;
  }
  try {
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  } catch (e) {
    toast(T('bkfExpFail'));
  }
}

export function bkfParse(txt) {
  try {
    const L = String(txt || '')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    const i = L.indexOf(BKFH);
    if (i < 0 || L.length < i + 3) return null;
    const b = L.slice(i + 1, L.length - 1).join('').replace(/\s+/g, '');
    const sum = L[L.length - 1];
    if (!b || bkfSum(b) !== sum) return null;
    const o = JSON.parse(bkfUnB64(b));
    if (!o || o.app !== 'SoccerLife' || !o.keys || typeof o.keys !== 'object') return null;
    const keys = {};
    for (const k in o.keys) {
      if (BKFK.test(k) && typeof o.keys[k] === 'string') keys[k] = o.keys[k];
    }
    const n = bkfCount(keys);
    return n ? { keys, n, at: o.at || '' } : null;
  } catch (e) {
    return null;
  }
}

export function bkfRows(keys, ctx) {
  const c0 = getCtx(ctx);
  const flag = (c0 && c0.flag) || globalThis.flag || ((cc) => cc);
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  let sl = {};
  try {
    sl = JSON.parse(keys.ps_slots || '{}') || {};
  } catch (e) {}
  const sum = sl.sum || {};
  const out = [];
  for (const k of Object.keys(keys).filter((k) => /^ps_save(_\d+)?$/.test(k)).sort()) {
    const i = k === 'ps_save' ? 0 : +k.slice(8);
    let m = sum[i];
    if (!m) {
      try {
        const x = JSON.parse(keys[k]);
        m = { n: x.name, nat: x.nat, y: x.year };
      } catch (e) {
        m = { n: '?' };
      }
    }
    out.push(
      (m.m === 'mgr' ? '👔' : flag(m.nat || 'IT')) +
        ' <b>' +
        esc(m.n || '?') +
        '</b>' +
        (m.c ? ' · ' + esc(m.c) : '') +
        (m.y ? ' · ' + m.y + '/' + String(m.y + 1).slice(2) : '')
    );
  }
  return out;
}

export function bkfBack(ctx) {
  const c0 = getCtx(ctx);
  const S = c0 ? c0.S : null;
  const optionsDeck = (c0 && c0.optionsDeck) || globalThis.optionsDeck;
  const welcomeDeck = (c0 && c0.welcomeDeck) || globalThis.welcomeDeck;
  return S ? { deck: optionsDeck() } : { deck: welcomeDeck() };
}

export function bkfHowDeck(back, ctx) {
  const c0 = getCtx(ctx);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const S = c0 ? c0.S : null;
  const P = { o: T('optionsT'), s: T('bkfT'), v: T('bkfSave'), l: T('bkfLoad'), p: T('bkfPick'), r: T('restore') };
  const two = (k) => '<b>🤖 Android</b><br>' + esc(T(k + 'A', P)) + '<br><b>🍎 iPhone</b><br>' + esc(T(k + 'I', P));
  fa('save_file', { action: 'how' });
  const C = [
    ['💾', 'bkfH1', two('bkfH1')],
    ['📸', 'bkfH2', esc(T('bkfH2D', P))],
    ['📥', 'bkfH3', two('bkfH3')],
    ['📱', 'bkfH4', esc(T('bkfH4D', P))],
  ];
  return {
    title: T('cpHow'),
    closable: !!S,
    cards: C.map(([em, k, tx], i) => ({
      art: 'item',
      data: { em },
      title: i + 1 + '. ' + T(k + 'T'),
      raw: true,
      text: tx,
      btns: i === C.length - 1 ? [{ l: T('cont'), cls: 'hot', fn: back }] : [],
    })),
  };
}

export function bkfPickDeck(ctx) {
  const c0 = getCtx(ctx);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const S = c0 ? c0.S : null;
  fa('save_file', { action: 'import_open', has: bkfHas(c0 && c0.storage) ? 1 : 0 });
  return {
    title: T('bkfLoad'),
    closable: !!S,
    cards: [
      {
        art: 'item',
        data: { em: '📥' },
        title: T('bkfLoad'),
        text: esc(T('bkfPickD')),
        btns: [
          {
            l: '📄 ' + T('bkfPick'),
            cls: 'hot',
            fn: () => {
              bkfPickFile(c0);
              return 'keep';
            },
          },
          { l: T('cancel'), fn: () => bkfBack(c0) },
        ],
      },
    ],
  };
}

export function bkfPickFile(ctx) {
  const c0 = getCtx(ctx);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const toast = (c0 && c0.toast) || globalThis.toast || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const openDeck = (c0 && c0.openDeck) || globalThis.openDeck || (() => {});
  const f = document.createElement('input');
  f.type = 'file';
  f.accept = '.txt,text/plain,*/*';
  f.onchange = () => {
    const x = f.files && f.files[0];
    if (!x) return;
    if (x.size > 40e6) {
      toast(T('bkfBad'));
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      const P = bkfParse(String(r.result || ''));
      if (!P) {
        toast(T('bkfBad'));
        fa('save_file', { action: 'bad', kb: Math.round(x.size / 1024) });
        return;
      }
      openDeck(bkfConfirmDeck(P, c0));
    };
    r.readAsText(x);
  };
  f.click();
}

export function bkfConfirmDeck(P, ctx) {
  const c0 = getCtx(ctx);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const esc = (c0 && c0.esc) || globalThis.esc || ((s) => String(s));
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const S = c0 ? c0.S : null;
  const has = bkfHas(c0 && c0.storage);
  const rows = bkfRows(P.keys, c0);
  return {
    title: T('bkfLoad'),
    closable: !!S,
    cards: [
      {
        art: 'item',
        data: { em: '📥' },
        title: T('bkfLoad'),
        raw: true,
        text:
          esc(T('bkfIn', { n: P.n })) +
          '<br>' +
          rows.slice(0, 6).join('<br>') +
          (has ? '<br><br><b>⚠️ ' + esc(T('bkfRepl')) + '</b>' : ''),
        btns: [
          {
            l: '📥 ' + T('bkfLoad'),
            cls: 'hot',
            fn: () => {
              bkfApply(P, c0);
              return 'keep';
            },
          },
          {
            l: T('cancel'),
            fn: () => {
              fa('save_file', { action: 'import_cancel' });
              return bkfBack(c0);
            },
          },
        ],
      },
    ],
  };
}

export function bkfApply(P, ctx) {
  const c0 = getCtx(ctx);
  const ls = getStorage(c0 && c0.storage);
  const T = (c0 && c0.T) || globalThis.T || ((k) => k);
  const toast = (c0 && c0.toast) || globalThis.toast || (() => {});
  const fa = (c0 && c0.fa) || globalThis.fa || (() => {});
  const closeDeckQuiet = (c0 && c0.closeDeckQuiet) || globalThis.closeDeckQuiet || (() => {});
  const old = bkfKeys(ls);
  try {
    if (ls) {
      for (const k in old) ls.removeItem(k);
      for (const k in P.keys) ls.setItem(k, P.keys[k]);
    }
  } catch (e) {
    try {
      if (ls) {
        for (const k in bkfKeys(ls)) ls.removeItem(k);
        for (const k in old) ls.setItem(k, old[k]);
      }
    } catch (e2) {}
    fa('save_file', { action: 'import_fail', err: String((e && e.name) || e).slice(0, 40) });
    toast(T('bkfFail'));
    return;
  }
  if (c0) {
    c0.SLGO = true;
    c0.S = null;
  }
  bkNow(c0);
  fa('save_file', { action: 'import', n: P.n });
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('ps_bkfdone', '1');
  } catch (e) {}
  closeDeckQuiet();
  if (typeof location !== 'undefined') {
    setTimeout(() => {
      if (/vedi=/.test(location.search)) location.href = location.pathname;
      else location.reload();
    }, 60);
  }
}

export function bkNow(ctx) {
  const c0 = getCtx(ctx);
  clearTimeout(BKT);
  BKT = 0;
  const NATIVE = !!(c0 && c0.NATIVE);
  const PLUG = (c0 && c0.PLUG) || {};
  const ls = getStorage(c0 && c0.storage);
  if (!NATIVE || !PLUG.Filesystem || !ls) return;
  try {
    const o = {};
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (/^ps_/.test(k)) o[k] = ls.getItem(k);
    }
    Promise.resolve(
      PLUG.Filesystem.writeFile({ path: 'carriere.json', data: JSON.stringify(o), directory: 'DATA', encoding: 'utf8' })
    ).catch(() => {});
  } catch (e) {}
}

export function bkLater(ctx) {
  const c0 = getCtx(ctx);
  const NATIVE = !!(c0 && c0.NATIVE);
  if (NATIVE && !BKT) {
    BKT = setTimeout(function w() {
      const cur = getCtx(ctx);
      if (cur && cur.GS === 'match' && cur.M && cur.M.ph === 'mo') {
        BKT = setTimeout(w, 4000);
        return;
      }
      bkNow(cur);
    }, 4000);
  }
}

export async function bkRestore(ctx) {
  const c0 = getCtx(ctx);
  const NATIVE = !!(c0 && c0.NATIVE);
  const PLUG = (c0 && c0.PLUG) || {};
  const ls = getStorage(c0 && c0.storage);
  if (!NATIVE || !PLUG.Filesystem || !ls) return;
  const persist = globalThis.__SL_PERSIST;
  const curSlot = c0 && c0.SL ? c0.SL.cur : (persist && persist.SL ? persist.SL.cur : 0);
  const slotKeyFn = (persist && persist.slotKey) || ((k) => (k ? 'ps_save_' + k : 'ps_save'));
  try {
    const k0 = slotKeyFn(curSlot);
    if (
      ls.getItem(k0) ||
      (typeof sessionStorage !== 'undefined' &&
        (sessionStorage.getItem('ps_newc') || sessionStorage.getItem('ps_rest')))
    ) {
      return;
    }
    const r = await PLUG.Filesystem.readFile({ path: 'carriere.json', directory: 'DATA', encoding: 'utf8' });
    const o = JSON.parse(r.data);
    if (!o[k0]) return;
    let n = 0;
    for (const k in o) {
      if (/^ps_/.test(k) && ls.getItem(k) === null) {
        ls.setItem(k, o[k]);
        n++;
      }
    }
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('ps_rest', '1');
    ls.setItem('ps_restN', String(n));
    if (typeof location !== 'undefined') setTimeout(() => location.reload(), 200);
  } catch (e) {}
}
