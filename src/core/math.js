// src/core/math.js — Utilitários matemáticos puros (Fase 1)
// Sem dependência de DOM, canvas ou estado de jogo.

export const hyp = Math.hypot;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Wrap de ângulo para o intervalo [-PI, PI].
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Interpolação linear.
export const lerp = (a, b, t) => a + (b - a) * t;