// tests/phase6.test.js — Testes dos módulos modes/ (amb, mo, fullteam) e integridade do dist/index.html (Fase 6)

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function loadModes() {
  const modes = await import('../src/modes/index.js');
  const amb = await import('../src/modes/amb.js');
  const mo = await import('../src/modes/mo.js');
  const fullteam = await import('../src/modes/fullteam.js');
  return { modes, amb, mo, fullteam };
}

function createMockCtx(overrides = {}) {
  const elements = new Map();
  const makeEl = () => ({
    classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
    style: { setProperty() {} },
    textContent: '',
    innerHTML: '',
    firstChild: { textContent: '' },
    addEventListener() {},
  });
  const ctx = {
    S: {
      pos: 'ST',
      st: { pac: 75, sho: 78, pas: 72, dri: 76, def: 45 },
      morale: 65,
      fans: 1000,
      tier: 0,
      club: 0,
      lgNat: 'BR',
      diff: 1,
      style: {},
    },
    M: {
      comp: 'league',
      usName: 'Flamengo',
      oppName: 'Palmeiras',
      k0: { sh: '#c00', sc: '#000', so: '#c00' },
      k1: { sh: '#080', sc: '#fff', so: '#080' },
      us: 72,
      oppStr: 70,
      home: true,
      sc: [0, 0],
      min: 10,
      ph: 'sim',
      fast: 1,
      ev: [],
      ei: 0,
      st: { g: 0, a: 0, sh: 0, sot: 0, lost: 0, beat: 0, rec: 0, mo: 0, sv: 0, gc: 0 },
      gi: [],
      mod: { a: 1, d: 1 },
    },
    MO: null,
    AMB: null,
    DECK: null,
    GS: 'match',
    WX: null,
    SHK: 0,
    EXC: 0,
    FLASH: 0,
    IMP: null,
    W: 800,
    H: 450,
    CVL: 0,
    G: 9.8,
    TT: 0,
    cam: { x: 52.5, y: 34, S: 12 },
    SKIN: ['#f2cba8', '#dba77e'],
    HAIR: ['#15171c', '#5a3a22'],
    FORMS: { '4-3-3': { DF: 4, MF: 3, FW: 3 }, '4-4-2': { DF: 4, MF: 4, FW: 2 } },
    TX: {},
    FTK: {},
    FTMAP: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft' },
    GP: {},
    FTMIN: 10,
    FTWANT: false,
    $: (id) => {
      if (!elements.has(id)) elements.set(id, makeEl());
      return elements.get(id);
    },
    T: (k) => k,
    esc: (s) => String(s),
    sfx: () => {},
    sfxQ: () => {},
    vib: () => {},
    save: () => {},
    saveMeta: () => {},
    fa: () => {},
    toast: () => {},
    banner: () => {},
    updSB: () => {},
    updAct: () => {},
    isMgr: () => false,
    playsMoments: () => true,
    crowdTo: () => {},
    crowdRoar: () => {},
    tifoGoal: () => {},
    stat: (k) => (ctx.S.st && ctx.S.st[k]) || 65,
    statRaw: (k) => (ctx.S.st && ctx.S.st[k]) || 65,
    morF: () => 1,
    musShot: () => ({ spd: 1, err: 1 }),
    wxSpd: () => 1,
    durSpd: () => 1,
    myNum: () => '9',
    myLook: () => ({ skin: '#dba77e', hair: '#15171c' }),
    refKit: () => ({ sh: '#ff0', sc: '#000', so: '#ff0' }),
    newBall: (x, y) => ({
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      ca: 0,
      px: x,
      owner: null,
      kicker: null,
      kt: 9,
      shot: false,
      intended: null,
      chk: new Set(),
      rot: 0,
    }),
    rand: Math.random,
    ri: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    rr: (a, b) => a + Math.random() * (b - a),
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    hyp: Math.hypot,
    ...overrides,
  };
  return ctx;
}

describe('Fase 6 — modes/ (amb, mo, fullteam)', () => {
  test('barrel src/modes/index.js exporta os 3 modos sem colisões', async () => {
    const { modes, amb, mo, fullteam } = await loadModes();
    for (const fn of [
      'setupAmb',
      'updAmb',
      'simTick',
      'ambForm',
      'startMoment',
      'moTick',
      'updMoment',
      'stepBall',
      'moveTo',
      'landView',
      'drawAim',
      'finishMoment',
      'ftSetup',
      'startFullTeamMatch',
      'updateFullTeam',
      'setActivePlayer',
      'ftSwitch',
      'ftPass',
      'ftShoot',
      'ftTackle',
    ]) {
      assert.strictEqual(typeof modes[fn], 'function', `modes.${fn} deve ser função`);
    }
    assert.strictEqual(modes.setupAmb, amb.setupAmb);
    assert.strictEqual(modes.startMoment, mo.startMoment);
    assert.strictEqual(modes.updateFullTeam, fullteam.updateFullTeam);
  });

  test('amb: setupAmb, ambForm, ambGive e updAmb executam simulação de 22 jogadores', async () => {
    const { amb } = await loadModes();
    const ctx = createMockCtx();
    ctx.mk = (role, team, x, y, kit, o) => ({ role, team, x, y, vx: 0, vy: 0, ph: 0, stun: 0, kick: 0, hold: 0, sx: x, sy: y, jump: 0, kit, ...(o || {}) });
    ctx.moveTo = (p, tx, ty, spd, dt) => {
      p.x += (tx - p.x) * Math.min(1, dt * 2);
      p.y += (ty - p.y) * Math.min(1, dt * 2);
    };
    ctx.ambOv = (p) => amb.ambOv(p, ctx);
    ctx.ambFat = (p) => amb.ambFat(p, ctx);
    ctx.ambGive = (p, x, y) => amb.ambGive(p, x, y, ctx);
    ctx.ambPass = (o, m, l) => amb.ambPass(o, m, l, ctx);
    ctx.ambApplyReds = () => {};
    ctx.faOffLine = () => 52.5;
    ctx.faOffCheck = () => false;

    const form = amb.ambForm('4-3-3');
    assert.strictEqual(form.length, 11);

    amb.setupAmb(ctx.M.k0, ctx.M.k1, 0, ctx);
    assert.ok(ctx.AMB && Array.isArray(ctx.AMB.pl) && ctx.AMB.pl.length === 22);
    assert.ok(ctx.AMB.ball && ctx.AMB.ball.owner);

    const t0 = ctx.AMB.t;
    amb.updAmb(1 / 60, ctx);
    assert.ok(ctx.AMB.t > t0);
  });

  test('mo: moveTo, landView, setupMoment e stepBall executam física e setup de momento', async () => {
    const { mo } = await loadModes();
    const ctx = createMockCtx();
    ctx.setHint = () => mo.setHint(ctx);
    ctx.planGK = () => mo.planGK(ctx);
    ctx.endMo = (r, d) => mo.endMo(r, d, ctx);
    ctx.goalScored = () => mo.goalScored(ctx);
    ctx.defSpd = () => mo.defSpd(ctx);
    ctx.mateSpd = () => mo.mateSpd(ctx);

    const p = { x: 10, y: 20, vx: 0, vy: 0, ph: 0 };
    mo.moveTo(p, 20, 20, 6, 1 / 60);
    assert.ok(p.x > 10 && p.vx > 0);

    const lv = mo.landView({ land: { x: 80, y: 34 }, ln0: { x: 76, y: 30 }, kt: 0.3, wT: 1 });
    assert.ok(lv.x > 76 && lv.x < 80);

    const mState = mo.setupMoment('edge', { k0: ctx.M.k0, k1: ctx.M.k1, kg: { sh: '#b6f03a', sc: '#15171c', so: '#b6f03a' }, str: 68 }, ctx);
    assert.ok(mState && mState.me && mState.gk && mState.ball);
    ctx.MO = mState;

    mState.ball.owner = null;
    mState.ball.vx = 10;
    mState.ball.vz = 3;
    const bx0 = mState.ball.x;
    mo.stepBall(1 / 60, ctx);
    assert.ok(mState.ball.x > bx0);
  });

  test('fullteam: setActivePlayer, ftSwitch e updateFullTeam controlam jogador ativo em 11v11', async () => {
    const { amb, fullteam } = await loadModes();
    const ctx = createMockCtx();
    ctx.mk = (role, team, x, y, kit, o) => ({ role, team, x, y, vx: 0, vy: 0, ph: 0, stun: 0, kick: 0, hold: 0, sx: x, sy: y, jump: 0, kit, ...(o || {}) });
    ctx.moveTo = (p, tx, ty, spd, dt) => {
      p.x += (tx - p.x) * Math.min(1, dt * 2);
      p.y += (ty - p.y) * Math.min(1, dt * 2);
    };
    ctx.ambApplyReds = () => {};
    ctx.ambOv = (p) => amb.ambOv(p, ctx);
    ctx.ambFat = (p) => amb.ambFat(p, ctx);
    ctx.ambGive = (p, x, y) => amb.ambGive(p, x, y, ctx);
    ctx.ambPass = (o, m, l) => amb.ambPass(o, m, l, ctx);
    ctx.faOffLine = () => 52.5;
    ctx.faOffCheck = () => false;
    ctx.ambBrain = () => ({ x: 60, y: 34, s: 6 });
    ctx.ambSupport = () => null;
    ctx.ambMark = () => null;
    ctx.ambIcpt = () => ({ x: 52.5, y: 34 });
    ctx.setActivePlayer = (pl) => fullteam.setActivePlayer(pl, ctx);
    ctx.ftPass = (lob) => fullteam.ftPass(lob, ctx);
    ctx.ftShoot = (pw, aim, fin) => fullteam.ftShoot(pw, aim, fin, ctx);
    ctx.ftCharge = () => fullteam.ftCharge(ctx);
    ctx.ftRelease = () => fullteam.ftRelease(ctx);

    amb.setupAmb(ctx.M.k0, ctx.M.k1, 0, ctx);
    ctx.M.fullTeam = true;
    ctx.M.ph = 'play';
    ctx.M.switchCooldown = 0;

    const teammates = ctx.AMB.pl.filter((q) => q.team === 0 && q.role !== 'gk');
    fullteam.setActivePlayer(teammates[0], ctx);
    assert.strictEqual(ctx.M.ftMe, teammates[0]);
    assert.strictEqual(teammates[0].me, true);

    ctx.M.switchCooldown = 0;
    fullteam.ftSwitch(false, ctx);
    assert.ok(ctx.M.ftMe !== teammates[0]);

    const { FTK } = await import('../src/input/index.js');
    FTK.ArrowRight = 1;
    const xBefore = ctx.M.ftMe.x;
    try {
      fullteam.updateFullTeam(1 / 60, ctx);
    } finally {
      delete FTK.ArrowRight;
    }
    assert.ok(ctx.M.ftMe.x > xBefore);
  });
});

describe('Fase 6 — dist/index.html bundle único e integridade dos 3 modos', () => {
  test('dist/index.html expõe __SL_MODES, globais públicos e valida sintaticamente em vm', () => {
    const distPath = path.join(__dirname, '..', 'dist', 'index.html');
    const html = fs.readFileSync(distPath, 'utf8');
    assert.ok(html.length > 1000000);
    assert.ok(!html.includes('<<<<<<<') && !html.includes('>>>>>>>'));

    for (const marker of [
      '__SL_MODES',
      'moveTo',
      'landView',
      'drawAim',
      'startMoment',
      'moTick',
      'updAmb',
      'simTick',
      'updateFullTeam',
      'startFullTeamMatch',
    ]) {
      assert.ok(html.includes(marker), `dist/index.html deve referenciar ${marker}`);
    }

    const scripts = [];
    const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      if (m[1].trim()) scripts.push(m[1]);
    }
    assert.ok(scripts.length >= 2);
    for (let i = 0; i < scripts.length; i++) {
      assert.doesNotThrow(
        () => new vm.Script(scripts[i], { filename: `dist-script-p6-${i}.js` }),
        `Script #${i} de dist/index.html deve ser JS sintaticamente válido`
      );
    }

    const bundleScript = scripts.find((s) => s.includes('__SL_MODES'));
    assert.ok(bundleScript);
    const sandbox = {
      globalThis: null,
      window: {},
      document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      navigator: {},
      setTimeout,
      clearTimeout,
      setInterval: () => 0,
      console,
    };
    sandbox.globalThis = sandbox;
    sandbox.window = sandbox;
    vm.runInNewContext(bundleScript, sandbox, { filename: 'dist-bundle-p6.js' });

    assert.ok(sandbox.__SL_MODES);
    for (const fn of ['moveTo', 'landView', 'drawAim', 'startMoment', 'moTick', 'updAmb', 'simTick', 'updateFullTeam', 'startFullTeamMatch']) {
      assert.strictEqual(typeof sandbox[fn], 'function', `globalThis.${fn} deve estar exposto`);
    }
  });
});
