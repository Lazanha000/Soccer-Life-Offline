// Uscita del portiere nell'1 contro 1 (9 nov 2026, brief di Saverio). Tutti i numeri della meccanica stanno qui.
// Distanze in metri, tempi in secondi, velocita' in m/s. "reale" = tempo vero, non rallentato.
window.GKX_CFG = {
  // quando scatta
  trigDist: 19,        // distanza dell'attaccante dalla linea di porta: rallentatore + ESCI! lampeggiante
  minStart: 12,        // dal vivo: se l'attaccante resta solo piu' vicino di cosi' alla linea, niente uscita (tiro normale col mirino)
  window: 1.1,         // secondi reali per toccare ESCI!
  slowmo: 0.42,        // velocita' del gioco durante l'attesa e durante l'uscita
  noExitShot: 11,      // se non esco, l'attaccante tira da qui (distanza dal centro porta)

  // barra di uscita (v da 0 a 1)
  v0: 0.38,            // valore al primo tocco, appena sotto il verde
  tapPush: 0.12,       // spinta di ogni tocco successivo
  decay: 0.40,         // discesa al secondo senza tocchi...
  decayAcc: 0.12,      // ...piu' questo per ogni secondo passato dall'inizio dell'uscita
  decayClock: 'game',  // quei secondi: 'game' = tempo di gioco (rallentato), 'real' = tempo vero
  osc: 0.22,           // oscillazione casuale: valore tra -osc e +osc al secondo
  oscTmin: 0.18,       // ogni quanto cambia l'oscillazione (secondi reali, estremi)
  oscTmax: 0.38,
  oscSmooth: 8,        // morbidezza con cui l'oscillazione si somma (piu' alto = piu' secco)

  // zona verde
  greenCenter: 0.60,
  greenMin: 0.11,      // larghezza con Uscite = uscMin
  greenMax: 0.26,      // larghezza con Uscite = uscMax
  uscMin: 40,
  uscMax: 99,
  attSpeedNarrow: 0,   // predisposto: quanto restringe il verde un attaccante veloce (0 = niente)
  attQualNarrow: 0,    // predisposto: quanto restringe il verde un attaccante forte (0 = niente)
  diffNarrow: 0,       // predisposto: effetto della difficolta' della carriera (deciso: nessuno)
  greenFloor: 0.04,    // il verde non scende mai sotto questa larghezza

  // movimento
  gkMin: 2.2,          // velocita' del portiere con la barra a 0
  gkMax: 9.5,          // velocita' del portiere con la barra a 1
  attSpeed: 7,         // velocita' dell'attaccante palla al piede
  dribMin: 0.5,        // il pallone si allontana e si riavvicina al piede tra questi due valori
  dribMax: 1.6,
  dribFreq: 1.8,       // tocchi di palla al secondo

  // esito
  contact: 1.7,        // il contatto: portiere a questa distanza dal pallone
  forceDist: 7.5,      // attaccante a questa distanza dalla porta prima del contatto = troppo lento
  animScale: 0.85,     // velocita' delle animazioni di esito
  hitStop: 0.22,       // fermo immagine della palla rubata (secondi reali)
  farPost: 2.7,        // troppo lento: tiro sul palo lontano, a questa distanza dal centro porta
  sideStep: 2.6,       // troppo veloce: spostamento laterale del pallone

  // vibrazioni (millisecondi)
  vibTap: 8,
  vibSteal: [30, 40, 90],
  vibGoal: [120, 60, 120]
};
