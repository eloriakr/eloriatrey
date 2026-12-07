import { VILLA } from "../lib/config.js";
import { periodesIndisponibles } from "../lib/reservations.js";

// GET /api/disponibilites — tarifs publics + périodes déjà prises
export async function GET() {
  const periodes = await periodesIndisponibles();
  return Response.json(
    {
      tarifs: {
        prix24h: VILLA.prix24h,
        prix48h: VILLA.prix48h,
        prixNuitSurMesure: VILLA.prixNuitSurMesure,
        heureArrivee: VILLA.heureArrivee,
        heureDepart: VILLA.heureDepart,
        fraisMenage: VILLA.fraisMenage,
        taxeSejourParAdulteParNuit: VILLA.taxeSejourParAdulteParNuit,
        nuitsMin: VILLA.nuitsMin,
        nuitsMax: VILLA.nuitsMax,
        voyageursMax: VILLA.voyageursMax,
        voyageursInclus: VILLA.voyageursInclus,
        cautionAuDela: VILLA.cautionAuDela,
        delaiMinJours: VILLA.delaiMinJours,
      },
      periodesIndisponibles: periodes,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

