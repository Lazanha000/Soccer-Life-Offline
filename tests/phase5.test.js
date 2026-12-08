// tests/phase5.test.js — Testes dos módulos data/, audio/, persist/, ai/, rules/ e integridade do dist/index.html (Fase 5)

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function loadModules() {
  const data = await import('../src/data/index.js');
  const audio = await import('../src/audio/index.js');
  const persist = await import('../src/persist/index.js');
  const ai = await import('../src/ai/index.js');
  const rules = await import('../src/rules/index.js');
  return { data, audio, persist, ai, rules };
}

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(i) {
      return Array.from(map.keys())[i] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _map: map,
  };
}

describe('Fase 5 — data/ (leagues, formations, weather)', () => {
  test('LGS possui 43 países e LGF possui 29 ligas completas incluindo PY e CR', async () => {
    const { data } = await loadModules();
    assert.strictEqual(data.LN.length, 43);
    assert.strictEqual(Object.keys(data.LGS).length, 43);
    assert.strictEqual(Object.keys(data.LGF).length, 29);
    assert.ok(Array.isArray(data.LGF.PY) && data.LGF.PY.length === 3);
    assert.ok(Array.isArray(data.LGF.CR) && data.LGF.CR.length === 3);
    assert.ok(data.LGS.BR && data.LGS.BR.length === 3);
  });

  test('FORMS, POSW e MOW preservam formações e pesos esperados', async () => {
    const { data } = await loadModules();
    assert.deepStrictEqual(data.FORMS['4-3-3'], { DF: 4, MF: 3, FW: 3 });
    assert.deepStrictEqual(data.FORMS['4-2-3-1'], { DF: 4, MF: 5, FW: 1 });
    assert.strictEqual(data.POSW.ST.sho, 0.4);
    assert.strictEqual(data.MOW.GK.save, 3);
  });

  test('wxRoll, wxSeason, mkWx e wxSpd funcionam corretamente', async () => {
    const { data } = await loadModules();
    assert.strictEqual(data.wxRoll('IT', () => 0.05), 'rain');
    assert.strictEqual(data.wxRoll('IT', () => 0.99), 'clear');

    const season = data.wxSeason(12, 'BR', () => 0.95);
    assert.strictEqual(season.length, 12);
    for (const k of data.WXK) {
      assert.ok(season.includes(k), `wxSeason deve garantir ocorrência de ${k}`);
    }

    assert.strictEqual(data.mkWx('clear'), null);
    const wind = data.mkWx('wind', () => 0.25, (a, b) => (a + b) / 2);
    assert.strictEqual(wind.k, 'wind');
    assert.ok(Number.isFinite(wind.ax) && Number.isFinite(wind.ay));

    assert.strictEqual(data.wxSpd({ k: 'snow' }), 0.9);
    assert.strictEqual(data.wxSpd({ k: 'rain' }), 0.97);
    assert.strictEqual(data.wxSpd(null), 1);
  });
});

describe('Fase 5 — persist/ (storage, migrations, backup)', () => {
  test('save e load realizam roundtrip e migram save v1 + eco pré-x25', async () => {
    const { persist } = await loadModules();
    const storage = createMockStorage();

    const oldSaveV1 = {
      v: 1,
      name: 'Lucas',
      nat: 'BR',
      tier: 2,
      club: 0,
      year: 2026,
      age: 18,
      pos: 'ST',
      coins: 100,
      wage: 10,
      gbon: 5,
      sponsor: { n: 'Volta Energy', pm: 20, pg: 4, pcs: 2 },
      offers: [['BR', 1, 15, 2]],
      trophies: [{ k: 'lg0', y: 2025 }],
      hist: [{ t: 2, y: 2025 }],
      ss: {},
      lg: { t: 2, nat: 'BR' },
    };
    storage.setItem('ps_save', JSON.stringify(oldSaveV1));

    const ctx = {
      storage,
      S: null,
      SLGO: false,
      fanCap: () => {},
      faRole: () => {},
      setObj: () => {
        ctx.S.obj = { ok: true };
      },
      clubName: () => 'Flamengo',
      fa: () => {},
    };

    const loaded = persist.load(ctx);
    assert.ok(loaded);
    assert.strictEqual(loaded.v, 2);
    assert.strictEqual(loaded.tier, 1);
    assert.strictEqual(loaded.lgNat, 'BR');
    assert.strictEqual(loaded.trophies[0].k, 'elite');
    assert.strictEqual(loaded.hist[0].t, 1);
    assert.strictEqual(loaded.eco, 25);
    assert.strictEqual(loaded.coins, 2500);
    assert.strictEqual(loaded.wage, 250);
    assert.strictEqual(loaded.sponsor.n, 'Quiosque Tropical');
    assert.strictEqual(loaded.sponsor.pm, 500);
    assert.strictEqual(loaded.offers, null);

    loaded.coins += 500;
    persist.save(ctx);
    const savedRaw = JSON.parse(storage.getItem('ps_save'));
    assert.strictEqual(savedRaw.coins, 3000);
  });

  test('mgrMigrate e fnMigrate ajustam saves antigos de manager e funil obsoleto', async () => {
    const { persist } = await loadModules();
    let autoCalled = false;
    const S = {
      mode: 'manager',
      year: 2027,
      fn: 'role',
      fnCl: 1,
      mgr: {
        form: 'INVALID',
        squad: [{ id: 'p2', age: 20, pos: 'DF' }],
        youth: [{ id: 'y1', age: 17, pos: 'FW' }],
      },
    };
    const ctx = {
      S,
      isMgr: () => S.mode === 'manager',
      autoXI: () => {
        autoCalled = true;
      },
      genSkills: () => ({ pac: 70, sho: 65, pas: 68, dri: 66, def: 72 }),
      genSta: () => 80,
      save: () => {},
      fa: () => {},
    };

    persist.mgrMigrate(ctx);
    assert.strictEqual(S.mgr.form, '4-3-3');
    assert.strictEqual(S.mgr.squad[0].mor, 65);
    assert.strictEqual(S.mgr.squad[0].sta, 80);
    assert.strictEqual(S.mgr.youth[0].sk.def, 72);
    assert.strictEqual(autoCalled, true);

    persist.fnMigrate(ctx);
    assert.strictEqual(S.fn, undefined);
    assert.strictEqual(S.fnCl, undefined);
  });

  test('bkfText e bkfParse realizam roundtrip assinado e rejeitam adulteração', async () => {
    const { persist } = await loadModules();
    const storage = createMockStorage({
      ps_save: JSON.stringify({ v: 2, name: 'Ana', nat: 'BR', year: 2026 }),
      ps_slots: JSON.stringify({ cur: 0, sum: { 0: { n: 'Ana', nat: 'BR', y: 2026 } } }),
      unrelated_key: 'ignored',
    });
    const txt = persist.bkfText({ storage, S: null, SLGO: false, APPV: '1.0.0' });
    assert.ok(txt.startsWith(persist.BKFH + '\n'));

    const parsed = persist.bkfParse(txt);
    assert.ok(parsed);
    assert.strictEqual(parsed.n, 1);
    assert.ok(parsed.keys.ps_save);
    assert.strictEqual(parsed.keys.unrelated_key, undefined);

    // Adulteração de payload ou checksum deve falhar
    const tampered = txt.replace(/\n([0-9a-z]+)\n$/, '\nzzzzzz\n');
    assert.strictEqual(persist.bkfParse(tampered), null);
  });
});

describe('Fase 5 — audio/ (vib, sfx, crowd)', () => {
  test('VIBM e vib funcionam sem navegador sem lançar exceções', async () => {
    const { audio } = await loadModules();
    assert.deepStrictEqual(audio.VIBM.net, [40, 60, 90]);
    assert.strictEqual(audio.VIBM.post, 35);
    assert.doesNotThrow(() => audio.vib(audio.VIBM.tackle));
  });

  test('sfx atualiza REFW em apitos, dispara vibração em net e respeita cooldown de 0.06s', async () => {
    const { audio } = await loadModules();
    const prevNavigator = globalThis.navigator;
    const prevAU = { ctx: audio.AU.ctx, sfx: audio.AU.sfx, on: audio.AU.on, noise: audio.AU.noise, revIn: audio.AU.revIn };
    const vibCalls = [];
    let oscCount = 0;

    try {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { vibrate: (p) => vibCalls.push(p) },
      });

      const mkParam = () => ({
        value: 0,
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
        linearRampToValueAtTime: () => {},
        setTargetAtTime: () => {},
      });
      const mockCtx = {
        currentTime: 10,
        createOscillator: () => {
          oscCount++;
          return {
            type: 'sine',
            frequency: mkParam(),
            connect: () => {},
            start: () => {},
            stop: () => {},
          };
        },
        createGain: () => ({ gain: mkParam(), connect: () => {} }),
        createBufferSource: () => ({ buffer: null, connect: () => {}, start: () => {}, stop: () => {} }),
        createBiquadFilter: () => ({ type: 'lowpass', frequency: mkParam(), Q: mkParam(), connect: () => {} }),
      };

      audio.AU.ctx = mockCtx;
      audio.AU.sfx = { connect: () => {} };
      audio.AU.noise = {};
      audio.AU.on = true;
      audio.resetSfxState();

      const ctx = { GS: 'match', M: { ph: 'mo' }, TT: 42.5, REFW: 0 };
      audio.sfx('whistle1', ctx);
      assert.strictEqual(ctx.REFW, 42.5);

      audio.sfx('net', ctx);
      assert.deepStrictEqual(vibCalls[0], [40, 60, 90]);

      const before = oscCount;
      audio.sfx('click', ctx);
      assert.strictEqual(oscCount, before + 1);
      // Dentro do cooldown (< 0.06s) não cria novo oscilador
      mockCtx.currentTime = 10.02;
      audio.sfx('click', ctx);
      assert.strictEqual(oscCount, before + 1);
      // Após cooldown (>= 0.06s) volta a tocar
      mockCtx.currentTime = 10.1;
      audio.sfx('click', ctx);
      assert.strictEqual(oscCount, before + 2);

      audio.crowdRoar({ GS: 'hub' });
      audio.setSound(false, { $: () => null });
      assert.strictEqual(audio.AU.on, false);
    } finally {
      audio.resetSfxState();
      audio.AU.ctx = prevAU.ctx;
      audio.AU.sfx = prevAU.sfx;
      audio.AU.on = prevAU.on;
      audio.AU.noise = prevAU.noise;
      audio.AU.revIn = prevAU.revIn;
      if (prevNavigator === undefined) {
        delete globalThis.navigator;
      } else {
        Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNavigator });
      }
    }
  });
});

describe('Fase 5 — ai/ (sampling, ambBrain, ambSupport, ambMark, ambIcpt)', () => {
  test('moFat, staMax, moAdj e pickMo respeitam pesos e contexto da partida', async () => {
    const { ai, data } = await loadModules();
    assert.strictEqual(ai.moFat({ M: { min: 30, comp: 'lg' } }), 0);
    assert.ok(Math.abs(ai.moFat({ M: { min: 90, comp: 'lg' } }) - 1) < 1e-6);
    assert.strictEqual(ai.staMax(1), 0.75);

    const w = data.MOW.ST;
    const adj = ai.moAdj(w, {
      S: { pos: 'ST' },
      M: { min: 80, sc: [0, 2], comp: 'lg' },
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    });
    assert.ok(adj.cross > w.cross, 'perdendo tarde aumenta chance de cruzamento');
    assert.ok(adj.break < w.break, 'perdendo tarde reduz contra-ataque');

    const picked = ai.pickMo({
      S: { pos: 'ST' },
      M: { min: 20, sc: [0, 0], comp: 'lg' },
      rand: () => 0,
    });
    assert.strictEqual(picked, 'bike');
  });

  test('ambIcpt, ambSupport, ambMark e ambBrain retornam decisões válidas no campo', async () => {
    const { ai } = await loadModules();
    const toU = (t, x) => (t ? 105 - x : x);
    const fromU = (t, u) => (t ? 105 - u : u);
    const p = { team: 0, x: 88, y: 34, hold: 1, drb: 0, brT: 0, supT: 0, line: 'f', role: 'f' };
    const mate = { team: 0, x: 82, y: 28, role: 'm', line: 'm' };
    const opp = { team: 1, x: 92, y: 36, role: 'd', line: 'd' };
    const gk = { team: 1, x: 103, y: 34, role: 'gk', line: 'gk' };
    const AMB = {
      t: 5,
      fkT: 0,
      fkP: null,
      pl: [p, mate, opp, gk],
      ball: { x: 88, y: 34, z: 0, vx: 6, vy: 0, vz: 0, owner: p },
    };

    const ctx = {
      AMB,
      M: { ph: 'mo' },
      GS: 'match',
      G: 9.8,
      toU,
      fromU,
      hyp: Math.hypot,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      rand: () => 0.4,
      rr: (a, b) => (a + b) / 2,
      rn: () => 0,
      ambOv: () => 78,
      ambPass: () => {},
      ambShot: () => {},
      sfxQ: () => {},
      mgrMatch: () => false,
    };

    const ic = ai.ambIcpt(mate, 7, ctx);
    assert.ok(ic.x >= 0.5 && ic.x <= 104.5);

    const sup = ai.ambSupport(mate, 82, 22, 0.05, ctx);
    assert.ok(sup && Number.isFinite(sup.x) && Number.isFinite(sup.y));

    const mk = ai.ambMark(opp, 88, 34, ctx);
    assert.ok(mk && Number.isFinite(mk.x) && Number.isFinite(mk.y));

    const br = ai.ambBrain(p, 0.05, ctx);
    assert.ok(br && Number.isFinite(br.x) && Number.isFinite(br.y) && br.s > 0);
  });
});

describe('Fase 5 — rules/ (offside, fouls, cards, corner, goal, pso)', () => {
  test('faOffLine e faOffCheck distinguem posição legal e impedimento', async () => {
    const { rules } = await loadModules();
    const toU = (t, x) => (t ? 105 - x : x);
    const own = { team: 0, x: 75, y: 34, role: 'm' };
    const mateOff = { team: 0, x: 96, y: 20, role: 'f' };
    const mateOn = { team: 0, x: 86, y: 20, role: 'f' };
    const def1 = { team: 1, x: 90, y: 34, role: 'd' };
    const gk1 = { team: 1, x: 103, y: 34, role: 'gk' };
    let givenTo = null;

    const ctx = {
      GS: 'match',
      AMB: {
        t: 10,
        pl: [own, mateOff, def1, gk1],
        ball: { x: 75, y: 34 },
        scr: { free: true, t: 0, noOff: 0, shot: 0, recT: 0, off: 0 },
      },
      toU,
      hyp: Math.hypot,
      ambGive: (d) => {
        givenTo = d;
      },
      sfx: () => {},
      banner: () => {},
      T: (k) => k,
    };

    assert.strictEqual(rules.faOffLine(0, ctx), 90);
    assert.strictEqual(rules.faOffCheck(own, mateOn, ctx), false);
    assert.strictEqual(rules.faOffCheck(own, mateOff, ctx), true);
    assert.strictEqual(ctx.AMB.scr.off, 1);
    assert.strictEqual(givenTo, def1);
  });

  test('ambFoul, ambCard (2º amarelo expulsa), faCorner e evGoal funcionam corretamente', async () => {
    const { rules } = await loadModules();
    const toU = (t, x) => (t ? 105 - x : x);
    const fromU = (t, u) => (t ? 105 - u : u);

    const offender = { team: 1, x: 70, y: 32, role: 'd', name: 'Zagueiro', rec: { yc: 1, red: false, team: 1, slot: 14, log: [] } };
    const victim = { team: 0, x: 71, y: 33, role: 'm' };
    const mate = { team: 0, x: 80, y: 20, role: 'f', line: 'f' };
    const taker = { team: 0, x: 95, y: 10, role: 'm', line: 'm' };
    const gk = { team: 1, x: 103, y: 34, role: 'gk', line: 'gk' };

    const AMB = {
      t: 12,
      fkLock: 0,
      scr: null,
      pl: [offender, victim, mate, taker, gk],
      ball: { x: 71, y: 33 },
    };
    const M = { fullTeam: true, min: 33, reg: [], sc: [0, 0], st: { a: 0 }, usName: 'Nós', oppName: 'Eles', k0: {}, k1: {} };

    const ctx = {
      AMB,
      M,
      GS: 'match',
      toU,
      fromU,
      hyp: Math.hypot,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      rand: () => 0.1, // >= 0.015 e < 0.22 => cartão amarelo (2º vira vermelho)
      rr: (a, b) => (a + b) / 2,
      ambGive: () => {},
      banner: () => {},
      sfx: () => {},
      toast: () => {},
      crowdRoar: () => {},
      tifoGoal: () => {},
      setupAmb: () => {},
      tlAdd: () => {},
      updSB: () => {},
      playsMoments: () => false,
      T: (k) => k,
    };

    const fouled = rules.ambFoul(offender, victim, ctx);
    assert.strictEqual(fouled, true);
    assert.strictEqual(offender.rec.red, true);
    assert.ok(!AMB.pl.includes(offender), 'jogador expulso deve sair de AMB.pl');

    AMB.scr = { t: 0, t0: 0 };
    rules.faCorner(0, 5, ctx);
    assert.ok(AMB.scr.ck && AMB.scr.ck.p === taker);

    rules.evGoal(0, ctx);
    assert.strictEqual(M.sc[0], 1);
  });

  test('psoDecided e psoSimRest decidem 5 cobranças e morte súbita', async () => {
    const { rules } = await loadModules();
    // 3x0 após 3 cobranças => decidido matematicamente
    assert.strictEqual(
      rules.psoDecided([
        [true, true, true],
        [false, false, false],
      ]),
      'W'
    );
    // Empate após 5 => ainda não decidido
    assert.strictEqual(
      rules.psoDecided([
        [true, true, true, false, true],
        [true, true, true, true, false],
      ]),
      null
    );
    // Morte súbita 6ª cobrança decidida
    assert.strictEqual(
      rules.psoDecided([
        [true, true, true, false, true, false],
        [true, true, true, true, false, true],
      ]),
      'L'
    );

    const P = { K: [[], []], first: 0, q: [], res: null };
    rules.psoSimRest(P, {
      M: { us: 75, oppStr: 65 },
      rand: () => 0.5,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    });
    assert.ok(P.res === 'W' || P.res === 'L');
    assert.ok(P.q.length >= 3);
  });
});

describe('Fase 5 — dist/index.html sintaxe e exposição dos módulos', () => {
  test('dist/index.html compila todos os <script> e expõe __SL_DATA/AUDIO/PERSIST/AI/RULES em vm', () => {
    const distPath = path.join(__dirname, '..', 'dist', 'index.html');
    const html = fs.readFileSync(distPath, 'utf8');
    assert.ok(html.length > 1000000, 'dist/index.html deve conter o jogo completo');
    assert.ok(!html.includes('<<<<<<<') && !html.includes('>>>>>>>'), 'sem marcadores de conflito');

    for (const marker of [
      '__SL_DATA',
      '__SL_AUDIO',
      '__SL_PERSIST',
      '__SL_AI',
      '__SL_RULES',
      'BKFK',
      'LGS',
      'FORMS',
      'POSW',
      'faOffCheck',
      'faOffLine',
      'ambBrain',
      'ambSupport',
      'ambMark',
      'crowdRoar',
    ]) {
      assert.ok(html.includes(marker), `dist/index.html deve referenciar ${marker}`);
    }

    const scripts = [];
    const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      if (m[1].trim()) scripts.push(m[1]);
    }
    assert.ok(scripts.length >= 2, 'dist/index.html deve possuir scripts inline');

    for (let i = 0; i < scripts.length; i++) {
      assert.doesNotThrow(
        () => new vm.Script(scripts[i], { filename: `dist-script-${i}.js` }),
        `Script #${i} de dist/index.html deve ser JS sintaticamente válido`
      );
    }

    // Executa o script do bundle ESM->IIFE gerado pelo esbuild em sandbox isolada
    const bundleScript = scripts.find((s) => s.includes('__SL_DATA'));
    assert.ok(bundleScript, 'dist/index.html deve conter o script do bundle com __SL_DATA');
    const sandbox = {
      globalThis: null,
      window: {},
      document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) },
      localStorage: createMockStorage(),
      navigator: {},
      setTimeout,
      clearTimeout,
      setInterval: () => 0,
      console,
    };
    sandbox.globalThis = sandbox;
    sandbox.window = sandbox;
    vm.runInNewContext(bundleScript, sandbox, { filename: 'dist-bundle.js' });

    assert.ok(sandbox.__SL_DATA && sandbox.__SL_DATA.LGS && sandbox.__SL_DATA.LGF);
    assert.ok(sandbox.__SL_AUDIO && typeof sandbox.__SL_AUDIO.sfx === 'function');
    assert.ok(sandbox.__SL_PERSIST && typeof sandbox.__SL_PERSIST.load === 'function');
    assert.ok(sandbox.__SL_AI && typeof sandbox.__SL_AI.ambBrain === 'function');
    assert.ok(sandbox.__SL_RULES && typeof sandbox.__SL_RULES.faOffCheck === 'function');
    assert.strictEqual(Object.prototype.toString.call(sandbox.BKFK), '[object RegExp]');
    assert.strictEqual(sandbox.BKFK.test('ps_save'), true);
    assert.strictEqual(typeof sandbox.ambBrain, 'function');
    assert.strictEqual(typeof sandbox.faOffCheck, 'function');
  });
});
