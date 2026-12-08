// src/engine/loop.js — Loop de física com timestep fixo (Fase 2)
// Acumula o delta time real e chama o callback de atualização com FIXED_DT,
// garantindo que a física da partida seja determinística independentemente
// do framerate ou de throttling de aba em segundo plano.
// Sem dependência de DOM, canvas ou estado de jogo.

export const FIXED_DT = 1 / 60;

// Cria um engine de passo fixo.
// updateFn recebe FIXED_DT a cada passo de física.
export function createFixedStepEngine(updateFn) {
  let accumulator = 0;
  let lastTime = null;

  return {
    // Chama updateFn com FIXED_DT quantas vezes couber no rdt acumulado.
    // Deve ser invocado a cada requestAnimationFrame com o delta real em segundos.
    step(rdtReal) {
      if (lastTime === null) {
        lastTime = performance.now();
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      accumulator += dt;

      while (accumulator >= FIXED_DT) {
        updateFn(FIXED_DT);
        accumulator -= FIXED_DT;
      }
    },

    // Avança com delta explícito em segundos (útil para simulação headless determinística).
    stepDelta(dtSeconds) {
      const dt = Math.min(0.05, Math.max(0, dtSeconds));
      accumulator += dt;
      while (accumulator >= FIXED_DT) {
        updateFn(FIXED_DT);
        accumulator -= FIXED_DT;
      }
    },

    reset() {
      accumulator = 0;
      lastTime = null;
    },

    get accumulator() {
      return accumulator;
    },
  };
}