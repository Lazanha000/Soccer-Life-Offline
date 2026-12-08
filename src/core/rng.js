// src/core/rng.js — Geração de números aleatórios (Fase 1)
// rand delega para Math.random para preservar comportamento atual do jogo.
// createRNG(seed) retorna um PRNG determinístico (mulberry32) para uso com semente.

let rngFn = Math.random;

export const rand = () => rngFn();

export function setRNG(fn) {
  rngFn = typeof fn === 'function' ? fn : Math.random;
}

export const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));

export const rr = (a, b) => a + rand() * (b - a);

export const pick = (a) => a[Math.floor(rand() * a.length)];

// PRNG determinístico com semente configurável (mulberry32).
// Útil para simulações headless e replay sem alterar o Math.random do jogo.
export function createRNG(seed) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}