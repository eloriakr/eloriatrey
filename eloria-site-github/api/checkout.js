import Stripe from "stripe";
import { VILLA } from "../lib/config.js";
import { calculerDevis, chevauche } from "../lib/pricing.js";
import { periodesIndisponibles } from "../lib/reservations.js";

const erreur = (message, status = 400) => Response.json({ erreur: message }, { status });

// Traductions anglaises des messages d'erreur (version anglaise du site)
const EN = {
  "Méthode non autorisée": "Method not allowed",
  "Requête invalide.": "Invalid request.",
  "Merci d'indiquer votre nom.": "Please enter your name.",
  "Adresse e-mail invalide.": "Invalid email address.",
  "Indiquez le nombre de personnes.": "Please enter the number of guests.",
  "Dates invalides.": "Invalid dates.",
  "La date d'arrivée est trop proche ou déjà passée.": "The arrival date is too close or already past.",
  "Ces dates ne sont plus disponibles. Merci d'en choisir d'autres.": "These dates are no longer available. Please choose other dates.",
  "Impossible de créer le paiement. Réessayez dans un instant.": "Unable to create the payment. Please try again in a moment.",
};
const traduire = (msg, langue) => {
  if (langue !== "en") return msg;
  if (EN[msg]) return EN[msg];
  let m;
  if ((m = msg.match(/^Maximum (\d+) personnes par réservation\.$/))) return `Maximum ${m[1]} guests per booking.`;
  if ((m = msg.match(/^Séjour minimum : (\d+) nuits\.$/))) return `Minimum stay: ${m[1]} nights.`;
  if ((m = msg.match(/^Séjour maximum : (\d+) nuits\.$/))) return `Maximum stay: ${m[1]} nights.`;
  return msg;
};
const cents = (euros) => Math.round(euros * 100);
const fr = (iso, en = false) => new Date(iso + "T00:00:00Z").toLocaleDateString(en ? "en-GB" : "fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

// POST /api/checkout — vérifie les dates, recalcule le prix côté serveur
// et crée une session de paiement Stripe Checkout.
export async function POST(req) {
  let langue = "fr";
  const reponse = await traiter(req, (l) => { langue = l; });
  if (reponse.status >= 400) {
    const { erreur: msg } = await reponse.clone().json();
    return erreur(traduire(msg, langue), reponse.status);
  }
  return reponse;
}

async function traiter(req, definirLangue) {
  if (req.method !== "POST") return erreur("Méthode non autorisée", 405);
  if (!process.env.STRIPE_SECRET_KEY) return erreur("Paiement non configuré (STRIPE_SECRET_KEY manquante).", 500);

  let body;
  try { body = await req.json(); } catch { return erreur("Requête invalide."); }
  const en = body.langue === "en";
  definirLangue(en ? "en" : "fr");

  const { arrivee, depart, nom, email, telephone = "", message = "", evenement = "" } = body;
  const decoration = body.decoration === true || body.decoration === "oui";
  const personnes = parseInt(body.personnes, 10) || 0;

  if (!nom || String(nom).trim().length < 2) return erreur("Merci d'indiquer votre nom.");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return erreur("Adresse e-mail invalide.");
  if (personnes < 1) return erreur("Indiquez le nombre de personnes.");
  if (personnes > VILLA.voyageursMax) return erreur(`Maximum ${VILLA.voyageursMax} personnes par réservation.`);

  let devis;
  try { devis = calculerDevis({ arrivee, depart, adultes: personnes, voyageurs: personnes }); } catch (e) { return erreur(e.message); }

  const prises = await periodesIndisponibles();
  if (prises.some((p) => chevauche({ debut: arrivee, fin: depart }, p))) {
    return erreur("Ces dates ne sont plus disponibles. Merci d'en choisir d'autres.", 409);
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const origine = new URL(req.url).origin;

  const lignes = [
    {
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: cents(devis.hebergement),
        product_data: {
          name: `${VILLA.nom} — ${devis.nuits === 1 ? "24 h" : devis.nuits === 2 ? "48 h" : en ? `${devis.nuits} nights (tailor-made)` : `${devis.nuits} nuits (sur mesure)`}`,
          description: en
            ? `From ${fr(arrivee, true)}, 11 am, to ${fr(depart, true)}, 11 am · ${personnes} guest(s)${decoration ? " · decoration included" : ""} · cleaning and breakage insurance included`
            : `Du ${fr(arrivee)} ${VILLA.heureArrivee} au ${fr(depart)} ${VILLA.heureDepart} · ${personnes} personne(s)${decoration ? " · décoration incluse" : ""} · ménage et assurance casse inclus`,
        },
      },
    },
  ];
  if (devis.menage > 0) {
    lignes.push({ quantity: 1, price_data: { currency: "eur", unit_amount: cents(devis.menage), product_data: { name: en ? "Cleaning fee" : "Frais de ménage" } } });
  }
  if (devis.taxe > 0) {
    lignes.push({ quantity: 1, price_data: { currency: "eur", unit_amount: cents(devis.taxe), product_data: { name: en ? "Tourist tax" : "Taxe de séjour" } } });
  }

  if (devis.caution > 0) {
    lignes.push({ quantity: 1, price_data: { currency: "eur", unit_amount: cents(devis.caution), product_data: {
      name: en ? `Deposit (group of more than ${VILLA.voyageursInclus} guests)` : "Caution (groupe de plus de " + VILLA.voyageursInclus + " personnes)",
      description: en ? "Refunded after your stay if no damage is found" : "Remboursée après le séjour si aucun dégât n'est constaté",
    } } });
  }

  const metadata = {
    villa: VILLA.id,
    arrivee, depart,
    nom: String(nom).slice(0, 200),
    email: String(email).slice(0, 200),
    telephone: String(telephone).slice(0, 50),
    personnes: String(personnes),
    evenement: String(evenement).slice(0, 100),
    decoration: decoration ? "oui" : "non",
    langue: en ? "en" : "fr",
    message: String(message).slice(0, 450),
    caution: String(devis.caution),
    total: String(devis.total),
  };

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: en ? "en" : "fr",
      customer_email: email,
      line_items: lignes,
      metadata,
      payment_intent_data: { metadata, description: `Réservation ${VILLA.nom} ${arrivee} → ${depart}` },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // la session expire après 30 min
      success_url: `${origine}${en ? "/en" : ""}/merci.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origine}${en ? "/en/" : "/"}#reserver`,
    });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error(e);
    return erreur("Impossible de créer le paiement. Réessayez dans un instant.", 500);
  }
}

