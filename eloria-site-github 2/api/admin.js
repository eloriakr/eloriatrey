import { createHash, timingSafeEqual } from "node:crypto";
import { lireBlocages, enregistrerJoursBloques } from "../lib/calendrier.js";
import { reservationsPayees } from "../lib/reservations.js";

const json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const empreinte = (s) => createHash("sha256").update(String(s)).digest();

function autorise(req) {
  const attendu = process.env.ADMIN_PASSWORD;
  if (!attendu) return "Ajoutez la variable ADMIN_PASSWORD dans Vercel, puis faites Redeploy.";
  const donne = req.headers.get("x-mot-de-passe") || "";
  return timingSafeEqual(empreinte(donne), empreinte(attendu)) ? null : "Mot de passe incorrect.";
}

// GET /api/admin : vos dates bloquées + les réservations payées
export async function GET(req) {
  const refus = autorise(req);
  if (refus) return json({ erreur: refus }, 401);
  try {
    const [bloquees, reservations] = await Promise.all([lireBlocages(), reservationsPayees()]);
    return json({ bloquees, reservations });
  } catch (e) {
    console.error(e);
    return json({ erreur: "Impossible de lire le calendrier (vérifiez STRIPE_SECRET_KEY)." }, 500);
  }
}

// POST /api/admin : { jours: ["2027-03-01", …] } = liste complète de vos jours bloqués
export async function POST(req) {
  const refus = autorise(req);
  if (refus) return json({ erreur: refus }, 401);
  let body;
  try { body = await req.json(); } catch { return json({ erreur: "Requête invalide." }, 400); }
  if (!Array.isArray(body.jours) || body.jours.length > 5000) return json({ erreur: "Requête invalide." }, 400);
  try {
    const bloquees = await enregistrerJoursBloques(body.jours.map(String));
    return json({ bloquees });
  } catch (e) {
    console.error(e);
    return json({ erreur: "Enregistrement impossible. Réessayez." }, 500);
  }
}
