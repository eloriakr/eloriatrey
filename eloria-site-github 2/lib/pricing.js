import { VILLA } from "./config.js";

const JOUR = 24 * 60 * 60 * 1000;

export function parseDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T00:00:00Z");
  return isNaN(d) ? null : d;
}

export function nuitsEntre(arrivee, depart) {
  return Math.round((depart - arrivee) / JOUR);
}

// Deux séjours se chevauchent ? Chaque séjour occupe les jours d'arrivée à départ inclus
// (clés remises à 11 h, départ à 11 h : on ne peut pas arriver le jour où d'autres partent).
export function chevauche(a, b) {
  return a.debut <= b.fin && b.debut <= a.fin;
}

// 24 h = prix24h · 48 h = prix48h · 3 nuits et plus = prixNuitSurMesure par nuit
export function prixHebergement(nuits) {
  if (nuits === 1) return VILLA.prix24h;
  if (nuits === 2) return VILLA.prix48h;
  return nuits * VILLA.prixNuitSurMesure;
}

export function calculerDevis({ arrivee, depart, adultes, voyageurs = adultes }) {
  const a = parseDate(arrivee);
  const d = parseDate(depart);
  if (!a || !d) throw new Error("Dates invalides.");

  const nuits = nuitsEntre(a, d);
  if (nuits < VILLA.nuitsMin) throw new Error(`Séjour minimum : ${VILLA.nuitsMin} nuits.`);
  if (nuits > VILLA.nuitsMax) throw new Error(`Séjour maximum : ${VILLA.nuitsMax} nuits.`);

  const aujourdHui = new Date();
  aujourdHui.setUTCHours(0, 0, 0, 0);
  if ((a - aujourdHui) / JOUR < VILLA.delaiMinJours) {
    throw new Error("La date d'arrivée est trop proche ou déjà passée.");
  }

  const hebergement = prixHebergement(nuits);

  const taxe = Math.round(VILLA.taxeSejourParAdulteParNuit * adultes * nuits * 100) / 100;
  const caution = voyageurs > VILLA.voyageursInclus ? VILLA.cautionAuDela : 0;
  const total = hebergement + VILLA.fraisMenage + taxe + caution;

  return { nuits, hebergement, menage: VILLA.fraisMenage, taxe, caution, total };
}
