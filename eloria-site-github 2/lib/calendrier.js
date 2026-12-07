import Stripe from "stripe";

// Dates bloquées par le propriétaire depuis la page /admin.html.
// Elles sont rangées dans votre compte Stripe, dans un produit caché
// « Calendrier du site » (ne le supprimez pas) : pas de base de données à créer.
const ID = "calendrier_eloria"; // un calendrier par villa (même compte Stripe possible)
const CLES = 50;          // Stripe : 50 métadonnées maximum
const TAILLE = 480;       // Stripe : 500 caractères maximum par métadonnée

const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY);
const versIso = (c) => `${c.slice(0, 4)}-${c.slice(4, 6)}-${c.slice(6, 8)}`;
const compact = (iso) => iso.replaceAll("-", "");

export async function lireBlocages() {
  if (!process.env.STRIPE_SECRET_KEY) return [];
  try {
    const p = await stripe().products.retrieve(ID);
    const brut = Object.keys(p.metadata || {})
      .filter((k) => /^p\d+$/.test(k))
      .sort((a, b) => a.slice(1) - b.slice(1))
      .map((k) => p.metadata[k]).join(",");
    return brut.split(",").filter(Boolean).map((x) => {
      const [d, f] = x.split("-");
      return { debut: versIso(d), fin: versIso(f || d) };
    });
  } catch (e) {
    if (e && e.code === "resource_missing") return [];
    throw e;
  }
}

// Transforme une liste de jours ("2027-03-01", …) en périodes continues.
export function joursVersPeriodes(jours) {
  const tries = [...new Set(jours)].filter((j) => /^\d{4}-\d{2}-\d{2}$/.test(j)).sort();
  const periodes = [];
  for (const j of tries) {
    const der = periodes[periodes.length - 1];
    const veille = new Date(Date.parse(j + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
    if (der && der.fin === veille) der.fin = j;
    else periodes.push({ debut: j, fin: j });
  }
  return periodes;
}

export async function enregistrerJoursBloques(jours) {
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const periodes = joursVersPeriodes(jours).filter((p) => p.fin >= aujourdHui); // on oublie le passé
  const morceaux = periodes.map((p) => p.debut === p.fin ? compact(p.debut) : `${compact(p.debut)}-${compact(p.fin)}`);

  const metadata = {};
  let cle = 0, courant = "";
  for (const m of morceaux) {
    if (courant && (courant + "," + m).length > TAILLE) { metadata["p" + cle++] = courant; courant = ""; }
    courant = courant ? courant + "," + m : m;
  }
  if (courant) metadata["p" + cle++] = courant;
  if (cle > CLES) throw new Error("Trop de périodes bloquées.");
  for (let i = cle; i < CLES; i++) metadata["p" + i] = ""; // vide les anciennes valeurs

  const s = stripe();
  try {
    await s.products.update(ID, { metadata });
  } catch (e) {
    if (!(e && e.code === "resource_missing")) throw e;
    const nettoyees = Object.fromEntries(Object.entries(metadata).filter(([, v]) => v));
    await s.products.create({ id: ID, name: "Calendrier Éloria (ne pas supprimer)", active: false, metadata: nettoyees });
  }
  return periodes;
}
