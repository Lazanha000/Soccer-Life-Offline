// sim/headless.js — Simulador headless de partidas IA vs IA (Fase 7)
// Importa apenas core/, engine/, data/, rules/ e modes/amb.js (sem render/, input/ ou ui/).

const DEFAULT_OPTIONS = {
  matches: 1000,
  seed: 42,
  homeStrength: 85,
  awayStrength: 65,
  json: false,
  perMatch: false,
};

function parseArgs(argv = process.argv.slice(2)) {
  const opts = { ...DEFAULT_OPTIONS };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--matches' && argv[i + 1] !== undefined) {
      opts.matches = Math.max(1, parseInt(argv[++i], 10) || DEFAULT_OPTIONS.matches);
    } else if (arg.startsWith('--matches=')) {
      opts.matches = Math.max(1, parseInt(arg.split('=')[1], 10) || DEFAULT_OPTIONS.matches);
    } else if (arg === '--seed' && argv[i + 1] !== undefined) {
      const s = Number(argv[++i]);
      opts.seed = Number.isFinite(s) ? s : DEFAULT_OPTIONS.seed;
    } else if (arg.startsWith('--seed=')) {
      const s = Number(arg.split('=')[1]);
      opts.seed = Number.isFinite(s) ? s : DEFAULT_OPTIONS.seed;
    } else if (arg === '--home' && argv[i + 1] !== undefined) {
      opts.homeStrength = Number(argv[++i]) || DEFAULT_OPTIONS.homeStrength;
    } else if (arg.startsWith('--home=')) {
      opts.homeStrength = Number(arg.split('=')[1]) || DEFAULT_OPTIONS.homeStrength;
    } else if (arg === '--away' && argv[i + 1] !== undefined) {
      opts.awayStrength = Number(argv[++i]) || DEFAULT_OPTIONS.awayStrength;
    } else if (arg.startsWith('--away=')) {
      opts.awayStrength = Number(arg.split('=')[1]) || DEFAULT_OPTIONS.awayStrength;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--per-match') {
      opts.perMatch = true;
    }
  }
  return opts;
}

function createLineup(str) {
  const mk = (id, n, pos) => ({ id, n, pos, ovr: str, fm: 0, sta: 72 });
  return [
    mk('gk0', 'Goleiro', 'GK'),
    mk('df0', 'Lateral D', 'DF'),
    mk('df1', 'Zagueiro 1', 'DF'),
    mk('df2', 'Zagueiro 2', 'DF'),
    mk('df3', 'Lateral E', 'DF'),
    mk('mf0', 'Volante', 'MF'),
    mk('mf1', 'Meia 1', 'MF'),
    mk('mf2', 'Meia 2', 'MF'),
    mk('fw0', 'Ponta D', 'FW'),
    mk('fw1', 'Centroavante', 'FW'),
    mk('fw2', 'Ponta E', 'FW'),
  ];
}

function poisson(lambda, rand) {
  let k = 0;
  let p = 1;
  const L = Math.exp(-Math.max(0, lambda));
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

function createHeadlessEvents(homeStrength, awayStrength, core) {
  const { clamp, rand, ri } = core;
  const dd = clamp(homeStrength - awayStrength, -30, 30);
  const lu = 1.4 * Math.exp(dd / 54);
  const lo = 1.4 * Math.exp(-dd / 54);

  const ev = [];
  const nb = poisson(lu * 1.55, rand);
  const nh = poisson(1.1 + lu * 0.8, rand);
  const ob = poisson(lo * 1.55, rand);
  const oh = poisson(1.1 + lo * 0.8, rand);

  for (let k = 0; k < nb; k++) ev.push({ m: ri(2, 89), k: 'ch', b: 1 });
  for (let k = 0; k < nh; k++) ev.push({ m: ri(2, 89), k: 'ch', b: 0 });
  for (let k = 0; k < ob; k++) ev.push({ m: ri(2, 89), k: 'oc', b: 1 });
  for (let k = 0; k < oh; k++) ev.push({ m: ri(2, 89), k: 'oc', b: 0 });
  ev.sort((a, b) => a.m - b.m);

  return { ev, lu, lo };
}

function simulateSingleMatch(matchIndex, homeStrength, awayStrength, deps) {
  const { core, engine, amb, rules } = deps;
  const { clamp, hyp, phys, pick, rand, ri, rr } = core;
  const { FIXED_DT, createFixedStepEngine } = engine;

  const { ev, lu, lo } = createHeadlessEvents(homeStrength, awayStrength, core);
  const xi = createLineup(homeStrength);
  const oppNames = Array.from({ length: 11 }, (_, i) => `Adv ${i + 1}`);
  const cards = {
    yellow: [0, 0],
    red: [0, 0],
  };

  const dummyEl = { innerHTML: '' };
  const ctx = {
    S: { pos: 'ST', lgNat: 'BR', mgr: { form: '4-3-3', ment: 'bal' } },
    M: {
      comp: 'league',
      usName: `Clube ${homeStrength}`,
      oppName: `Clube ${awayStrength}`,
      home: true,
      k0: { sh: '#c00000', sc: '#111111', so: '#c00000' },
      k1: { sh: '#0066cc', sc: '#ffffff', so: '#0066cc' },
      us: homeStrength,
      oppStr: awayStrength,
      lu,
      lo,
      sc: [0, 0],
      min: 0,
      ph: 'sim',
      fast: 6,
      wait: 0,
      half: false,
      ev,
      ei: 0,
      xi,
      oppNames,
      en: {},
      rat: {},
      gl: [],
      feed: [],
      st: { g: 0, a: 0, sh: 0, sot: 0 },
      st2: { poss: [0, 0], sh: [0, 0], sot: [0, 0], xg: [0, 0], co: [0, 0], fo: [0, 0] },
      mod: { a: 1, d: 1 },
      dmod: { a: 1, d: 1 },
      ins: { press: 'mid', tempo: 'mid', line: 'mid' },
      skip: true,
      reg: [],
    },
    AMB: null,
    DECK: null,
    MO: null,
    GS: 'match',
    WX: null,
    G: 9.8,
    SHK: 0,
    EXC: 0,
    rand,
    ri,
    rr,
    pick,
    clamp,
    hyp,
    phys: (b, h) => phys(b, h, { g: 9.8 }),
    $: () => dummyEl,
    T: (k) => k,
    esc: (s) => String(s),
    sname: (s) => String(s || ''),
    sfx: () => {},
    sfxQ: () => {},
    banner: () => {},
    toast: () => {},
    tifoGoal: () => {},
    crowdRoar: () => {},
    updSB: () => {},
    tlAdd: () => {},
    fa: () => {},
    isMgr: () => true,
    playsMoments: () => false,
    lineup: () => xi,
    effMod: () => ({ a: 1, d: 1 }),
    applyDecision: (a, d) => {
      ctx.M.dmod.a *= a;
      ctx.M.dmod.d *= d;
    },
    moFat: () => 0,
    staMax: () => 1,
    durSpd: () => 1,
    onCard: (team, kind) => {
      if (kind === 'R') cards.red[team]++;
      else cards.yellow[team]++;
    },
  };

  ctx.toU = (t, x) => amb.toU(t, x, ctx);
  ctx.fromU = (t, u) => amb.fromU(t, u, ctx);
  ctx.fromV = (t, y) => amb.fromV(t, y, ctx);
  ctx.ambOv = (p) => amb.ambOv(p, ctx);
  ctx.ambFat = (p) => amb.ambFat(p, ctx);
  ctx.ambGive = (p, x, y) => amb.ambGive(p, x, y, ctx);
  ctx.ambPass = (o, m, lb) => amb.ambPass(o, m, lb, ctx);
  ctx.setupAmb = (k0, k1, kt) => amb.setupAmb(k0, k1, kt, ctx);
  ctx.ambApplyReds = () => rules.ambApplyReds(ctx);
  ctx.ambRestart = (dt) => rules.ambRestart(dt, ctx);
  ctx.ambTackleWin = (p, o) => rules.ambTackleWin(p, o, ctx);
  ctx.ambTackleMiss = (p, o) => rules.ambTackleMiss(p, o, ctx);
  ctx.faOffLine = (t) => rules.faOffLine(t, ctx);
  ctx.faOffCheck = (o, m) => rules.faOffCheck(o, m, ctx);
  ctx.faAdv = (t) => rules.faAdv(t, ctx);
  ctx.faHdr = (A, t) => rules.faHdr(A, t);
  ctx.faDead = (A) => rules.faDead(A);
  ctx.faLive = (A) => rules.faLive(A, ctx);
  ctx.evGoal = (t) => {
    ctx.M.sc[t]++;
    ctx.setupAmb(ctx.M.k0, ctx.M.k1, 1 - t);
  };
  ctx.finishMatch = () => {
    ctx.M.ph = 'done';
  };
  ctx.fireChance = (e) => {
    const ours = e.k === 'ch';
    const dStr = ours ? homeStrength - awayStrength : awayStrength - homeStrength;
    const p = clamp((e.b ? 0.4 : 0.16) + dStr / 420, 0.04, 0.85);
    const goal = rand() < p;
    if (goal) ctx.M.sc[ours ? 0 : 1]++;
    amb.chanceResult(ours, goal, !!e.b, ctx);
  };

  amb.setupAmb(ctx.M.k0, ctx.M.k1, matchIndex % 2, ctx);

  const simEngine = createFixedStepEngine((dt) => {
    amb.updAmb(dt, ctx);
    amb.simTick(dt, ctx);
  });

  let guard = 0;
  while (ctx.M.ph !== 'done' && guard++ < 6000) {
    simEngine.stepDelta(FIXED_DT);
  }

  const st2 = ctx.M.st2;
  const possTot = st2.poss[0] + st2.poss[1] || 1;
  const poss0 = (st2.poss[0] / possTot) * 100;

  return {
    index: matchIndex,
    goals: [ctx.M.sc[0], ctx.M.sc[1]],
    possession: [Number(poss0.toFixed(1)), Number((100 - poss0).toFixed(1))],
    shots: [st2.sh[0], st2.sh[1]],
    shotsOnTarget: [st2.sot[0], st2.sot[1]],
    fouls: [st2.fo[0], st2.fo[1]],
    cards: {
      yellow: cards.yellow,
      red: cards.red,
      total: [cards.yellow[0] + cards.red[0], cards.yellow[1] + cards.red[1]],
    },
  };
}

async function runSimulation(rawOptions = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...rawOptions };
  const [core, engine, amb, rules] = await Promise.all([
    import('../src/core/index.js'),
    import('../src/engine/index.js'),
    import('../src/modes/amb.js'),
    import('../src/rules/index.js'),
  ]);

  const startedAt = Date.now();
  core.setRNG(core.createRNG(opts.seed >>> 0));

  const matches = [];
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  const totGoals = [0, 0];
  const totPoss = [0, 0];
  const totShots = [0, 0];
  const totSot = [0, 0];
  const totFouls = [0, 0];
  const totYellow = [0, 0];
  const totRed = [0, 0];

  try {
    const deps = { core, engine, amb, rules };
    for (let i = 0; i < opts.matches; i++) {
      const m = simulateSingleMatch(i, opts.homeStrength, opts.awayStrength, deps);
      matches.push(m);
      if (m.goals[0] > m.goals[1]) homeWins++;
      else if (m.goals[0] === m.goals[1]) draws++;
      else awayWins++;

      for (const t of [0, 1]) {
        totGoals[t] += m.goals[t];
        totPoss[t] += m.possession[t];
        totShots[t] += m.shots[t];
        totSot[t] += m.shotsOnTarget[t];
        totFouls[t] += m.fouls[t];
        totYellow[t] += m.cards.yellow[t];
        totRed[t] += m.cards.red[t];
      }
    }
  } finally {
    core.setRNG(null);
  }

  const n = opts.matches || 1;
  const round2 = (v) => Number((v / n).toFixed(2));
  const pct = (v) => Number(((v / n) * 100).toFixed(2));

  return {
    config: {
      matches: opts.matches,
      seed: opts.seed,
      homeStrength: opts.homeStrength,
      awayStrength: opts.awayStrength,
    },
    summary: {
      matches: opts.matches,
      seed: opts.seed,
      homeStrength: opts.homeStrength,
      awayStrength: opts.awayStrength,
      homeWins,
      draws,
      awayWins,
      homeWinPct: pct(homeWins),
      drawPct: pct(draws),
      awayWinPct: pct(awayWins),
      avgGoals: [round2(totGoals[0]), round2(totGoals[1])],
      avgPossession: [round2(totPoss[0]), round2(totPoss[1])],
      avgShots: [round2(totShots[0]), round2(totShots[1])],
      avgShotsOnTarget: [round2(totSot[0]), round2(totSot[1])],
      avgFouls: [round2(totFouls[0]), round2(totFouls[1])],
      avgCards: {
        yellow: [round2(totYellow[0]), round2(totYellow[1])],
        red: [round2(totRed[0]), round2(totRed[1])],
        total: [round2(totYellow[0] + totRed[0]), round2(totYellow[1] + totRed[1])],
      },
      durationMs: Date.now() - startedAt,
    },
    matches,
  };
}

function formatReport(result, includeMatches = false) {
  const s = result.summary;
  const lines = [
    `=== Simulador Headless Soccer Life (${s.matches} partidas | seed=${s.seed}) ===`,
    `Confronto: Força ${s.homeStrength} vs Força ${s.awayStrength}`,
    `Resultados: Vitórias (${s.homeStrength})=${s.homeWins} (${s.homeWinPct}%) | Empates=${s.draws} (${s.drawPct}%) | Vitórias (${s.awayStrength})=${s.awayWins} (${s.awayWinPct}%)`,
    '--- Médias por partida ---',
    `Gols:          ${s.avgGoals[0].toFixed(2)} vs ${s.avgGoals[1].toFixed(2)} (total ${(s.avgGoals[0] + s.avgGoals[1]).toFixed(2)})`,
    `Posse:         ${s.avgPossession[0].toFixed(1)}% vs ${s.avgPossession[1].toFixed(1)}%`,
    `Chutes:        ${s.avgShots[0].toFixed(2)} vs ${s.avgShots[1].toFixed(2)} (total ${(s.avgShots[0] + s.avgShots[1]).toFixed(2)})`,
    `Chutes no gol: ${s.avgShotsOnTarget[0].toFixed(2)} vs ${s.avgShotsOnTarget[1].toFixed(2)} (total ${(s.avgShotsOnTarget[0] + s.avgShotsOnTarget[1]).toFixed(2)})`,
    `Faltas:        ${s.avgFouls[0].toFixed(2)} vs ${s.avgFouls[1].toFixed(2)} (total ${(s.avgFouls[0] + s.avgFouls[1]).toFixed(2)})`,
    `Cartões:       ${s.avgCards.total[0].toFixed(2)} vs ${s.avgCards.total[1].toFixed(2)} (amarelos ${(s.avgCards.yellow[0] + s.avgCards.yellow[1]).toFixed(2)}, vermelhos ${(s.avgCards.red[0] + s.avgCards.red[1]).toFixed(2)})`,
    `Tempo total:   ${s.durationMs}ms`,
  ];

  if (includeMatches) {
    lines.push('--- Partidas ---');
    for (const m of result.matches) {
      lines.push(
        `#${m.index + 1}: gols ${m.goals[0]}-${m.goals[1]} | posse ${m.possession[0]}%-${m.possession[1]}% | chutes ${m.shots[0]}(${m.shotsOnTarget[0]})-${m.shots[1]}(${m.shotsOnTarget[1]}) | faltas ${m.fouls[0]}-${m.fouls[1]} | cartões ${m.cards.total[0]}-${m.cards.total[1]}`
      );
    }
  }
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const result = await runSimulation(opts);
  if (opts.json) {
    const out = opts.perMatch ? result : { config: result.config, summary: result.summary };
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(formatReport(result, opts.perMatch));
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = {
  DEFAULT_OPTIONS,
  parseArgs,
  runSimulation,
  formatReport,
};
