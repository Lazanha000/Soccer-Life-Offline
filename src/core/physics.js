// src/core/physics.js — Física pura de bola (Fase 1)
// Sem dependência de M, AMB, S, GS, DOM ou canvas.
// G é fixo (9.8) para preservar comportamento idêntico ao original.
// WX (vento/clima) é lido de globalThis se existir, caso contrário é ignorado.

const G = 9.8;

export function phys(b, h) {
  if (b.z > 0.001 || b.vz > 0) {
    b.vz -= G * h * (b.dip && b.vz < 0 ? 1.6 : 1);
    b.vy += b.ca * h;
    b.vx += (b.cax || 0) * h;
    const WX = globalThis.WX;
    if (WX && WX.k === 'wind' && b.z > 0.3) {
      b.vx += WX.ax * h;
      b.vy += WX.ay * h;
    }
  } else {
    const WX = globalThis.WX;
    const f = Math.exp(
      -(
        WX
          ? WX.k === 'rain'
            ? 0.55
            : WX.k === 'snow'
              ? 1.15
              : 0.75
          : 0.75
      ) * h
    );
    b.vx *= f;
    b.vy *= f;
    b.ca = 0;
    b.cax = 0;
  }
  b.px = b.x;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.z += b.vz * h;
  if (b.z < 0) {
    b.z = 0;
    if (b.vz < -1.6) {
      b.vz = -b.vz * 0.45;
      b.vx *= 0.85;
      b.vy *= 0.85;
      b.ca *= 0.4;
      b.cax = (b.cax || 0) * 0.4;
    } else {
      b.vz = 0;
    }
  }
}