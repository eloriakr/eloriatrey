import Stripe from "stripe";
import { VILLA } from "./config.js";
import { lireBlocages } from "./calendrier.js";

// Réservations payées en ligne, lues dans Stripe (affichées sur la page /admin.html,
// pour information). Les paiements remboursés en entier ne sont pas affichés.
export async function reservationsPayees() {
  if (!process.env.STRIPE_SECRET_KEY) return [];
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const depuis = Math.floor(Date.now() / 1000) - 2 * 365 * 24 * 60 * 60; // 2 dernières années
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const liste = [];
  const sessions = stripe.checkout.sessions.list({
    status: "complete",
    created: { gte: depuis },
    limit: 100,
    expand: ["data.payment_intent.latest_charge"],
  });
  for await (const s of sessions) {
    const m = s.metadata || {};
    if (s.payment_status !== "paid" || !m.arrivee || !m.depart) continue;
    if (m.villa !== VILLA.id) continue; // réservation d'une autre villa du même compte Stripe
    if (m.depart < aujourdHui) continue; // séjour terminé
    const charge = s.payment_intent && s.payment_intent.latest_charge;
    if (charge && charge.refunded) continue; // remboursé en entier = annulé
    liste.push({ debut: m.arrivee, fin: m.depart, nom: m.nom || "", personnes: m.personnes || "" });
  }
  return liste;
}

// Dates indisponibles sur le site : uniquement celles que VOUS bloquez
// (page /admin.html, et éventuellement datesBloquees dans config.js).
// Un paiement ne bloque rien tout seul : c'est vous qui bloquez les dates.
export async function periodesIndisponibles() {
  const periodes = VILLA.datesBloquees.map((p) => ({ debut: p.debut, fin: p.fin }));
  try {
    periodes.push(...(await lireBlocages()));
  } catch (e) {
    console.error("Lecture des dates bloquées impossible :", e.message);
  }
  return periodes;
}
