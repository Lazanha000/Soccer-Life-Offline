// src/audio/vib.js — Padrões e helper de vibração háptica (Fase 5)
// Extraído de www/index.html preservando todos os tempos de vibração originais.

export const VIBM = {
  post: 35,
  tackle: 28,
  header: 22,
  net: [40, 60, 90],
  save: 18,
  block: 18,
};

export function vib(p) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(p);
    }
  } catch (e) {}
}
