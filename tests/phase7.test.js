// tests/phase7.test.js — Testes do simulador headless em sim/headless.js (Fase 7)

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { parseArgs, runSimulation, formatReport } = require('../sim/headless.js');

describe('Fase 7 — sim/headless.js arquitetura e CLI', () => {
  test('sim/headless.js importa apenas core/, engine/, data/, rules/ e modes/amb.js (sem render/input/ui)', () => {
    const simPath = path.join(__dirname, '..', 'sim', 'headless.js');
    const src = fs.readFileSync(simPath, 'utf8');

    assert.ok(src.includes('../src/core/index.js'));
    assert.ok(src.includes('../src/engine/index.js'));
    assert.ok(src.includes('../src/modes/amb.js'));
    assert.ok(!src.includes('../src/render/'), 'simulador headless não deve importar render/');
    assert.ok(!src.includes('../src/input/'), 'simulador headless não deve importar input/');
    assert.ok(!src.includes('../src/ui/'), 'simulador headless não deve importar ui/');
  });

  test('parseArgs interpreta flags --matches, --seed, --home, --away, --json e --per-match', () => {
    const opts = parseArgs(['--matches', '250', '--seed', '77', '--home=80', '--away', '70', '--json', '--per-match']);
    assert.strictEqual(opts.matches, 250);
    assert.strictEqual(opts.seed, 77);
    assert.strictEqual(opts.homeStrength, 80);
    assert.strictEqual(opts.awayStrength, 70);
    assert.strictEqual(opts.json, true);
    assert.strictEqual(opts.perMatch, true);
  });
});

describe('Fase 7 — Determinismo, estatísticas e critério de aceite (85 vs 65)', () => {
  test('simulação com mesma semente é determinística e sementes distintas divergem', async () => {
    const r1 = await runSimulation({ matches: 15, seed: 42, homeStrength: 85, awayStrength: 65 });
    const r2 = await runSimulation({ matches: 15, seed: 42, homeStrength: 85, awayStrength: 65 });
    const r3 = await runSimulation({ matches: 15, seed: 99, homeStrength: 85, awayStrength: 65 });

    assert.deepStrictEqual(r1.matches, r2.matches);
    assert.strictEqual(r1.summary.homeWins, r2.summary.homeWins);
    assert.strictEqual(r1.summary.draws, r2.summary.draws);
    assert.notDeepStrictEqual(r1.matches, r3.matches);

    for (const m of r1.matches) {
      assert.strictEqual(m.goals.length, 2);
      assert.ok(Math.abs(m.possession[0] + m.possession[1] - 100) < 0.25);
      assert.ok(m.shots[0] >= m.shotsOnTarget[0] && m.shots[1] >= m.shotsOnTarget[1]);
      assert.ok(m.fouls[0] >= 0 && m.fouls[1] >= 0);
      assert.strictEqual(m.cards.total[0], m.cards.yellow[0] + m.cards.red[0]);
      assert.strictEqual(m.cards.total[1], m.cards.yellow[1] + m.cards.red[1]);
    }

    const txt = formatReport(r1);
    assert.ok(txt.includes('Gols:'));
    assert.ok(txt.includes('Posse:'));
    assert.ok(txt.includes('Chutes:'));
    assert.ok(txt.includes('Chutes no gol:'));
    assert.ok(txt.includes('Faltas:'));
    assert.ok(txt.includes('Cartões:'));
  });

  test('1000 partidas entre clubes 85 vs 65 (seed 42): mais forte vence 60%-72% e empata 15%-22%', async () => {
    const res = await runSimulation({ matches: 1000, seed: 42, homeStrength: 85, awayStrength: 65 });
    const s = res.summary;

    assert.strictEqual(s.homeWins + s.draws + s.awayWins, 1000);
    assert.ok(
      s.homeWinPct >= 60 && s.homeWinPct <= 72,
      `Vitórias do clube mais forte (${s.homeWinPct}%) fora de 60%-72%`
    );
    assert.ok(
      s.drawPct >= 15 && s.drawPct <= 22,
      `Empates (${s.drawPct}%) fora de 15%-22%`
    );
    assert.ok(s.avgGoals[0] > s.avgGoals[1], 'clube 85 deve marcar mais gols em média que clube 65');
    assert.ok(s.avgShots[0] > s.avgShots[1], 'clube 85 deve finalizar mais que clube 65');
    assert.ok(s.avgFouls[0] + s.avgFouls[1] > 0, 'deve registrar faltas por partida');
    assert.ok(s.avgCards.total[0] + s.avgCards.total[1] > 0, 'deve registrar cartões por partida');
  });
});
