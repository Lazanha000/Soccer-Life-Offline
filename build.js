const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// 1. Read the resolved template HTML (src/template.html after Phase 6 cleanup, or www/index.html)
const htmlSourcePath = fs.existsSync('src/template.html') ? 'src/template.html' : 'www/index.html';
const originalHtml = fs.readFileSync(htmlSourcePath, 'utf8');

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

// 12. Fase 6: separar modos em src/modes/ (fullteam, mo, amb)
replaceBlock(
  'Fase 6 (fullteam core)',
  'function setActivePlayer(p){',
  'var FTACT=globalThis.__SL_INPUT.FTACT;',
  `function setActivePlayer(p){return globalThis.__SL_MODES.setActivePlayer(p,globalThis.__SL_CTX)}
function ftSwitch(auto){return globalThis.__SL_MODES.ftSwitch(auto,globalThis.__SL_CTX)}
function ftAutoSw(o,b){return globalThis.__SL_MODES.ftAutoSw(o,b,globalThis.__SL_CTX)}
function ftPass(lob){return globalThis.__SL_MODES.ftPass(lob,globalThis.__SL_CTX)}
function ftShoot(pw,aim,fin){return globalThis.__SL_MODES.ftShoot(pw,aim,fin,globalThis.__SL_CTX)}
function ftTackle(){return globalThis.__SL_MODES.ftTackle(globalThis.__SL_CTX)}
function ftAI(rdt,o){return globalThis.__SL_MODES.ftAI(rdt,o,globalThis.__SL_CTX)}
function ftDurDeck(){return globalThis.__SL_MODES.ftDurDeck(globalThis.__SL_CTX)}
function ftDribble(){return globalThis.__SL_MODES.ftDribble(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (fullteam ftMobDeck)',
  'function ftMobDeck(){',
  'var GPDEF=globalThis.__SL_INPUT.GPDEF',
  `function ftMobDeck(){return globalThis.__SL_MODES.ftMobDeck(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (fullteam ctl/update)',
  'function ftCtlDeck(){',
  'function drawMinimap(){return globalThis.__SL_UI.drawMinimap',
  `function ftCtlDeck(){return globalThis.__SL_MODES.ftCtlDeck(globalThis.__SL_CTX)}
function drawFtMark(p){return globalThis.__SL_MODES.drawFtMark(p,globalThis.__SL_CTX)}
function updateFullTeam(rdt){return globalThis.__SL_MODES.updateFullTeam(rdt,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (fullteam setup/start)',
  'function ftSetup(){',
  'let ASPT=0;function render(){',
  `function ftSetup(){return globalThis.__SL_MODES.ftSetup(globalThis.__SL_CTX)}
function startFullTeamMatch(){return globalThis.__SL_MODES.startFullTeamMatch(globalThis.__SL_CTX)}
window.startFullTeamMatch=startFullTeamMatch;\n`,
  false
);

replaceBlock(
  'Fase 6 (mo core + gk + kick)',
  'function mk(role,team,x,y,kit,o){',
  'const canKick=()=>',
  `const GKT=globalThis.__SL_MODES.GKT,GK2D=globalThis.__SL_MODES.GK2D,GK2G=globalThis.__SL_MODES.GK2G,FKH=globalThis.__SL_MODES.FKH,CELS=globalThis.__SL_MODES.CELS,DMV=globalThis.__SL_MODES.DMV;
let CEL_CLOSE=globalThis.__SL_MODES.CEL_CLOSE;
function mk(role,team,x,y,kit,o){return globalThis.__SL_MODES.mk(role,team,x,y,kit,o)}
function mateNum(n){return globalThis.__SL_MODES.mateNum(n,globalThis.__SL_CTX)}
function fixLook(base,num,seed){return globalThis.__SL_MODES.fixLook(base,num,seed,globalThis.__SL_CTX)}
function strSeed(s){return globalThis.__SL_MODES.strSeed(s)}
function randLook(base,num){return globalThis.__SL_MODES.randLook(base,num,globalThis.__SL_CTX)}
const cy=y=>globalThis.__SL_MODES.cy(y);
function setupMoment(type,ctx2){return globalThis.__SL_MODES.setupMoment(type,ctx2,globalThis.__SL_CTX)}
function pressCall(){return globalThis.__SL_MODES.pressCall(globalThis.__SL_CTX)}
function chaser0(){return globalThis.__SL_MODES.chaser0(globalThis.__SL_CTX)}
function chaser(team){return globalThis.__SL_MODES.chaser(team,globalThis.__SL_CTX)}
function moveTo(p,tx,ty,spd,dt){return globalThis.__SL_MODES.moveTo(p,tx,ty,spd,dt)}
const meSpd=()=>globalThis.__SL_MODES.meSpd(globalThis.__SL_CTX),dribF=()=>globalThis.__SL_MODES.dribF(globalThis.__SL_CTX),defSpd=()=>globalThis.__SL_MODES.defSpd(globalThis.__SL_CTX),mateSpd=()=>globalThis.__SL_MODES.mateSpd(globalThis.__SL_CTX);
function windAim(b,T){return globalThis.__SL_MODES.windAim(b,T,globalThis.__SL_CTX)}
function landView(b){return globalThis.__SL_MODES.landView(b)}
function release(p){return globalThis.__SL_MODES.release(p,globalThis.__SL_CTX)}
function kickPass(p,tx,ty,recv){return globalThis.__SL_MODES.kickPass(p,tx,ty,recv,globalThis.__SL_CTX)}
const onsideX=()=>globalThis.__SL_MODES.onsideX(globalThis.__SL_CTX);
function isOffside(r,b){return globalThis.__SL_MODES.isOffside(r,b,globalThis.__SL_CTX)}
function kickCross(p,tx,ty,zt0){return globalThis.__SL_MODES.kickCross(p,tx,ty,zt0,globalThis.__SL_CTX)}
function kickShot(p,Y,Z,pow,curl){return globalThis.__SL_MODES.kickShot(p,Y,Z,pow,curl,globalThis.__SL_CTX)}
function HS(){return globalThis.__SL_MODES.HS(globalThis.__SL_CTX)}
function SS(){return globalThis.__SL_MODES.SS(globalThis.__SL_CTX)}
const fkh=k=>globalThis.__SL_MODES.fkh(k,globalThis.__SL_CTX);
function planGK(){return globalThis.__SL_MODES.planGK(globalThis.__SL_CTX)}
function deflect(b,res){return globalThis.__SL_MODES.deflect(b,res,globalThis.__SL_CTX)}
function endMo(res,delay){return globalThis.__SL_MODES.endMo(res,delay,globalThis.__SL_CTX)}
function myCel(){return globalThis.__SL_MODES.myCel(globalThis.__SL_CTX)}
function bigGoal(){return globalThis.__SL_MODES.bigGoal(globalThis.__SL_CTX)}
function demoGkSave(){return globalThis.__SL_MODES.demoGkSave(globalThis.__SL_CTX)}
function goalScored(){return globalThis.__SL_MODES.goalScored(globalThis.__SL_CTX)}
function celebMove(p,dt){return globalThis.__SL_MODES.celebMove(p,dt,globalThis.__SL_CTX)}
function recTry(){return globalThis.__SL_MODES.recTry(globalThis.__SL_CTX)}
function loseBall(by){return globalThis.__SL_MODES.loseBall(by,globalThis.__SL_CTX)}
function twPos(p){return globalThis.__SL_MODES.twPos(p)}
function twBall(b){return globalThis.__SL_MODES.twBall(b,globalThis.__SL_CTX)}
function recFrame(){return globalThis.__SL_MODES.recFrame(globalThis.__SL_CTX)}
function rpSlow(r,t){return globalThis.__SL_MODES.rpSlow(r,t)}
function hintContact(){return globalThis.__SL_MODES.hintContact(globalThis.__SL_CTX)}
function updMoment(dt){return globalThis.__SL_MODES.updMoment(dt,globalThis.__SL_CTX)}
function pressOpp(p,dt,own){return globalThis.__SL_MODES.pressOpp(p,dt,own,globalThis.__SL_CTX)}
function gk2K(){return globalThis.__SL_MODES.gk2K(globalThis.__SL_CTX)}
function gk2Lv(){return globalThis.__SL_MODES.gk2Lv()}
function gk2On(){return globalThis.__SL_MODES.gk2On(globalThis.__SL_CTX)}
function gk2Skills(){return globalThis.__SL_MODES.gk2Skills(globalThis.__SL_CTX)}
function gk2D(){return globalThis.__SL_MODES.gk2D(globalThis.__SL_CTX)}
const gkRebNow=()=>globalThis.__SL_MODES.gkRebNow(globalThis.__SL_CTX),gkInLes=()=>globalThis.__SL_MODES.gkInLes(globalThis.__SL_CTX),gkLesOut=()=>globalThis.__SL_MODES.gkLesOut(globalThis.__SL_CTX),gkAtk=q=>globalThis.__SL_MODES.gkAtk(q,globalThis.__SL_CTX);
function gkStat(k){return globalThis.__SL_MODES.gkStat(k,globalThis.__SL_CTX)}
function gkClaimOn(){return globalThis.__SL_MODES.gkClaimOn(globalThis.__SL_CTX)}
function gkHold(b,me){return globalThis.__SL_MODES.gkHold(b,me,globalThis.__SL_CTX)}
function gkMates(){return globalThis.__SL_MODES.gkMates(globalThis.__SL_CTX)}
function gkShotInfo(){return globalThis.__SL_MODES.gkShotInfo(globalThis.__SL_CTX)}
function zoneAt(px,py){return globalThis.__SL_MODES.zoneAt(px,py,globalThis.__SL_CTX)}
function oppShotFired(){return globalThis.__SL_MODES.oppShotFired(globalThis.__SL_CTX)}
function oppShoot(p,pressed){return globalThis.__SL_MODES.oppShoot(p,pressed,globalThis.__SL_CTX)}
function gkOppUpd(p,dt){return globalThis.__SL_MODES.gkOppUpd(p,dt,globalThis.__SL_CTX)}
function gkMateUpd(p,dt){return globalThis.__SL_MODES.gkMateUpd(p,dt,globalThis.__SL_CTX)}
function gkMeUpd(p,dt){return globalThis.__SL_MODES.gkMeUpd(p,dt,globalThis.__SL_CTX)}
function gkLiveStart(ty){return globalThis.__SL_MODES.gkLiveStart(ty,globalThis.__SL_CTX)}
function gk2LiveShot(){return globalThis.__SL_MODES.gk2LiveShot(globalThis.__SL_CTX)}
function gkLiveDuelCheck(){return globalThis.__SL_MODES.gkLiveDuelCheck(globalThis.__SL_CTX)}
function gk2LiveUpd(p,dt,loose){return globalThis.__SL_MODES.gk2LiveUpd(p,dt,loose,globalThis.__SL_CTX)}
function gk2Init(){return globalThis.__SL_MODES.gk2Init(globalThis.__SL_CTX)}
function gk2FkInit(sh){return globalThis.__SL_MODES.gk2FkInit(sh,globalThis.__SL_CTX)}
function gk2WallSet(snap){return globalThis.__SL_MODES.gk2WallSet(snap,globalThis.__SL_CTX)}
function gk2FkBtns(){return globalThis.__SL_MODES.gk2FkBtns(globalThis.__SL_CTX)}
function gk2FkHud(){return globalThis.__SL_MODES.gk2FkHud(globalThis.__SL_CTX)}
function gk2FkBtn(k){return globalThis.__SL_MODES.gk2FkBtn(k,globalThis.__SL_CTX)}
function gk2FkTarget(sh){return globalThis.__SL_MODES.gk2FkTarget(sh,globalThis.__SL_CTX)}
function gk2CrossStart(){return globalThis.__SL_MODES.gk2CrossStart(globalThis.__SL_CTX)}
function gk2CrWin(){return globalThis.__SL_MODES.gk2CrWin(globalThis.__SL_CTX)}
function gk2Claim(){return globalThis.__SL_MODES.gk2Claim(globalThis.__SL_CTX)}
function gk2ClaimDone(p){return globalThis.__SL_MODES.gk2ClaimDone(p,globalThis.__SL_CTX)}
function GXC(){return globalThis.__SL_MODES.GXC()}
function uxUsc(){return globalThis.__SL_MODES.uxUsc(globalThis.__SL_CTX)}
function uxGreen(){return globalThis.__SL_MODES.uxGreen(globalThis.__SL_CTX)}
function uxZone(v){return globalThis.__SL_MODES.uxZone(v,globalThis.__SL_CTX)}
function uxStart(sh){return globalThis.__SL_MODES.uxStart(sh,globalThis.__SL_CTX)}
function uxTs(){return globalThis.__SL_MODES.uxTs(globalThis.__SL_CTX)}
function uxTick(rdt){return globalThis.__SL_MODES.uxTick(rdt,globalThis.__SL_CTX)}
function uxTap(){return globalThis.__SL_MODES.uxTap(globalThis.__SL_CTX)}
function uxLog(res){return globalThis.__SL_MODES.uxLog(res,globalThis.__SL_CTX)}
function uxOther(p,dt){return globalThis.__SL_MODES.uxOther(p,dt,globalThis.__SL_CTX)}
function uxStep(dt){return globalThis.__SL_MODES.uxStep(dt,globalThis.__SL_CTX)}
function uxScr(ax,ay,bx,by){return globalThis.__SL_MODES.uxScr(ax,ay,bx,by,globalThis.__SL_CTX)}
function uxResolve(z){return globalThis.__SL_MODES.uxResolve(z,globalThis.__SL_CTX)}
function uxShot(sh,ty,tz,spd){return globalThis.__SL_MODES.uxShot(sh,ty,tz,spd,globalThis.__SL_CTX)}
function uxAnim(dt){return globalThis.__SL_MODES.uxAnim(dt,globalThis.__SL_CTX)}
function uxDraw(){return globalThis.__SL_MODES.uxDraw(globalThis.__SL_CTX)}
function uxDebugInit(){return globalThis.__SL_MODES.uxDebugInit()}
function uxDebugUpd(){return globalThis.__SL_MODES.uxDebugUpd()}
function gk2RvFree(m){return globalThis.__SL_MODES.gk2RvFree(m,globalThis.__SL_CTX)}
function gk2RvFar(m){return globalThis.__SL_MODES.gk2RvFar(m)}
function gk2RvStart(){return globalThis.__SL_MODES.gk2RvStart(globalThis.__SL_CTX)}
function gk2RvTap(p){return globalThis.__SL_MODES.gk2RvTap(p,globalThis.__SL_CTX)}
function gkRvPar(m){return globalThis.__SL_MODES.gkRvPar(m,globalThis.__SL_CTX)}
function gkRvAim(m){return globalThis.__SL_MODES.gkRvAim(m,globalThis.__SL_CTX)}
function gkRvAimTick(rdt){return globalThis.__SL_MODES.gkRvAimTick(rdt,globalThis.__SL_CTX)}
function gkRvShoot(){return globalThis.__SL_MODES.gkRvShoot(globalThis.__SL_CTX)}
function gk2RvPass(m,ax,ay){return globalThis.__SL_MODES.gk2RvPass(m,ax,ay,globalThis.__SL_CTX)}
function gk2RvTick(){return globalThis.__SL_MODES.gk2RvTick(globalThis.__SL_CTX)}
function gk2RvOpp(p,dt){return globalThis.__SL_MODES.gk2RvOpp(p,dt,globalThis.__SL_CTX)}
function gk2RvMate(p,dt){return globalThis.__SL_MODES.gk2RvMate(p,dt,globalThis.__SL_CTX)}
function gk2Best(sh){return globalThis.__SL_MODES.gk2Best(sh)}
function gk2Cover(){return globalThis.__SL_MODES.gk2Cover(globalThis.__SL_CTX)}
function gk2Target(sh){return globalThis.__SL_MODES.gk2Target(sh,globalThis.__SL_CTX)}
function gk2Shoot(p,reb){return globalThis.__SL_MODES.gk2Shoot(p,reb,globalThis.__SL_CTX)}
function gk2Ts(){return globalThis.__SL_MODES.gk2Ts(globalThis.__SL_CTX)}
function gkjB(){return globalThis.__SL_MODES.gkjB(globalThis.__SL_CTX)}
function gkjOn(){return globalThis.__SL_MODES.gkjOn(globalThis.__SL_CTX)}
function gkjOff(){return globalThis.__SL_MODES.gkjOff(globalThis.__SL_CTX)}
function gkjTick(){return globalThis.__SL_MODES.gkjTick(globalThis.__SL_CTX)}
function gkCentral(){return globalThis.__SL_MODES.gkCentral(globalThis.__SL_CTX)}
function gkjSide(){return globalThis.__SL_MODES.gkjSide(globalThis.__SL_CTX)}
function gkjGlove(){return globalThis.__SL_MODES.gkjGlove(globalThis.__SL_CTX)}
function gkjDown(p){return globalThis.__SL_MODES.gkjDown(p,globalThis.__SL_CTX)}
function gkXhOn(){return globalThis.__SL_MODES.gkXhOn(globalThis.__SL_CTX)}
function gkXhInit(){return globalThis.__SL_MODES.gkXhInit(globalThis.__SL_CTX)}
function gkXhRect(i){return globalThis.__SL_MODES.gkXhRect(i)}
function gkXhBall(){return globalThis.__SL_MODES.gkXhBall(globalThis.__SL_CTX)}
function gkXhPick(o){return globalThis.__SL_MODES.gkXhPick(o,globalThis.__SL_CTX)}
function gkXhCells(){return globalThis.__SL_MODES.gkXhCells(globalThis.__SL_CTX)}
function gkXhCellAt(p){return globalThis.__SL_MODES.gkXhCellAt(p,globalThis.__SL_CTX)}
function gkXhPickI(i){return globalThis.__SL_MODES.gkXhPickI(i,globalThis.__SL_CTX)}
function gkXhDive(ty,tz){return globalThis.__SL_MODES.gkXhDive(ty,tz,globalThis.__SL_CTX)}
function gkXhRad(){return globalThis.__SL_MODES.gkXhRad(globalThis.__SL_CTX)}
function gkXhPos(){return globalThis.__SL_MODES.gkXhPos(globalThis.__SL_CTX)}
function gkXhTick(rdt){return globalThis.__SL_MODES.gkXhTick(rdt,globalThis.__SL_CTX)}
function gkXhTap(){return globalThis.__SL_MODES.gkXhTap(globalThis.__SL_CTX)}
function gkAutoDive(){return globalThis.__SL_MODES.gkAutoDive(globalThis.__SL_CTX)}
function gkjOffO(J){return globalThis.__SL_MODES.gkjOffO(J,globalThis.__SL_CTX)}
function gkjOff0(J){return globalThis.__SL_MODES.gkjOff0(J,globalThis.__SL_CTX)}
function gkjUp(auto){return globalThis.__SL_MODES.gkjUp(auto,globalThis.__SL_CTX)}
function drawGkJoy(){return globalThis.__SL_MODES.drawGkJoy(globalThis.__SL_CTX)}
function gk2Glove(){return globalThis.__SL_MODES.gk2Glove(globalThis.__SL_CTX)}
function gk2Down(p){return globalThis.__SL_MODES.gk2Down(p,globalThis.__SL_CTX)}
function gk2Move(p){return globalThis.__SL_MODES.gk2Move(p,globalThis.__SL_CTX)}
function gk2Up(p){return globalThis.__SL_MODES.gk2Up(p,globalThis.__SL_CTX)}
function gk2Resolve(b){return globalThis.__SL_MODES.gk2Resolve(b,globalThis.__SL_CTX)}
function gk2Apply(b,out,bx){return globalThis.__SL_MODES.gk2Apply(b,out,bx,globalThis.__SL_CTX)}
function drawGk2(){return globalThis.__SL_MODES.drawGk2(globalThis.__SL_CTX)}
function gkCatchTap(p){return globalThis.__SL_MODES.gkCatchTap(p,globalThis.__SL_CTX)}
function gkDistTap(p){return globalThis.__SL_MODES.gkDistTap(p,globalThis.__SL_CTX)}
function drawGkHelp(){return globalThis.__SL_MODES.drawGkHelp(globalThis.__SL_CTX)}
function gkTap(p){return globalThis.__SL_MODES.gkTap(p,globalThis.__SL_CTX)}
function drawGoalZones(){return globalThis.__SL_MODES.drawGoalZones(globalThis.__SL_CTX)}
function xiRating(pos){return globalThis.__SL_MODES.xiRating(pos,globalThis.__SL_CTX)}
function fireChance(e){return globalThis.__SL_MODES.fireChance(e,globalThis.__SL_CTX)}
function resolveChance(e){return globalThis.__SL_MODES.resolveChance(e,globalThis.__SL_CTX)}
function startChance(e){return globalThis.__SL_MODES.startChance(e,globalThis.__SL_CTX)}
function aiMe(p,dt,own,loose,mch){return globalThis.__SL_MODES.aiMe(p,dt,own,loose,mch,globalThis.__SL_CTX)}
function aiGkTap(){return globalThis.__SL_MODES.aiGkTap(globalThis.__SL_CTX)}
function oppAtk(p,dt,own,loose,dch){return globalThis.__SL_MODES.oppAtk(p,dt,own,loose,dch,globalThis.__SL_CTX)}
function pathNear(p,b){return globalThis.__SL_MODES.pathNear(p,b)}
function nearDef(x,y){return globalThis.__SL_MODES.nearDef(x,y,globalThis.__SL_CTX)}
function supportSpot(p,me){return globalThis.__SL_MODES.supportSpot(p,me,globalThis.__SL_CTX)}
function mateWithBall(p,dt,me){return globalThis.__SL_MODES.mateWithBall(p,dt,me,globalThis.__SL_CTX)}
function mateHas(){return globalThis.__SL_MODES.mateHas(globalThis.__SL_CTX)}
function callBall(){return globalThis.__SL_MODES.callBall(globalThis.__SL_CTX)}
function laneTo(p,lx,ly){return globalThis.__SL_MODES.laneTo(p,lx,ly,globalThis.__SL_CTX)}
function mateToMe(p,lead,lab){return globalThis.__SL_MODES.mateToMe(p,lead,lab,globalThis.__SL_CTX)}
function drawCall(){return globalThis.__SL_MODES.drawCall(globalThis.__SL_CTX)}
function bestPass(p){return globalThis.__SL_MODES.bestPass(p,globalThis.__SL_CTX)}
function aiBreak(p,dt,spd){return globalThis.__SL_MODES.aiBreak(p,dt,spd,globalThis.__SL_CTX)}
function aiWithBall(p,dt){return globalThis.__SL_MODES.aiWithBall(p,dt,globalThis.__SL_CTX)}
function dmPick(d,me){return globalThis.__SL_MODES.dmPick(d,me)}
function dmBeat(d,vk,side){return globalThis.__SL_MODES.dmBeat(d,vk,side,globalThis.__SL_CTX)}
function doFeint(sk){return globalThis.__SL_MODES.doFeint(sk,globalThis.__SL_CTX)}
function tkFoul(p,o,sl,ok){return globalThis.__SL_MODES.tkFoul(p,o,sl,ok,globalThis.__SL_CTX)}
function doSlide(){return globalThis.__SL_MODES.doSlide(globalThis.__SL_CTX)}
function updDive(k,dt){return globalThis.__SL_MODES.updDive(k,dt,globalThis.__SL_CTX)}
function stepBall(dt){return globalThis.__SL_MODES.stepBall(dt,globalThis.__SL_CTX)}
function toPenalty(){return globalThis.__SL_MODES.toPenalty(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo kick/aim/pass)',
  'const canKick=()=>',
  'var JOYF=globalThis.__SL_INPUT.JOYF;',
  `const canKick=()=>globalThis.__SL_MODES.canKick(globalThis.__SL_CTX);
function dragInfo(){return globalThis.__SL_MODES.dragInfo(globalThis.__SL_CTX)}
function isShot(b,dir){return globalThis.__SL_MODES.isShot(b,dir)}
function kickParams(dir,pow,u,v){return globalThis.__SL_MODES.kickParams(dir,pow,u,v,globalThis.__SL_CTX)}
function simPath(kp,n){return globalThis.__SL_MODES.simPath(kp,n,globalThis.__SL_CTX)}
function thrOn(p){return globalThis.__SL_MODES.thrOn(p,globalThis.__SL_CTX)}
function passV(v0,D){return globalThis.__SL_MODES.passV(v0,D,globalThis.__SL_CTX)}
function thrFr(){return globalThis.__SL_MODES.thrFr(globalThis.__SL_CTX)}
function thrLead(p,b){return globalThis.__SL_MODES.thrLead(p,b,globalThis.__SL_CTX)}
function thrTick(dt,own){return globalThis.__SL_MODES.thrTick(dt,own,globalThis.__SL_CTX)}
function o2Done(){return globalThis.__SL_MODES.o2Done(globalThis.__SL_CTX)}
function thrDone(p){return globalThis.__SL_MODES.thrDone(p,globalThis.__SL_CTX)}
function drawThr(){return globalThis.__SL_MODES.drawThr(globalThis.__SL_CTX)}
const SH_R=globalThis.__SL_MODES.SH_R;
function shZones(){return globalThis.__SL_MODES.shZones(globalThis.__SL_CTX)}
function shMid(dir){return globalThis.__SL_MODES.shMid(dir,globalThis.__SL_CTX)}
function shStyle(a,dir){return globalThis.__SL_MODES.shStyle(a,dir,globalThis.__SL_CTX)}
function shApply(st,kp,dir,a){return globalThis.__SL_MODES.shApply(st,kp,dir,a,globalThis.__SL_CTX)}
function shShow(st){return globalThis.__SL_MODES.shShow(st,globalThis.__SL_CTX)}
function passTarget(dir){return globalThis.__SL_MODES.passTarget(dir,globalThis.__SL_CTX)}
function assistDir(dir,pow){return globalThis.__SL_MODES.assistDir(dir,pow,globalThis.__SL_CTX)}
function passMe(t,pow){return globalThis.__SL_MODES.passMe(t,pow,globalThis.__SL_CTX)}
function kickMe(){return globalThis.__SL_MODES.kickMe(globalThis.__SL_CTX)}
function shotCtx(me,b,a){return globalThis.__SL_MODES.shotCtx(me,b,a,globalThis.__SL_CTX)}
function shotNoise(kp,sc,sk,a){return globalThis.__SL_MODES.shotNoise(kp,sc,sk,a)}
function headParams(dir,pow){return globalThis.__SL_MODES.headParams(dir,pow,globalThis.__SL_CTX)}
function kickHead(dir,pow){return globalThis.__SL_MODES.kickHead(dir,pow,globalThis.__SL_CTX)}
function snowHalo(f){return globalThis.__SL_MODES.snowHalo(f,globalThis.__SL_CTX)}
function drawAim(){return globalThis.__SL_MODES.drawAim(globalThis.__SL_CTX)}
function drawAim0(){return globalThis.__SL_MODES.drawAim0(globalThis.__SL_CTX)}
function drawShotTarget(path,live){return globalThis.__SL_MODES.drawShotTarget(path,live,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo hourglass & crosshair)',
  'const HGS=5;',
  'function drawBtnAim(){return globalThis.__SL_UI',
  `const HGS=globalThis.__SL_MODES.HGS;
function hgPend(){return globalThis.__SL_MODES.hgPend(globalThis.__SL_CTX)}
function hgTick(rdt){return globalThis.__SL_MODES.hgTick(rdt,globalThis.__SL_CTX)}
function hgFire(){return globalThis.__SL_MODES.hgFire(globalThis.__SL_CTX)}
function drawHG(){return globalThis.__SL_MODES.drawHG(globalThis.__SL_CTX)}
function xhPos(a){return globalThis.__SL_MODES.xhPos(a)}
function xhFire(){return globalThis.__SL_MODES.xhFire(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo slideHelpDeck)',
  'function slideHelpDeck(next){',
  'const SLT=globalThis.__SL_INPUT.SLT;',
  `function slideHelpDeck(next){return globalThis.__SL_MODES.slideHelpDeck(next,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo spot)',
  'const spotGeom=()=>',
  'let PD=null;',
  `const spotGeom=()=>globalThis.__SL_MODES.spotGeom(globalThis.__SL_CTX);
function drawSpot(){return globalThis.__SL_MODES.drawSpot(globalThis.__SL_CTX)}
function drawSpot0(){return globalThis.__SL_MODES.drawSpot0(globalThis.__SL_CTX)}
function setContact(p){return globalThis.__SL_MODES.setContact(p,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo startMoment)',
  'function startMoment(type,mirror){',
  "let ACTH='';",
  `function startMoment(type,mirror){return globalThis.__SL_MODES.startMoment(type,mirror,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (mo lifecycle & replay)',
  'const TJ=k=>',
  'function payBase(c){',
  `const TJ=k=>globalThis.__SL_MODES.TJ(k,globalThis.__SL_CTX);
function setHint(){return globalThis.__SL_MODES.setHint(globalThis.__SL_CTX)}
function cdMove(dt){return globalThis.__SL_MODES.cdMove(dt,globalThis.__SL_CTX)}
function moTs(){return globalThis.__SL_MODES.moTs(globalThis.__SL_CTX)}
function refTs(sr){return globalThis.__SL_MODES.refTs(sr,globalThis.__SL_CTX)}
function moTick(rdt){return globalThis.__SL_MODES.moTick(rdt,globalThis.__SL_CTX)}
function tifoClear(){return globalThis.__SL_MODES.tifoClear(globalThis.__SL_CTX)}
function startReplay(){return globalThis.__SL_MODES.startReplay(globalThis.__SL_CTX)}
function rpPose(mo,r,t){return globalThis.__SL_MODES.rpPose(mo,r,t,globalThis.__SL_CTX)}
function replayTick(rdt){return globalThis.__SL_MODES.replayTick(rdt,globalThis.__SL_CTX)}
function finishMoment(){return globalThis.__SL_MODES.finishMoment(globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (amb feed/stats/ratings)',
  'const AFL=()=>',
  'const INS=globalThis.__SL_UI.INS;',
  `const AFL=()=>globalThis.__SL_MODES.AFL(globalThis.__SL_CTX);
const toU=(team,x)=>globalThis.__SL_MODES.toU(team,x,globalThis.__SL_CTX),fromU=(team,u)=>globalThis.__SL_MODES.fromU(team,u,globalThis.__SL_CTX),fromV=(team,y)=>globalThis.__SL_MODES.fromV(team,y,globalThis.__SL_CTX);
function ambForm(name){return globalThis.__SL_MODES.ambForm(name)}
const mgrMatch=()=>globalThis.__SL_MODES.mgrMatch(globalThis.__SL_CTX);
function scStr(){return globalThis.__SL_MODES.scStr(globalThis.__SL_CTX)}
function feed(k,v,cls){return globalThis.__SL_MODES.feed(k,v,cls,globalThis.__SL_CTX)}
function renderFeed(){return globalThis.__SL_MODES.renderFeed(globalThis.__SL_CTX)}
function statsHTML(){return globalThis.__SL_MODES.statsHTML(globalThis.__SL_CTX)}
function feedDeck(){return globalThis.__SL_MODES.feedDeck(globalThis.__SL_CTX)}
function rate(p,d){return globalThis.__SL_MODES.rate(p,d,globalThis.__SL_CTX)}
function pmMate(w){return globalThis.__SL_MODES.pmMate(w,globalThis.__SL_CTX)}
function pmCredit(r){return globalThis.__SL_MODES.pmCredit(r,globalThis.__SL_CTX)}
function pickXI(pos,w){return globalThis.__SL_MODES.pickXI(pos,w,globalThis.__SL_CTX)}
function oppName(i){return globalThis.__SL_MODES.oppName(i,globalThis.__SL_CTX)}
function ambShot(p,t){return globalThis.__SL_MODES.ambShot(p,t,globalThis.__SL_CTX)}
function chanceResult(ours,goal,big){return globalThis.__SL_MODES.chanceResult(ours,goal,big,globalThis.__SL_CTX)}
function matchNoise(dm){return globalThis.__SL_MODES.matchNoise(dm,globalThis.__SL_CTX)}
function sendOff(a){return globalThis.__SL_MODES.sendOff(a,globalThis.__SL_CTX)}
function drainEnergy(dm){return globalThis.__SL_MODES.drainEnergy(dm,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (amb core sim)',
  'function ambNames(){',
  'let AMBR=null;',
  `function ambNames(){return globalThis.__SL_MODES.ambNames(globalThis.__SL_CTX)}
function setupAmb(k0,k1,kt){return globalThis.__SL_MODES.setupAmb(k0,k1,kt,globalThis.__SL_CTX)}
function ambPass(own,m,lob){return globalThis.__SL_MODES.ambPass(own,m,lob,globalThis.__SL_CTX)}
function ambGive(p,x,y){return globalThis.__SL_MODES.ambGive(p,x,y,globalThis.__SL_CTX)}
function updAmb(dt){return globalThis.__SL_MODES.updAmb(dt,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (ambFat & ambOv)',
  'function ambFat(p){',
  'function ambTackleWin(p,own){',
  `function ambFat(p){return globalThis.__SL_MODES.ambFat(p,globalThis.__SL_CTX)}
function ambOv(p){return globalThis.__SL_MODES.ambOv(p,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (ambSlide & ambDive)',
  'function ambSlide(p,dt){',
  'function sfxQ(k){return globalThis.__SL_AUDIO',
  `function ambSlide(p,dt){return globalThis.__SL_MODES.ambSlide(p,dt,globalThis.__SL_CTX)}
function ambDive(p){return globalThis.__SL_MODES.ambDive(p,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (amb timeline)',
  'const longOn=()=>',
  'function evGoal(t){',
  `const longOn=()=>globalThis.__SL_MODES.longOn(globalThis.__SL_CTX);
function mnNow(){return globalThis.__SL_MODES.mnNow(globalThis.__SL_CTX)}
function tlAdd(t,me){return globalThis.__SL_MODES.tlAdd(t,me,globalThis.__SL_CTX)}
function myAdd(k){return globalThis.__SL_MODES.myAdd(k,globalThis.__SL_CTX)}\n`,
  false
);

replaceBlock(
  'Fase 6 (amb simTick & etStart)',
  'function ambAttack(t,goal){',
  'const MO_CHASE=globalThis.__SL_AI.MO_CHASE',
  `function ambAttack(t,goal){return globalThis.__SL_MODES.ambAttack(t,goal,globalThis.__SL_CTX)}
function ambScrTick(){return globalThis.__SL_MODES.ambScrTick(globalThis.__SL_CTX)}
function simTick(rdt){return globalThis.__SL_MODES.simTick(rdt,globalThis.__SL_CTX)}
function gkSimP(){return globalThis.__SL_MODES.gkSimP(globalThis.__SL_CTX)}
function koTied(){return globalThis.__SL_MODES.koTied(globalThis.__SL_CTX)}
function gkNoFreeGoals(ev){return globalThis.__SL_MODES.gkNoFreeGoals(ev,globalThis.__SL_CTX)}
function etStart(){return globalThis.__SL_MODES.etStart(globalThis.__SL_CTX)}\n`,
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
  get CX(){return CX},get CY(){return CY},
  get AIST(){return AIST},set AIST(v){AIST=v},
  get IMP(){return IMP},set IMP(v){IMP=v},
  get FLASH(){return FLASH},set FLASH(v){FLASH=v},
  get TOT(){return TOT},set TOT(v){TOT=v},
  get DRL(){return DRL},set DRL(v){DRL=v},
  get PD(){return PD},set PD(v){PD=v},
  get NETS(){return NETS},set NETS(v){NETS=v},
  get NETY(){return NETY},set NETY(v){NETY=v},
  get NETZ(){return NETZ},set NETZ(v){NETZ=v},
  get NETG(){return NETG},set NETG(v){NETG=v},
  get TFL(){return TFL},get TFX(){return TFX},get TFH(){return TFH},set TFH(v){TFH=v},
  get AMBR(){return AMBR},set AMBR(v){AMBR=v},
  get FTMIN(){return FTMIN},set FTMIN(v){FTMIN=v},
  get FTWANT(){return FTWANT},set FTWANT(v){FTWANT=v},
  get GP(){return GP},
  get RPLY(){return RPLY},get SKIN(){return SKIN},get HAIR(){return HAIR},get TX(){return TX},get DEMO(){return DEMO},get VIBM(){return VIBM},
  get BK_UC(){return BK_UC},get BK_SW(){return BK_SW},get KFH(){return KFH},get KFB(){return KFB},get DLB(){return DLB},
  get CEL_BASE(){return CEL_BASE},get CEL_PACK(){return CEL_PACK},get CEL_RENT(){return CEL_RENT},set CEL_RENT(v){CEL_RENT=v},
  $,LQ,rand,ri,rr,rn,pick,clamp,hyp,toU,fromU,phys,
  T,esc,auResume,sfx,sfxQ,vib,save,saveMeta,fa,toast,openDeck,closeDeckQuiet,setBar,banner,money,rate,
  cpos,P3,vecToWorld,snowHalo,mAim,stat,canKick,mateHas,callBall,passTarget,bestPass,passMe,kickHead,kickMe,xhFire,setHint,simPath,kickParams,headParams,
  doFeint,doSlide,pressCall,
  ftCharge,ftRelease,ftPass,ftTackle,ftSwitch,ftDribble,ftShoot,ftCtlDeck,ftKeysDeck,ftPadDeck,
  phBadge,fanCap,faRole,setObj,mgrApplyBuilds,isMgr,mgrMatch,playsMoments,inCity,hwDate,OVR,flag,cmp,bonds,clubName,crestUrl,psoSum,
  lineup,slotList,sname,pfit,fmStr,morStr,skHTML,bench,doSub,ambForm,regenGoals,feedDeck,optionsDeck,welcomeDeck,openPause,bondCard,speedCycle,benchDeck,updSB,effMod,ratingsHTML,createMatch,
  finishMatch,startMoment,tifoGoal,ambOv,ambGive,ambPass,ambShot,setupAmb,tlAdd,setActivePlayer,skList,genSkills,genSta,autoXI,crowdRoar,crowdTo,setSound,faOffLine,faOffCheck,
  hash,shotVel,newBall,myNum,myLook,wxSpd,statRaw,morF,musShot,dLv,setDrl,fbase,wkMatch,idolHere,bikeTick,bikeFoot,injStart,ctryTick,ctryReach,demoTick,demoEnd,lesTick,lesEnd,lesGkM,lesHint,injTick,trialStep,endTrial,endTraining,gkTrialNext,gsKeep,toastShot,durSpd,setPieceCam,camZ,joySeen,joyTick,dribHint,btnHelpDeck,joyHelpDeck,toGround,emo,kfBall,refKit,woEnd,tifoEnd,club,NCL,kitClub,applyDecision,chanceEvents,decisionDeck,pauseDeck,realXI,pname,psoStart,psoAfterKick,smp,smpAny,feed,updAct,setCtrl,
  faAdv,faAim,faZ,faReach,faHdr,faHeader,faDead,faLive,faBlock,faCorner,faFoul,faFk,faWall,faFF,faThrough,faCross,faVolley,
  ambApplyReds,ambBrain,ambIcpt,ambMark,ambOffside,ambRestart,ambSlide,ambSupport,ambTackleMiss,ambTackleWin,evGoal,pickMo,
  mk,mateNum,randLook,moveTo,defSpd,mateSpd,planGK,endMo,goalScored,release,kickCross,kickShot,moFat,staMax,fireChance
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