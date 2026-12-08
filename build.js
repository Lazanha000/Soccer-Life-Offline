const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// 1. Read the resolved www/index.html
const originalHtml = fs.readFileSync('www/index.html', 'utf8');

// 2. Inline external scripts referenced by the HTML
function inlineExternalScripts(html) {
  const scriptRegex = /<script\s+src="([^"]+)"\s*><\/script>/g;
  return html.replace(scriptRegex, (match, src) => {
    const srcPath = path.join('www', src);
    if (fs.existsSync(srcPath)) {
      const content = fs.readFileSync(srcPath, 'utf8');
      return `<script>\n${content}\n</script>`;
    }
    console.warn(`Aviso: arquivo externo não encontrado: ${src}`);
    return match;
  });
}

let inlinedHtml = inlineExternalScripts(originalHtml);

function replaceExact(label, from, to) {
  if (!inlinedHtml.includes(from)) {
    throw new Error(`Falha ao aplicar transformação [${label}]: trecho esperado não encontrado em www/index.html`);
  }
  inlinedHtml = inlinedHtml.replace(from, to);
  console.log(`OK: ${label}`);
}

function replaceBlock(label, startMarker, endMarker, replacement, includeEnd = false) {
  const s = inlinedHtml.indexOf(startMarker);
  if (s === -1) {
    throw new Error(`Falha ao localizar início de [${label}]: ${startMarker}`);
  }
  const e = inlinedHtml.indexOf(endMarker, s);
  if (e === -1) {
    throw new Error(`Falha ao localizar fim de [${label}]: ${endMarker}`);
  }
  const endIdx = includeEnd ? e + endMarker.length : e;
  inlinedHtml = inlinedHtml.slice(0, s) + replacement + inlinedHtml.slice(endIdx);
  console.log(`OK: ${label}`);
}

// 3. Fase 1: utilitários matemáticos providos por src/core/
replaceExact(
  'Fase 1 (core math/rng)',
  'const rand=Math.random,ri=(a,b)=>a+Math.floor(rand()*(b-a+1)),rr=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;',
  '// Utilitários matemáticos providos por src/core/ via main.js (Fase 1)'
);

// 4. Fase 2: loop determinístico com engineStep
replaceExact(
  'Fase 2 (engineStep)',
  'try{frame(rdt);FERR=0}catch(e){frameErr(e)}',
  'try{engineStep(rdt,frame);FERR=0}catch(e){frameErr(e)}'
);

// 5. Fase 4: extrair input/keymap (11v11 keyboard & FTMAP/FTACT)
replaceBlock(
  'Fase 4 (input/keymap 11v11)',
  "var FTPICK=false,FTK={},FTJ=null,FTWANT=false,FTWIRED=false,FTMIN=10;",
  "function ftRelease(){if(!M||!M.ftCh)return;const pw=ftPower();M.ftCh=0;ftShoot(pw,null,!!(FTK.KeyC||GP.curve))}\naddEventListener('keydown',function(e){\n    if(!FTREB)return;\n    e.preventDefault();e.stopImmediatePropagation();\n    if(e.code!=='Escape'){FTMAP[FTREB]=e.code;try{localStorage.setItem('ft_keys',JSON.stringify(FTMAP))}catch(x){}}\n    FTREB=null;\n    try{closeDeckQuiet();openDeck(ftKeysDeck())}catch(x){}\n},true);",
  `var FTPICK=false,FTK=globalThis.__SL_INPUT.FTK,FTJ=null,FTWANT=false,FTWIRED=false,FTMIN=10;
var FTMAP=globalThis.__SL_INPUT.FTMAP,FTDEF=globalThis.__SL_INPUT.FTDEF,FTREB=null;
function ftCharge(){const p=M&&M.fullTeam&&M.ph==='play'&&M.ftMe;if(p&&AMB&&AMB.ball.owner===p&&!M.ftCh)M.ftCh=performance.now()}
function ftPower(){return clamp((performance.now()-M.ftCh)/900,0.25,1)}
function ftRelease(){if(!M||!M.ftCh)return;const pw=ftPower();M.ftCh=0;ftShoot(pw,null,!!(FTK.KeyC||GP.curve))}`,
  true
);

replaceBlock(
  'Fase 4 (input/keymap ftKeysDeck)',
  "var FTACT=[['shoot','Chutar']",
  "function ftMobDeck(){",
  `var FTACT=globalThis.__SL_INPUT.FTACT;
function ftKeyName(c){return globalThis.__SL_INPUT.ftKeyName(c)}
function ftKeysDeck(wait){return globalThis.__SL_INPUT.ftKeysDeck(wait,globalThis.__SL_CTX)}\n`,
  false
);

// 6. Fase 4: extrair input/gamepad (GPDEF, GPMAP, GPACT, gpTick, gpKeys, ftPadDeck)
replaceBlock(
  'Fase 4 (input/gamepad)',
  "var GPDEF={shoot:'b1'",
  "function ftCtlDeck(){",
  `var GPDEF=globalThis.__SL_INPUT.GPDEF,GPMAP=globalThis.__SL_INPUT.GPMAP,GP={},GPREB=null,GPBASE=null;
var GPACT=globalThis.__SL_INPUT.GPACT;
function gpPad(){return globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl?globalThis.__SL_CTX._gpCtrl.gpPad():globalThis.__SL_INPUT.gpPad(GP)}
function gpVal(p,c){return globalThis.__SL_INPUT.gpVal(p,c)}
function gpName(c){return globalThis.__SL_INPUT.gpName(c)}
function gpSave(){return globalThis.__SL_INPUT.gpSave(GPMAP)}
function gpRedraw(){if(globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl)globalThis.__SL_CTX._gpCtrl.gpRedraw()}
function ftPadDeck(wait){return globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl?globalThis.__SL_CTX._gpCtrl.ftPadDeck(wait):null}
function gpEv(t,code){return globalThis.__SL_INPUT.gpEv(t,code)}
function gpKeys(on,hit,x,y){if(globalThis.__SL_CTX&&globalThis.__SL_CTX._gpCtrl)globalThis.__SL_CTX._gpCtrl.gpKeys(on,hit,x,y)}\n`,
  false
);

// 7. Fase 4: extrair ui/minimap & input/touch (ftWire)
replaceBlock(
  'Fase 4 (ui/minimap & ftWire)',
  "function drawMinimap(){",
  "function ftSetup(){",
  `function drawMinimap(){return globalThis.__SL_UI.drawMinimap(globalThis.__SL_CTX)}
function ftWire(){return globalThis.__SL_INPUT.ftWire(globalThis.__SL_CTX)}\n`,
  false
);

// 8. Fase 4: extrair JOYF, ui/layoutEditor (joyLayout), input/touch (CTRL/btn*/joy*/slide*), ui/bar (drawBtnAim/drawJoyAim/drawJoy/drawSlide)
replaceBlock(
  'Fase 4 (JOYF & ui/layoutEditor)',
  "var JOYF={fix:0,sz:1};",
  "var RPLY=false;",
  `var JOYF=globalThis.__SL_INPUT.JOYF;
function saveJoyF(){return globalThis.__SL_INPUT.saveJoyF(globalThis.__SL_CTX)}
function joyR(){return globalThis.__SL_INPUT.joyR(H,JOYF)}
function joyBase(){return globalThis.__SL_INPUT.joyBase(CVL,W,H,JOYF)}
function joyGrab(p,id){return globalThis.__SL_INPUT.joyGrab(p,id,globalThis.__SL_CTX)}
function applyJoyF(){return globalThis.__SL_INPUT.applyJoyF(globalThis.__SL_CTX)}
let JLAY=null;
function joyLayout(){return globalThis.__SL_UI.joyLayout(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (input/touch ctrl & btnDown/Up)',
  "var CTRL='touch',BTNM=false,SLM=false;",
  "const HGS=5;",
  `const _ctrl0=globalThis.__SL_INPUT.loadCtrlMode(MOB);
var CTRL=_ctrl0.CTRL,BTNM=_ctrl0.BTNM,SLM=_ctrl0.SLM,JOY=null,JSH=null;
function setCtrl(k){return globalThis.__SL_INPUT.setCtrlMode(k,globalThis.__SL_CTX)}
function btnDown(kind){return globalThis.__SL_INPUT.btnDown(kind,globalThis.__SL_CTX)}
function btnAimY(){return globalThis.__SL_INPUT.btnAimY(globalThis.__SL_CTX)}
function btnUp(kind){return globalThis.__SL_INPUT.btnUp(kind,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/bar drawBtnAim & drawJoy)',
  "function drawBtnAim(){",
  "const SLX={",
  `function drawBtnAim(){return globalThis.__SL_UI.drawBtnAim(globalThis.__SL_CTX)}
function joyTick(){return globalThis.__SL_INPUT.joyTick(globalThis.__SL_CTX)}
function drawJoyAim(){return globalThis.__SL_UI.drawJoyAim(globalThis.__SL_CTX)}
function drawJoyAim0(){return globalThis.__SL_UI.drawJoyAim0(globalThis.__SL_CTX)}
function drawJoy(){return globalThis.__SL_UI.drawJoy(globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 4 (SLX & sx)',
  'const SLX={"name":{"pt":"Deslizar"},"helpT":{"pt":"Chute deslizando"},"helpD":{"pt":"Polegar esquerdo: mover o jogador.|Polegar direito: deslize na tela para chutar.|Direção = para onde você desliza.|Velocidade do deslize = força e altura.|Traço em curva = efeito na bola.|Deslize curto e rápido = passe."},"ok":{"pt":"Entendi"},"hint":{"pt":"Joystick: mover · deslize na tela: chutar (curto e rápido = passe) · depois toque na bola"},"cross":{"pt":"Corra até o círculo amarelo com o joystick e chegue antes do zagueiro, depois deslize para o gol"},"tr_shoot":{"pt":"Deslize na tela em direção ao alvo, depois toque na bola onde quer chutar"},"tr_pass":{"pt":"Deslize curto e rápido na direção do companheiro marcado"},"wait":{"pt":"Aguarde o início da jogada…"}};\nfunction sx(k){const o=SLX[k];return o[LANGS[LI]]||o.en}',
  'const SLX=globalThis.__SL_INPUT.SLX;\nfunction sx(k){return globalThis.__SL_INPUT.sx(k,globalThis.__SL_CTX)}'
);

replaceBlock(
  'Fase 4 (input/touch slide & joyPass/Shoot)',
  "const SLT={min:24,",
  "const spotGeom=()=>({x:96,y:H/2+20,r:60});",
  `const SLT=globalThis.__SL_INPUT.SLT;var SLD=null;
function slk(){return globalThis.__SL_INPUT.slk(H)}
function slWait(){return globalThis.__SL_INPUT.slWait(globalThis.__SL_CTX)}
function slideDown(p,id){return globalThis.__SL_INPUT.slideDown(p,id,globalThis.__SL_CTX)}
function slideMove(p){return globalThis.__SL_INPUT.slideMove(p,globalThis.__SL_CTX)}
function slideUp(p){return globalThis.__SL_INPUT.slideUp(p,globalThis.__SL_CTX)}
function drawSlide(){return globalThis.__SL_UI.drawSlide(globalThis.__SL_CTX)}
var MAIMT=null;function mAim(){if(!MAIMT||!MO||!MO.ball)return null;const b=MO.ball,dx=MAIMT.x-b.x,dy=MAIMT.y-b.y,l=hyp(dx,dy);return l<0.8?null:{x:dx/l,y:dy/l}}
function joyShotDir(){return globalThis.__SL_INPUT.joyShotDir(globalThis.__SL_CTX)}
function joyPass(lob){return globalThis.__SL_INPUT.joyPass(lob,globalThis.__SL_CTX)}
function joyShootDown(){return globalThis.__SL_INPUT.joyShootDown(globalThis.__SL_CTX)}
function joyShootUp(){return globalThis.__SL_INPUT.joyShootUp(globalThis.__SL_CTX)}\n`,
  false
);

// 9. Fase 4: extrair ui/panel (INS, teamEnergy, insMod, effMod, matchPitchHTML, subInDeck, benchDeck, subOutDeck, ambReform, ratingsHTML, speedCycle)
replaceBlock(
  'Fase 4 (ui/panel)',
  "function teamEnergy(){",
  "function ambNames(){",
  `const INS=globalThis.__SL_UI.INS;
function teamEnergy(){return globalThis.__SL_UI.teamEnergy(M)}
function insMod(){return globalThis.__SL_UI.insMod(M)}
function effMod(){return globalThis.__SL_UI.effMod(M)}
function matchPitchHTML(){return globalThis.__SL_UI.matchPitchHTML(globalThis.__SL_CTX)}
function subInDeck(i){return globalThis.__SL_UI.subInDeck(i,globalThis.__SL_CTX)}
function benchDeck(){return globalThis.__SL_UI.benchDeck(globalThis.__SL_CTX)}
function subOutDeck(pin){return globalThis.__SL_UI.subOutDeck(pin,globalThis.__SL_CTX)}
function ambReform(){return globalThis.__SL_UI.ambReform(globalThis.__SL_CTX)}
function ratingsHTML(){return globalThis.__SL_UI.ratingsHTML(globalThis.__SL_CTX)}
function speedCycle(){return globalThis.__SL_UI.speedCycle(globalThis.__SL_CTX)}\n`,
  false
);

// 10. Fase 4: extrair ui/hud (showMatchUI, sbSet, updSB, hud, toast, banner e botões HUD)
replaceExact(
  'Fase 4 (ui/hud showMatchUI)',
  "function showMatchUI(){$('bar').classList.add('hidden');$('hud').classList.add('hidden');$('sb').classList.remove('hidden');$('mbtn').classList.remove('hidden');$('ffB').classList.toggle('hidden',M.comp==='train'||mgrMatch());$('ffB').classList.remove('gold');$('ffB').textContent='⏩';const mm=mgrMatch();$('feed').classList.toggle('hidden',!mm);$('benchB').classList.toggle('hidden',!mm);$('benchB').textContent='📋 '+T('benchT');updSB()}",
  'function showMatchUI(){return globalThis.__SL_UI.showMatchUI(globalThis.__SL_CTX)}'
);

replaceBlock(
  'Fase 4 (ui/hud scoreboard & match buttons)',
  "$('pauseB').onclick=()=>{sfx('click');openPause()};",
  "// partita lunga",
  `function sbSet(h){return globalThis.__SL_UI.sbSet(h)}
function updSB(){return globalThis.__SL_UI.updSB(globalThis.__SL_CTX)}
$('phB').onclick=()=>{sfx('click');phHome()};
$('phone').addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b){if(e.target.id==='phone')phClose();return}const a=b.dataset.ph;sfx('click');if(a==='close')phClose();else if(a==='back'){PHV.who=null;PHV.typing=false;phRender()}else if(a==='o'){PHV.who=b.dataset.w;PHV.typing=false;const P=phS();if(P.un&&P.un[PHV.who]){delete P.un[PHV.who];save();phBadge()}phRender();phPlay(PHV.who)}else if(a==='pick')phPick(+b.dataset.i);else if(a==='inv'){PHV.inv=PHV.who;phRender()}else if(a==='invx'){PHV.inv=null;phRender()}else if(a==='invgo')invGo(PHV.who,b.dataset.k);else if(a==='act')phAct(b.dataset.a)});\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/bar updAct & touch action buttons)',
  "let ACTH='';",
  "const TJ=k=>",
  `let ACTH='';
function hwBtn(){return globalThis.__SL_UI.hwBtn(globalThis.__SL_CTX)}
function updAct(){return globalThis.__SL_UI.updAct(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 4 (ui/hud hud, toast, banner)',
  "function hud(){if(!S)return;",
  "let FT0=null;function titleFont(){",
  `function hud(){return globalThis.__SL_UI.hud(globalThis.__SL_CTX)}
function toast(x,ms){return globalThis.__SL_UI.toast(x,ms)}
function banner(a,b,dur){return globalThis.__SL_UI.banner(a,b,dur,globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 4 (ui/hud #st & #fsB handlers)',
  "$('st').addEventListener('click',e=>{if(e.target.closest('.bd')&&!DECK&&!CER){sfx('click');openDeck({title:T('bondT'),cards:[bondCard()]})}});\n$('fsB').onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}catch(e){}};",
  '// Handlers de #st e #fsB providos por src/ui/hud.js via __SL_BIND'
);

// 11. Fase 5: extrair data/, audio/, persist/, ai/, rules/
replaceBlock(
  'Fase 5 (data/leagues)',
  "const LN=['IT','ES','GB',",
  "function slmKey(nat,f){",
  "const {LN,LGS,CLUBS_OLD,TSTR,KITS,ECO_K,SEASON_REF,annW,WAGE,MINOVR,FANM,NT}=globalThis.__SL_DATA;\n",
  false
);

replaceBlock(
  'Fase 5 (persist/backup)',
  "const BKFK=/^ps_(save",
  "function ceNatDeck(){",
  `const BKFK=globalThis.__SL_PERSIST.BKFK,BKFH=globalThis.__SL_PERSIST.BKFH;
function bkfB64(s){return globalThis.__SL_PERSIST.bkfB64(s)}
function bkfUnB64(s){return globalThis.__SL_PERSIST.bkfUnB64(s)}
function bkfSum(s){return globalThis.__SL_PERSIST.bkfSum(s)}
function bkfKeys(){return globalThis.__SL_PERSIST.bkfKeys()}
const bkfCount=o=>globalThis.__SL_PERSIST.bkfCount(o);
function bkfHas(){return globalThis.__SL_PERSIST.bkfHas()}
function bkfText(){return globalThis.__SL_PERSIST.bkfText(globalThis.__SL_CTX)}
function bkfName(){return globalThis.__SL_PERSIST.bkfName()}
function bkfExport(){return globalThis.__SL_PERSIST.bkfExport(globalThis.__SL_CTX)}
function bkfParse(t){return globalThis.__SL_PERSIST.bkfParse(t)}
function bkfRows(k){return globalThis.__SL_PERSIST.bkfRows(k,globalThis.__SL_CTX)}
const bkfBack=()=>globalThis.__SL_PERSIST.bkfBack(globalThis.__SL_CTX);
function bkfHowDeck(b){return globalThis.__SL_PERSIST.bkfHowDeck(b,globalThis.__SL_CTX)}
function bkfPickDeck(){return globalThis.__SL_PERSIST.bkfPickDeck(globalThis.__SL_CTX)}
function bkfPickFile(){return globalThis.__SL_PERSIST.bkfPickFile(globalThis.__SL_CTX)}
function bkfConfirmDeck(P){return globalThis.__SL_PERSIST.bkfConfirmDeck(P,globalThis.__SL_CTX)}
function bkfApply(P){return globalThis.__SL_PERSIST.bkfApply(P,globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 5 (data POSW/POSN)',
  "const POSW={ST:{sho:.4,pac:.2,dri:.2,pas:.2},W:{pac:.35,dri:.35,sho:.15,pas:.15},CAM:{pas:.4,dri:.3,sho:.2,pac:.1},CM:{pas:.45,dri:.25,pac:.2,sho:.1},CB:{pac:.3,dri:.3,pas:.3,sho:.1},GK:{dri:.25,pac:.25,pos:.2,pas:.15,sho:.15}};\nconst POSN=['ST','W','CAM','CM','GK'],POSNUM={ST:'9',W:'7',CAM:'10',CM:'8',CB:'4',GK:'1'};",
  "const {POSW,POSN,POSNUM}=globalThis.__SL_DATA;"
);

replaceExact(
  'Fase 5 (data MOW)',
  "const MOW={ST:{bike:0.8,build:6,press:.9,edge:2,break:1.6,cross:3,corner:2.2,rebound:1.6,break2:1.2,run:1,pen:.5,fk:.5,wing:.4},W:{bike:0.4,build:6,press:1.1,wing:2.4,run:1.6,cross:1.6,corner:1.2,break:1.2,break2:1.4,edge:1,rebound:.8,fk:.5},CAM:{bike:0.4,build:6.5,press:1.1,run:2.2,edge:1.8,fk:1.3,corner:1.4,cross:1.2,rebound:1,break2:1.4,wing:.6,break:.8},CM:{bike:0.3,build:6.5,press:1.6,run:2.4,edge:1.4,fk:1.2,corner:1,cross:.8,break2:1.6,wing:.8,rebound:.6},GK:{save:3,onev:1.4,gkcross:1.3,penk:.35}};",
  "const MOW=globalThis.__SL_DATA.MOW;"
);

replaceExact(
  'Fase 5 (audio vib)',
  "const VIBM={post:35,tackle:28,header:22,net:[40,60,90],save:18,block:18};\nfunction vib(p){try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}",
  "const VIBM=globalThis.__SL_AUDIO.VIBM;\nfunction vib(p){return globalThis.__SL_AUDIO.vib(p)}"
);

replaceBlock(
  'Fase 5 (data LGF)',
  'const LGF={"IT":',
  'function fmtFull(nat){',
  'const LGF=globalThis.__SL_DATA.LGF;\n',
  false
);

replaceBlock(
  'Fase 5 (persist storage/migrate)',
  "let SL={cur:0,sum:{}};try{Object.assign(SL,JSON.parse(localStorage.getItem('ps_slots')||'{}'))}catch(e){}",
  "// ================= CAMERA",
  `const SL=globalThis.__SL_PERSIST.SL;
const slotKey=k=>globalThis.__SL_PERSIST.slotKey(k);
const slotMax=()=>globalThis.__SL_PERSIST.slotMax(globalThis.__SL_CTX);
const saveSL=()=>globalThis.__SL_PERSIST.saveSL();
function slotSum(){return globalThis.__SL_PERSIST.slotSum(globalThis.__SL_CTX)}
let SLGO=false,FT_STALE=null;
function bkNow(){return globalThis.__SL_PERSIST.bkNow(globalThis.__SL_CTX)}
function bkLater(){return globalThis.__SL_PERSIST.bkLater(globalThis.__SL_CTX)}
function bkRestore(){return globalThis.__SL_PERSIST.bkRestore(globalThis.__SL_CTX)}
function save(){return globalThis.__SL_PERSIST.save(globalThis.__SL_CTX)}
function ecoMig(){return globalThis.__SL_PERSIST.ecoMig(globalThis.__SL_CTX)}
function ecoDeck(){return globalThis.__SL_PERSIST.ecoDeck(globalThis.__SL_CTX)}
function load(){return globalThis.__SL_PERSIST.load(globalThis.__SL_CTX)}
function migrate(){return globalThis.__SL_PERSIST.migrate(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 5 (data weather)',
  "var WX=null;const WXP=",
  "function drawWx(){",
  `var WX=null;const {WXP,WXK,WXI}=globalThis.__SL_DATA;
function wxRoll(nat){return globalThis.__SL_DATA.wxRoll(nat,rand)}
function wxSeason(n,nat){return globalThis.__SL_DATA.wxSeason(n,nat,rand)}
function mkWx(k){return globalThis.__SL_DATA.mkWx(k,rand,rr)}
const wxSpd=()=>globalThis.__SL_DATA.wxSpd(WX);\n`,
  false
);

replaceExact(
  'Fase 5 (data FORM)',
  "const FORM=[['gk',0,34],['d',-16,9],['d',-17,25],['d',-17,43],['d',-16,59],['m',-3,17],['m',-5,34],['m',-3,51],['f',10,12],['f',12,34],['f',10,56]];",
  "const FORM=globalThis.__SL_DATA.FORM;"
);

replaceBlock(
  'Fase 5 (ai & rules core)',
  "function ambRestart(dt){",
  "function ambFat(p){",
  `let AMBR=null;
function ambRestart(dt){return globalThis.__SL_RULES.ambRestart(dt,globalThis.__SL_CTX)}
function ambThrow(A,r){return globalThis.__SL_RULES.ambThrow(A,r,globalThis.__SL_CTX)}
function ambIcpt(p,sp){return globalThis.__SL_AI.ambIcpt(p,sp,globalThis.__SL_CTX)}
function ambSupport(p,tx,ty,dt){return globalThis.__SL_AI.ambSupport(p,tx,ty,dt,globalThis.__SL_CTX)}
function ambMark(p,tx,ty){return globalThis.__SL_AI.ambMark(p,tx,ty,globalThis.__SL_CTX)}
function ambBotShot(p,dG,ov){return globalThis.__SL_AI.ambBotShot(p,dG,ov,globalThis.__SL_CTX)}
function ambBrain(p,dt){return globalThis.__SL_AI.ambBrain(p,dt,globalThis.__SL_CTX)}
function ambFoul(p,own){return globalThis.__SL_RULES.ambFoul(p,own,globalThis.__SL_CTX)}
function ambOffside(m){return globalThis.__SL_RULES.ambOffside(m,globalThis.__SL_CTX)}
function ambCard(p){return globalThis.__SL_RULES.ambCard(p,globalThis.__SL_CTX)}
function ambApplyReds(){return globalThis.__SL_RULES.ambApplyReds(globalThis.__SL_CTX)}
function ambCardsTxt(){return globalThis.__SL_RULES.ambCardsTxt(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 5 (rules ambTackleWin/Miss)',
  "function ambTackleWin(p,own){",
  "function ambSlide(p,dt){",
  `function ambTackleWin(p,own){return globalThis.__SL_RULES.ambTackleWin(p,own,globalThis.__SL_CTX)}
function ambTackleMiss(p,own){return globalThis.__SL_RULES.ambTackleMiss(p,own,globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 5 (audio sfxQ)',
  "function sfxQ(k){if(rand()<0.6)sfx(k)}",
  "function sfxQ(k){return globalThis.__SL_AUDIO.sfxQ(k,globalThis.__SL_CTX)}"
);

replaceExact(
  'Fase 5 (rules evGoal)',
  "function evGoal(t){let am=null;if(GS==='match')SHK=0.7;M.sc[t]++;setupAmb(M.k0,M.k1,1-t);if(t===0){tifoGoal();EXC=0.8;sfx('goal');crowdRoar();toast(T('scores',{t:M.usName}));if(playsMoments()&&S.pos!=='GK'&&!M.out&&!M.injDone&&!(M.bench&&!M.bench.in)&&!M.fullTeam&&rand()<0.14){M.st.a++;am='a';toast(T('youAssist'))}}else{sfx('ooh');toast(T('scores',{t:M.oppName}))}tlAdd(t,am);M.wait=1;updSB()}",
  "function evGoal(t){return globalThis.__SL_RULES.evGoal(t,globalThis.__SL_CTX)}"
);

replaceBlock(
  'Fase 5 (rules free actions & offside)',
  "function faAdv(t){",
  "function ambAttack(t,goal){",
  `const FAC=globalThis.__SL_RULES.FAC;
function faAdv(t){return globalThis.__SL_RULES.faAdv(t,globalThis.__SL_CTX)}
function faAim(gk,d,t){return globalThis.__SL_RULES.faAim(gk,d,t,globalThis.__SL_CTX)}
function faZ(d,t){return globalThis.__SL_RULES.faZ(d,t,globalThis.__SL_CTX)}
function faReach(t,tg,z){return globalThis.__SL_RULES.faReach(t,tg,z,globalThis.__SL_CTX)}
function faHdr(A,t){return globalThis.__SL_RULES.faHdr(A,t)}
function faHeader(h,t){return globalThis.__SL_RULES.faHeader(h,t,globalThis.__SL_CTX)}
function faDead(A){return globalThis.__SL_RULES.faDead(A)}
function faLive(A){return globalThis.__SL_RULES.faLive(A,globalThis.__SL_CTX)}
function faBlock(p,t){return globalThis.__SL_RULES.faBlock(p,t,globalThis.__SL_CTX)}
function faCorner(t,y){return globalThis.__SL_RULES.faCorner(t,y,globalThis.__SL_CTX)}
function faFoul(p,own){return globalThis.__SL_RULES.faFoul(p,own,globalThis.__SL_CTX)}
function faFk(p,t){return globalThis.__SL_RULES.faFk(p,t,globalThis.__SL_CTX)}
function faWall(A){return globalThis.__SL_RULES.faWall(A,globalThis.__SL_CTX)}
function faFF(){return globalThis.__SL_RULES.faFF(globalThis.__SL_CTX)}
function faOffLine(t){return globalThis.__SL_RULES.faOffLine(t,globalThis.__SL_CTX)}
function faOffCheck(own,m){return globalThis.__SL_RULES.faOffCheck(own,m,globalThis.__SL_CTX)}
function faThrough(p,t){return globalThis.__SL_RULES.faThrough(p,t,globalThis.__SL_CTX)}
function faCross(p,h){return globalThis.__SL_RULES.faCross(p,h,globalThis.__SL_CTX)}
function faVolley(h,t){return globalThis.__SL_RULES.faVolley(h,t,globalThis.__SL_CTX)}
function faConv(adv,t){return globalThis.__SL_RULES.faConv(adv)}\n`,
  false
);

replaceBlock(
  'Fase 5 (rules pso & ai sampling)',
  "function psoSum(k){",
  "function startMoment(type,mirror){",
  `const MO_CHASE=globalThis.__SL_AI.MO_CHASE,MO_COUNTER=globalThis.__SL_AI.MO_COUNTER,MO_GKW=globalThis.__SL_AI.MO_GKW;
function psoSum(k){return globalThis.__SL_RULES.psoSum(k)}
function psoDecided(K){return globalThis.__SL_RULES.psoDecided(K)}
function psoP(t){return globalThis.__SL_RULES.psoP(t,globalThis.__SL_CTX)}
function psoPmKick(){return globalThis.__SL_RULES.psoPmKick(globalThis.__SL_CTX)}
function psoGkTxt(P){return globalThis.__SL_RULES.psoGkTxt(P)}
function psoStart(){return globalThis.__SL_RULES.psoStart(globalThis.__SL_CTX)}
function psoSimRest(P){return globalThis.__SL_RULES.psoSimRest(P,globalThis.__SL_CTX)}
function psoPanel(){return globalThis.__SL_RULES.psoPanel(globalThis.__SL_CTX)}
function psoTick(rdt){return globalThis.__SL_RULES.psoTick(rdt,globalThis.__SL_CTX)}
function psoAfterKick(r){return globalThis.__SL_RULES.psoAfterKick(r,globalThis.__SL_CTX)}
function moFat(){return globalThis.__SL_AI.moFat(globalThis.__SL_CTX)}
function staMax(f){return globalThis.__SL_AI.staMax(f)}
function moCtx(){return globalThis.__SL_AI.moCtx(globalThis.__SL_CTX)}
function moAdj(w){return globalThis.__SL_AI.moAdj(w,globalThis.__SL_CTX)}
function pickMo(){return globalThis.__SL_AI.pickMo(globalThis.__SL_CTX)}\n`,
  false
);

replaceExact(
  'Fase 5 (persist fnMigrate)',
  "function fnMigrate(){if(!S||S.fn==null)return;if(!FN_PH.includes(S.fn)||isMgr()||S.year>2026||(S.round||0)>0||(S.hist&&S.hist.length)||(['fmt','redo','ctry','les','gkask','gkles','trdone','role'].includes(S.fn)&&S.car&&S.car.apps>0)){fa('fn_stale',{ph:String(S.fn)});delete S.fn;delete S.fnCl;save()}}",
  "function fnMigrate(){return globalThis.__SL_PERSIST.fnMigrate(globalThis.__SL_CTX)}"
);

replaceExact(
  'Fase 5 (persist slotGo)',
  "function slotGo(k,newc){save();SLGO=true;SL.cur=k;saveSL();bkNow();fa(newc?'slot_new':'slot_switch',{slot:k});try{if(newc)sessionStorage.setItem('ps_newc','1')}catch(e){}closeDeckQuiet();setTimeout(()=>{if(/vedi=/.test(location.search))location.href=location.pathname;else location.reload()},60)}",
  "function slotGo(k,newc){return globalThis.__SL_PERSIST.slotGo(k,newc,globalThis.__SL_CTX)}"
);

replaceExact(
  'Fase 5 (persist slotDelCur & slotOthers)',
  "function slotDelCur(k){try{localStorage.removeItem(slotKey(k))}catch(e){}delete SL.sum[k];saveSL();bkNow();fa('slot_delete',{slot:k,cur:1});SLGO=true;S=null;try{sessionStorage.setItem('ps_newc','1')}catch(e){}closeDeckQuiet();setTimeout(()=>{if(/vedi=/.test(location.search))location.href=location.pathname;else location.reload()},60)}\nconst slotOthers=()=>Object.keys(SL.sum).some(k=>+k!==SL.cur&&+k<slotMax());",
  "function slotDelCur(k){return globalThis.__SL_PERSIST.slotDelCur(k,globalThis.__SL_CTX)}\nconst slotOthers=()=>globalThis.__SL_PERSIST.slotOthers(globalThis.__SL_CTX);"
);

replaceBlock(
  'Fase 5 (persist META & saveMeta)',
  "let META={mgr:0};try{Object.assign(META,JSON.parse(localStorage.getItem('ps_meta')||'{}'))}catch(e){}",
  "function saveMeta(){try{localStorage.setItem('ps_meta',JSON.stringify(META))}catch(e){}}",
  `const META=globalThis.__SL_PERSIST.META;
setTimeout(()=>{try{if(!META.since){META.since=Date.now();if(S&&S.car&&S.car.apps>=10)META.exp=1;saveMeta()}}catch(e){}},0);
function saveMeta(){return globalThis.__SL_PERSIST.saveMeta()}`,
  true
);

replaceExact(
  'Fase 5 (data MPOSW/SKN/SKG)',
  "const MPOSW={GK:{ref:.3,han:.2,pos:.25,rus:.15,kic:.1},DF:{def:.45,pac:.25,pas:.15,dri:.15,sho:0},MF:{pas:.4,dri:.25,def:.15,pac:.1,sho:.1},FW:{sho:.4,pac:.25,dri:.25,pas:.1,def:0}};\nconst SKN=['pac','sho','pas','dri','def'],SKG=['ref','han','pos','rus','kic'],skList=p=>p.pos==='GK'?SKG:SKN;",
  "const {MPOSW,SKN,SKG}=globalThis.__SL_DATA;\nconst skList=p=>p.pos==='GK'?SKG:SKN;"
);

replaceExact(
  'Fase 5 (data FORMS/MFORM)',
  "const FORMS={'4-4-2':{DF:4,MF:4,FW:2},'4-3-3':{DF:4,MF:3,FW:3},'3-5-2':{DF:3,MF:5,FW:2},'5-3-2':{DF:5,MF:3,FW:2},'4-2-3-1':{DF:4,MF:5,FW:1}};\nconst MFORM=[['GK',1],['DF',4],['MF',3],['FW',3]];",
  "const {FORMS,MFORM}=globalThis.__SL_DATA;"
);

replaceExact(
  'Fase 5 (persist mgrMigrate)',
  "function mgrMigrate(){const m=S.mgr;if(!m)return;m.form=FORMS[m.form]?m.form:'4-3-3';m.xi=m.xi||[];m.staff=m.staff||{};m.youth=m.youth||[];m.inbox=m.inbox||[];m.news=m.news||[];for(const p of m.squad){if(p.fm===undefined)p.fm=0;if(p.mor===undefined)p.mor=65;if(p.inj===undefined)p.inj=0;if(p.con===undefined)p.con=p.id==='me'?9:ri(1,3);if(p.id!=='me'&&(!p.sk||p.sk[skList(p)[0]]===undefined))p.sk=genSkills(p);if(p.sta===undefined)p.sta=genSta(p.age);delete p.loan}for(const y of m.youth)if(y.sta===undefined)y.sta=genSta(y.age);for(const y of m.youth)if(!y.sk||y.sk[skList(y)[0]]===undefined)y.sk=genSkills(y);if(!m.xi.length)autoXI()}",
  "function mgrMigrate(){return globalThis.__SL_PERSIST.mgrMigrate(globalThis.__SL_CTX)}"
);

replaceBlock(
  'Fase 5 (audio controller)',
  "const AU={ctx:null,on:true,step:0,next:0};",
  "$('sndB').onclick=()=>{",
  `const AU=globalThis.__SL_AUDIO.AU,NOTE=globalThis.__SL_AUDIO.NOTE,SMP=globalThis.__SL_AUDIO.SMP,SMPL=globalThis.__SL_AUDIO.SMPL,SMPOFF=globalThis.__SL_AUDIO.SMPOFF,MUS=globalThis.__SL_AUDIO.MUS;
let REFW=-9;
function auInit(){return globalThis.__SL_AUDIO.auInit(globalThis.__SL_CTX)}
function auResume(){return globalThis.__SL_AUDIO.auResume(globalThis.__SL_CTX)}
function crowdTo(v,tc){return globalThis.__SL_AUDIO.crowdTo(v,tc)}
function smpLoad(){return globalThis.__SL_AUDIO.smpLoad()}
function smp(n,gain,out,t){return globalThis.__SL_AUDIO.smp(n,gain,out,t)}
function smpAny(p,n){return globalThis.__SL_AUDIO.smpAny(p,n)}
function bedSet(t){return globalThis.__SL_AUDIO.bedSet(t)}
function chantTick(){return globalThis.__SL_AUDIO.chantTick(globalThis.__SL_CTX)}
function crowdRoar(){return globalThis.__SL_AUDIO.crowdRoar(globalThis.__SL_CTX)}
function env(gn,t,a,p,dec){return globalThis.__SL_AUDIO.env(gn,t,a,p,dec)}
function tone(t,type,f0,f1,dur,p,out,a,send){return globalThis.__SL_AUDIO.tone(t,type,f0,f1,dur,p,out,a,send)}
function nz(t,dur,type,f,q,p,out,a){return globalThis.__SL_AUDIO.nz(t,dur,type,f,q,p,out,a)}
function auIR(c,sec){return globalThis.__SL_AUDIO.auIR(c,sec)}
function musInit(){return globalThis.__SL_AUDIO.musInit()}
function musPlay(){return globalThis.__SL_AUDIO.musPlay()}
function auSched(){return globalThis.__SL_AUDIO.auSched(globalThis.__SL_CTX)}
function sfx(k){return globalThis.__SL_AUDIO.sfx(k,globalThis.__SL_CTX)}
function setSound(on){return globalThis.__SL_AUDIO.setSound(on,globalThis.__SL_CTX)}\n`,
  false
);

// 12. Injetar __SL_BIND(ctx) antes de bootStep('load',load);
const bindSnippet = `globalThis.__SL_BIND({
  get S(){return S},set S(v){S=v},
  get M(){return M},set M(v){M=v},
  get MO(){return MO},set MO(v){MO=v},
  get AMB(){return AMB},set AMB(v){AMB=v},
  get DECK(){return DECK},set DECK(v){DECK=v},
  get GS(){return GS},set GS(v){GS=v},
  get WX(){return WX},set WX(v){WX=v;globalThis.WX=v},
  get REFW(){return REFW},set REFW(v){REFW=v},
  get SLGO(){return SLGO},set SLGO(v){SLGO=v},
  get FT_STALE(){return FT_STALE},set FT_STALE(v){FT_STALE=v},
  get SHK(){return SHK},set SHK(v){SHK=v},
  get EXC(){return EXC},set EXC(v){EXC=v},
  get W(){return W},get H(){return H},get CVL(){return CVL},
  get g(){return g},get cv(){return cv},get cam(){return cam},
  get CAML(){return CAML},set CAML(v){CAML=v},
  get DECKX(){return DECKX},get CER(){return CER},
  get CTRL(){return CTRL},set CTRL(v){CTRL=v},
  get BTNM(){return BTNM},set BTNM(v){BTNM=v},
  get SLM(){return SLM},set SLM(v){SLM=v},
  get JOY(){return JOY},set JOY(v){JOY=v},
  get JSH(){return JSH},set JSH(v){JSH=v},
  get SLD(){return SLD},set SLD(v){SLD=v},
  get JOYF(){return JOYF},get JLAY(){return JLAY},set JLAY(v){JLAY=v},
  get ACTH(){return ACTH},set ACTH(v){ACTH=v},
  get FTJ(){return FTJ},set FTJ(v){FTJ=v},
  get FTWIRED(){return FTWIRED},set FTWIRED(v){FTWIRED=v},
  getFTREB:()=>FTREB,setFTREB:v=>{FTREB=v},
  getGP:()=>GP,setGP:v=>{GP=v},
  get LANGS(){return LANGS},get LI(){return LI},get META(){return META},
  get FORMS(){return FORMS},get CTRY(){return CTRY},get TRIAL(){return TRIAL},get WXI(){return WXI},
  get DEMOIN(){return DEMOIN},get SYN(){return SYN},
  get TT(){return TT},get LOWB(){return LOWB},get NATIVE(){return NATIVE},get IOS(){return IOS},get PLUG(){return PLUG},get APPV(){return APPV},get IAP(){return IAP},get FN_PH(){return FN_PH},
  get SPON(){return SPON},get SPON_OLD(){return SPON_OLD},get ECO_K(){return ECO_K},get LN(){return LN},get LGS(){return LGS},get LGF(){return LGF},get WXP(){return WXP},get WXK(){return WXK},
  get G(){return G},get SL(){return SL},
  $,LQ,rand,ri,rr,rn,pick,clamp,hyp,toU,fromU,phys,
  T,esc,auResume,sfx,sfxQ,vib,save,saveMeta,fa,toast,openDeck,closeDeckQuiet,setBar,banner,money,rate,
  cpos,P3,vecToWorld,snowHalo,mAim,stat,canKick,mateHas,callBall,passTarget,bestPass,passMe,kickHead,kickMe,xhFire,setHint,simPath,kickParams,headParams,
  doFeint,doSlide,pressCall,
  ftCharge,ftRelease,ftPass,ftTackle,ftSwitch,ftDribble,ftShoot,ftCtlDeck,
  phBadge,fanCap,faRole,setObj,mgrApplyBuilds,isMgr,mgrMatch,playsMoments,inCity,hwDate,OVR,flag,cmp,bonds,clubName,crestUrl,psoSum,
  lineup,slotList,sname,pfit,fmStr,morStr,skHTML,bench,doSub,ambForm,regenGoals,feedDeck,optionsDeck,welcomeDeck,openPause,bondCard,speedCycle,benchDeck,updSB,
  finishMatch,startMoment,tifoGoal,ambOv,ambGive,ambPass,ambShot,setupAmb,tlAdd,setActivePlayer,skList,genSkills,genSta,autoXI,crowdRoar,crowdTo,setSound,faOffLine,faOffCheck
});\n`;

replaceExact(
  'Fase 5 (__SL_BIND)',
  "bootStep('load',load);",
  bindSnippet + "bootStep('load',load);"
);

// 13. Substituir script desktopV1 pela versão modularizada em src/input/keymap.js
replaceBlock(
  'Fase 4 (desktopV1)',
  '<script id="desktopV1">',
  '</script>',
  '<script id="desktopV1">if(globalThis.__SL_INPUT)globalThis.__SL_INPUT.initDesktopInput(window.SLB,globalThis.__SL_CTX);</script>',
  true
);

// 14. Escapar HTML e escrever src/legacy.js (mantido para referência)
function jsStringEscape(s) {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

fs.mkdirSync('src', { recursive: true });
const legacyJsContent = `// src/legacy.js — Conteúdo processado de www/index.html (Fase 5)
// Gerado automaticamente pelo build.js. Não editar manualmente.
export default \`${jsStringEscape(inlinedHtml)}\`;
`;
fs.writeFileSync('src/legacy.js', legacyJsContent, 'utf8');
console.log('src/legacy.js gerado:', Math.round(legacyJsContent.length / 1024), 'KB');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 14. Bundle com esbuild e injetar diretamente no HTML final em dist/index.html
async function build() {
  fs.mkdirSync('dist', { recursive: true });
  await esbuild.build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2017'],
    minify: true,
    sourcemap: false,
    outfile: 'dist/bundle.js',
  });

  const bundleJs = fs.readFileSync('dist/bundle.js', 'utf8');
  const headCloseIdx = inlinedHtml.indexOf('</head>');
  if (headCloseIdx === -1) {
    throw new Error('Tag </head> não encontrada no HTML');
  }
  const finalHtml =
    inlinedHtml.slice(0, headCloseIdx) +
    `<script>\n${bundleJs}\n</script>\n` +
    inlinedHtml.slice(headCloseIdx);

  fs.writeFileSync('dist/index.html', finalHtml, 'utf8');

  // Copiar assets estáticos de www/ para dist/ para funcionamento completo via HTTP ou standalone
  for (const dir of ['audio', 'escudos', 'fonts', 'img', 'phone', 'wiki', 'vendor']) {
    copyDirRecursive(path.join('www', dir), path.join('dist', dir));
  }
  if (fs.existsSync('www/privacy-policy.html')) {
    fs.copyFileSync('www/privacy-policy.html', 'dist/privacy-policy.html');
  }

  console.log('dist/bundle.js gerado:', Math.round(bundleJs.length / 1024), 'KB');
  console.log('dist/index.html gerado:', Math.round(finalHtml.length / 1024), 'KB');
  console.log('Build concluído com sucesso!');
}

build().catch((err) => {
  console.error('Build falhou:', err);
  process.exit(1);
});