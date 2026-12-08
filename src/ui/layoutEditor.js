// src/ui/layoutEditor.js — Editor visual de layout touch (#jlay) (Fase 4)
// Permite reposicionar o joystick virtual e o bloco de botões de ação e restaurar o padrão.

import { clamp } from '../core/index.js';
import { JOYF, applyJoyF, joyBase, joyR, saveJoyF } from '../input/touch.js';
import { updAct } from './bar.js';

const escFallback = (s) =>
  String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function joyLayout(ctx = globalThis.__SL_CTX) {
  if (typeof document === 'undefined') return;
  const c = ctx || {};
  const $ = (id) => document.getElementById(id);
  const T = c.T || ((k) => k);
  const esc = c.esc || escFallback;
  const jf = c.JOYF || JOYF;

  if (c.closeDeckQuiet) c.closeDeckQuiet();
  const joyB = $('joyB');
  if (!joyB || !joyB.parentElement) return;
  const host = joyB.parentElement;
  const o = document.createElement('div');
  o.id = 'jlay';
  o.innerHTML =
    '<div class="jlh">' +
    esc(T('jlHint')) +
    '</div><i id="jlJ"></i><b id="jlB"></b><div class="jlbar"><button id="jlR">' +
    esc(T('jlReset')) +
    '</button><button id="jlD" class="hot">' +
    esc(T('jlDone')) +
    '</button></div>';
  host.appendChild(o);
  c.JLAY = o;
  document.documentElement.classList.add('jl');

  const jpB = $('jpB');
  const jsB = $('jsB');
  const jcB = $('jcB');
  if (jpB) jpB.textContent = T('jPass');
  if (jsB && jsB.firstChild) jsB.firstChild.textContent = T('jShoot');
  if (jcB && jcB.firstChild) jcB.firstChild.textContent = T('jCurl');
  c.ACTH = '';
  updAct(c);

  const cv = c.cv || $('cv');
  const place = () => {
    if (!cv) return;
    const hr = host.getBoundingClientRect();
    const cr = cv.getBoundingClientRect();
    const W = c.W || 640;
    const H = c.H || 360;
    const k = cr.width / W;
    const B = joyBase(c.CVL || 0, W, H, jf);
    const r = joyR(H, jf) * k;
    const j = $('jlJ');
    if (j) {
      j.style.left = cr.left - hr.left + B.x * k - r + 'px';
      j.style.top = cr.top - hr.top + B.y * k - r + 'px';
      j.style.width = j.style.height = 2 * r + 'px';
    }
    const act = $('act');
    if (joyB && act) {
      const a = joyB.getBoundingClientRect();
      const b = act.getBoundingClientRect();
      const L = Math.min(a.left, b.left);
      const T2 = Math.min(a.top, b.top);
      const Rr = Math.max(a.right, b.right);
      const Bt = Math.max(a.bottom, b.bottom);
      const h = $('jlB');
      if (h) {
        h.style.left = L - hr.left - 6 + 'px';
        h.style.top = T2 - hr.top - 6 + 'px';
        h.style.width = Rr - L + 12 + 'px';
        h.style.height = Bt - T2 + 12 + 'px';
      }
    }
  };

  requestAnimationFrame(place);
  let dr = null;
  const down = (e, k) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.target.setPointerCapture(e.pointerId);
    } catch (_) {}
    dr = { k, x: e.clientX, y: e.clientY, bx: jf.bx || 0, by: jf.by || 0 };
  };

  const jlJ = $('jlJ');
  const jlB = $('jlB');
  if (jlJ) jlJ.addEventListener('pointerdown', (e) => down(e, 'j'));
  if (jlB) jlB.addEventListener('pointerdown', (e) => down(e, 'b'));

  o.addEventListener('pointermove', (e) => {
    if (!dr || !cv) return;
    const hr = host.getBoundingClientRect();
    const cr = cv.getBoundingClientRect();
    if (dr.k === 'j') {
      jf.jx = clamp((e.clientX - cr.left) / cr.width, 0.07, 0.93);
      jf.jy = clamp((e.clientY - cr.top) / cr.height, 0.3, 0.9);
    } else {
      jf.bx = clamp(dr.bx + (e.clientX - dr.x) / hr.width, -0.82, 0);
      jf.by = clamp(dr.by + (e.clientY - dr.y) / hr.height, -0.62, 0);
      applyJoyF(c);
    }
    place();
  });

  const up = () => {
    dr = null;
  };
  o.addEventListener('pointerup', up);
  o.addEventListener('pointercancel', up);

  const jlR = $('jlR');
  if (jlR) {
    jlR.onclick = () => {
      delete jf.jx;
      delete jf.jy;
      delete jf.bx;
      delete jf.by;
      applyJoyF(c);
      place();
    };
  }

  const jlD = $('jlD');
  if (jlD) {
    jlD.onclick = () => {
      saveJoyF(c);
      if (c.fa) {
        c.fa('joy_layout', {
          fix: jf.fix,
          sz: jf.sz,
          moved: jf.jx != null || !!jf.bx || !!jf.by ? 1 : 0,
        });
      }
      o.remove();
      c.JLAY = null;
      document.documentElement.classList.remove('jl');
      c.ACTH = '-';
      updAct(c);
      if (c.openDeck && c.optionsDeck) c.openDeck(c.optionsDeck());
    };
  }
}
