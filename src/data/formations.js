// src/data/formations.js — Formações táticas e pesos por posição (Fase 5)
// Extraído de www/index.html sem alterações de lógica ou pesos.

export const POSW = {
  ST: { sho: 0.4, pac: 0.2, dri: 0.2, pas: 0.2 },
  W: { pac: 0.35, dri: 0.35, sho: 0.15, pas: 0.15 },
  CAM: { pas: 0.4, dri: 0.3, sho: 0.2, pac: 0.1 },
  CM: { pas: 0.45, dri: 0.25, pac: 0.2, sho: 0.1 },
  CB: { pac: 0.3, dri: 0.3, pas: 0.3, sho: 0.1 },
  GK: { dri: 0.25, pac: 0.25, pos: 0.2, pas: 0.15, sho: 0.15 },
};

export const POSN = ['ST', 'W', 'CAM', 'CM', 'GK'];

export const POSNUM = { ST: '9', W: '7', CAM: '10', CM: '8', CB: '4', GK: '1' };

export const MOW = {
  ST: {
    bike: 0.8, build: 6, press: 0.9, edge: 2, break: 1.6, cross: 3,
    corner: 2.2, rebound: 1.6, break2: 1.2, run: 1, pen: 0.5, fk: 0.5, wing: 0.4,
  },
  W: {
    bike: 0.4, build: 6, press: 1.1, wing: 2.4, run: 1.6, cross: 1.6,
    corner: 1.2, break: 1.2, break2: 1.4, edge: 1, rebound: 0.8, fk: 0.5,
  },
  CAM: {
    bike: 0.4, build: 6.5, press: 1.1, run: 2.2, edge: 1.8, fk: 1.3,
    corner: 1.4, cross: 1.2, rebound: 1, break2: 1.4, wing: 0.6, break: 0.8,
  },
  CM: {
    bike: 0.3, build: 6.5, press: 1.6, run: 2.4, edge: 1.4, fk: 1.2,
    corner: 1, cross: 0.8, break2: 1.6, wing: 0.8, rebound: 0.6,
  },
  GK: { save: 3, onev: 1.4, gkcross: 1.3, penk: 0.35 },
};

export const MPOSW = {
  GK: { ref: 0.3, han: 0.2, pos: 0.25, rus: 0.15, kic: 0.1 },
  DF: { def: 0.45, pac: 0.25, pas: 0.15, dri: 0.15, sho: 0 },
  MF: { pas: 0.4, dri: 0.25, def: 0.15, pac: 0.1, sho: 0.1 },
  FW: { sho: 0.4, pac: 0.25, dri: 0.25, pas: 0.1, def: 0 },
};

export const SKN = ['pac', 'sho', 'pas', 'dri', 'def'];
export const SKG = ['ref', 'han', 'pos', 'rus', 'kic'];

export const FORM = [
  ['gk', 0, 34],
  ['d', -16, 9],
  ['d', -17, 25],
  ['d', -17, 43],
  ['d', -16, 59],
  ['m', -3, 17],
  ['m', -5, 34],
  ['m', -3, 51],
  ['f', 10, 12],
  ['f', 12, 34],
  ['f', 10, 56],
];

export const FORMS = {
  '4-4-2': { DF: 4, MF: 4, FW: 2 },
  '4-3-3': { DF: 4, MF: 3, FW: 3 },
  '3-5-2': { DF: 3, MF: 5, FW: 2 },
  '5-3-2': { DF: 5, MF: 3, FW: 2 },
  '4-2-3-1': { DF: 4, MF: 5, FW: 1 },
};

export const MFORM = [
  ['GK', 1],
  ['DF', 4],
  ['MF', 3],
  ['FW', 3],
];
