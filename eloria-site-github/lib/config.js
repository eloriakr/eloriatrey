// =====================================================================
//  CONFIGURATION DE LA VILLA — c'est le seul fichier à modifier pour
//  les prix, la capacité et les dates bloquées.
//  (Les textes et les photos se modifient dans site/index.html)
// =====================================================================

export const VILLA = {
  nom: "Éloria",
  // Identifiant technique : sépare les réservations de cette villa des autres
  // villas payées sur le même compte Stripe. Ne pas modifier après la mise en ligne.
  id: "eloria",

  // Tarifs en euros (séjours de 11 h à 11 h)
  prix24h: 400,             // 1 nuit (24 h)
  prix48h: 700,             // 2 nuits (48 h)
  prixNuitSurMesure: 300,   // par nuit, à partir de 3 nuits
  fraisMenage: 0,           // ménage inclus dans le prix
  // L'assurance casse est incluse dans le prix.
  heureArrivee: "11 h",
  heureDepart: "11 h",

  // Taxe de séjour : montant par adulte et par nuit.
  // À vérifier auprès de la mairie de Saint-Maur-des-Fossés selon le
  // classement de votre meublé. Mettez 0 pour ne pas la facturer en ligne.
  taxeSejourParAdulteParNuit: 0,

  nuitsMin: 1,
  nuitsMax: 28,
  voyageursInclus: 30,      // jusqu'à 30 personnes : pas de caution
  cautionAuDela: 200,       // au-delà de 30 personnes : caution ajoutée au paiement (remboursable)
  voyageursMax: 60,         // limite absolue acceptée par le formulaire

  // Délai minimum entre la réservation et l'arrivée (en jours)
  delaiMinJours: 1,

  // Périodes que VOUS bloquez à la main (vos séjours, travaux, autres plateformes…)
  // "debut" et "fin" sont inclus : tous les jours de debut à fin sont bloqués.
  // Pour bloquer un seul jour : { debut: "2026-12-31", fin: "2026-12-31" }
  // Exemples (enlevez les // devant une ligne pour l'activer) :
  //   { debut: "2026-12-31", fin: "2026-12-31" },   // bloque le 31 décembre
  //   { debut: "2027-02-10", fin: "2027-02-14" },   // bloque du 10 au 14 février inclus
  datesBloquees: [
  ],
};
