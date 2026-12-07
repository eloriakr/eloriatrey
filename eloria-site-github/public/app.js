(() => {
  const JOUR = 86400000;
  const $ = (id) => document.getElementById(id);
  const iso = (d) => d.toISOString().slice(0, 10);
  const parse = (s) => new Date(s + "T00:00:00Z");
  const ajouterJours = (s, n) => iso(new Date(parse(s).getTime() + n * JOUR));

  // ---------- Textes (français / anglais selon la langue de la page) ----------
  const EN = document.documentElement.lang === "en";
  const LOCALE = EN ? "en-GB" : "fr-FR";
  const T = EN ? {
    f24: "24 hours (1 night on site)", f48: "48 hours (2 nights on site)", fSur: (n) => `Tailor-made (${n} nights on site)`,
    du: (a, b) => `From ${a} to ${b}`, pers: (n) => `${n} guest${n > 1 ? "s" : ""}`,
    sejour: (h, a, b) => `${h}-hour stay: from ${a}, 11 am, to ${b}, 11 am.`,
    indispo: "⚠️ These dates are not available. Open the calendar to choose another date.",
    payer: (t) => `Book and pay ${t}`, redirection: "Redirecting to payment…",
    mois: ["January","February","March","April","May","June","July","August","September","October","November","December"],
    jours: ["Mo","Tu","We","Th","Fr","Sa","Su"], prec: "Previous month", suiv: "Next month",
    selectionnee: "Selected", nuitee: "Night included", indisponible: "Unavailable",
    voir: "See availability", masquer: "Hide availability",
    eDate: "Please choose your arrival date.", eDispo: "These dates are not available. Please choose another arrival date.",
    ePers: "Please enter the number of guests.", eMax: (m) => `Maximum ${m} guests per booking.`,
    eNom: "Please enter your name.", eEmail: "Please enter a valid email address.", eCgv: "Please accept the rental terms.",
    eGen: "Something went wrong. Please try again.",
  } : {
    f24: "24 heures (1 nuit sur place)", f48: "48 heures (2 nuits sur place)", fSur: (n) => `Sur mesure (${n} nuits sur place)`,
    du: (a, b) => `Du ${a} au ${b}`, pers: (n) => `${n} personne${n > 1 ? "s" : ""}`,
    sejour: (h, a, b) => `Séjour de ${h} h : du ${a} 11 h au ${b} 11 h.`,
    indispo: "⚠️ Ces dates ne sont pas disponibles. Ouvrez le calendrier pour choisir une autre date.",
    payer: (t) => `Réserver et payer ${t}`, redirection: "Redirection vers le paiement…",
    mois: ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
    jours: ["Lu","Ma","Me","Je","Ve","Sa","Di"], prec: "Mois précédent", suiv: "Mois suivant",
    selectionnee: "Sélectionnée", nuitee: "Nuitée incluse", indisponible: "Indisponible",
    voir: "Voir les disponibilités", masquer: "Masquer les disponibilités",
    eDate: "Choisissez votre date d'arrivée.", eDispo: "Ces dates ne sont pas disponibles. Choisissez une autre date d'arrivée.",
    ePers: "Indiquez le nombre de personnes.", eMax: (m) => `Maximum ${m} personnes par réservation.`,
    eNom: "Merci d'indiquer votre nom.", eEmail: "Merci d'indiquer une adresse e-mail valide.", eCgv: "Merci d'accepter les conditions de location.",
    eGen: "Une erreur est survenue.",
  };
  const euros = (n) => n.toLocaleString(LOCALE, { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 });
  const dateFR = (s) => parse(s).toLocaleDateString(LOCALE, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

  const form = $("form-resa");
  const dateInput = $("date-arrivee");
  const personnesInput = $("personnes");
  const nuitsInput = $("nuits");
  const calBox = $("calendrier");
  const calBtn = $("cal-toggle");
  const erreur = $("erreur");
  const btn = $("btn-payer");

  // Valeurs par défaut (remplacées par celles du serveur au chargement)
  let tarifs = {
    prix24h: 400, prix48h: 700, prixNuitSurMesure: 300, fraisMenage: 0, taxeSejourParAdulteParNuit: 0,
    nuitsMin: 1, nuitsMax: 28, voyageursMax: 60, voyageursInclus: 30, cautionAuDela: 200,
    delaiMinJours: 1, heureArrivee: "11 h", heureDepart: "11 h",
  };
  let prises = []; // [{debut, fin}] — jours occupés, du jour d'arrivée au jour de départ inclus

  let formule = "24h";
  let nuitsSurMesure = 4;

  const nuitsFormule = () => (formule === "24h" ? 1 : formule === "48h" ? 2 : nuitsSurMesure);
  const libelleFormule = () => {
    const n = nuitsFormule();
    return formule === "24h" ? T.f24 : formule === "48h" ? T.f48 : T.fSur(n);
  };
  const prixHebergement = () => (formule === "24h" ? tarifs.prix24h : formule === "48h" ? tarifs.prix48h : nuitsSurMesure * tarifs.prixNuitSurMesure);

  const premierJour = () => ajouterJours(iso(new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))), tarifs.delaiMinJours);
  const jourPris = (s) => prises.some((p) => p.debut <= s && s <= p.fin);
  // Une arrivée est possible si tous les jours du séjour (arrivée → départ) sont libres
  const arriveePossible = (s, n = nuitsFormule()) => {
    for (let i = 0; i <= n; i++) if (jourPris(ajouterJours(s, i))) return false;
    return true;
  };

  // ---------- Formules ----------
  function choisirFormule(f) {
    formule = f;
    document.querySelectorAll(".formule-opt").forEach((o) => o.classList.toggle("actif", o.dataset.formule === f));
    $("ligne-nuits").hidden = f !== "custom";
    majRecap();
    if (!calBox.hidden) rendreCalendrier();
  }
  document.querySelectorAll(".formule-opt").forEach((o) => o.addEventListener("click", () => choisirFormule(o.dataset.formule)));
  // Les cartes de la section Tarifs présélectionnent la formule
  document.querySelectorAll(".formule[data-f]").forEach((c) => c.addEventListener("click", () => choisirFormule(c.dataset.f)));
  // Les cartes « Occasions » préremplissent formule, type d'événement et décoration
  document.querySelectorAll(".occasion").forEach((c) => c.addEventListener("click", () => {
    if (c.dataset.nuits) { nuitsSurMesure = +c.dataset.nuits; nuitsInput.value = nuitsSurMesure; }
    choisirFormule(c.dataset.formule);
    form.elements.evenement.value = c.dataset.evenement;
    $("decoration").checked = c.dataset.decoration === "oui";
    majRecap();
    form.classList.remove("surbrillance"); void form.offsetWidth; form.classList.add("surbrillance");
  }));

  nuitsInput.addEventListener("input", () => {
    const v = parseInt(nuitsInput.value, 10);
    if (isNaN(v)) return;
    nuitsSurMesure = Math.max(3, Math.min(tarifs.nuitsMax, v));
    majRecap();
    if (!calBox.hidden) rendreCalendrier();
  });
  nuitsInput.addEventListener("change", () => { nuitsInput.value = nuitsSurMesure; });
  document.querySelectorAll(".raccourci").forEach((b) => b.addEventListener("click", () => {
    nuitsInput.value = b.dataset.nuits;
    nuitsInput.dispatchEvent(new Event("input"));
  }));

  [dateInput, personnesInput].forEach((el) => el.addEventListener("input", majRecap));
  $("decoration").addEventListener("change", majRecap);

  // ---------- Calendrier de disponibilités ----------
  const moisNoms = T.mois;
  const auj = new Date();
  let curseur = { annee: auj.getFullYear(), mois: auj.getMonth() };

  function rendreCalendrier() {
    const { annee, mois } = curseur;
    const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7;
    const nbJours = new Date(annee, mois + 1, 0).getDate();
    const choisi = dateInput.value;
    const n = nuitsFormule();
    const min = premierJour();

    let html = `<div class="avail-cal-head"><button type="button" id="cal-prec" aria-label="${T.prec}">‹</button>`
      + `<span>${moisNoms[mois]} ${annee}</span><button type="button" id="cal-suiv" aria-label="${T.suiv}">›</button></div><div class="avail-grid">`;
    for (const j of T.jours) html += `<div class="avail-dow">${j}</div>`;
    for (let i = 0; i < decalage; i++) html += `<div class="avail-day empty"></div>`;
    for (let d = 1; d <= nbJours; d++) {
      const s = `${annee}-${String(mois + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      let cls = "avail-day";
      if (s < min) cls += " past";
      else if (!arriveePossible(s, n)) cls += " booked";
      if (s === choisi) cls += " selected";
      else if (choisi && s > choisi && s <= ajouterJours(choisi, n)) cls += " range-end";
      html += `<div class="${cls}" data-date="${s}">${d}</div>`;
    }
    html += `</div><div class="avail-legend">`
      + `<span><i style="background:var(--vert)"></i>${T.selectionnee}</span>`
      + `<span><i style="background:#dfe7e0;border:1px dashed var(--vert)"></i>${T.nuitee}</span>`
      + `<span><i style="background:#f6e3df"></i>${T.indisponible}</span></div>`;
    calBox.innerHTML = html;

    $("cal-prec").onclick = () => { curseur = mois === 0 ? { annee: annee - 1, mois: 11 } : { annee, mois: mois - 1 }; rendreCalendrier(); };
    $("cal-suiv").onclick = () => { curseur = mois === 11 ? { annee: annee + 1, mois: 0 } : { annee, mois: mois + 1 }; rendreCalendrier(); };
    calBox.querySelectorAll(".avail-day:not(.past):not(.booked):not(.empty)").forEach((c) => c.addEventListener("click", () => {
      dateInput.value = c.dataset.date;
      majRecap();
      rendreCalendrier();
    }));
  }

  calBtn.addEventListener("click", () => {
    const afficher = calBox.hidden;
    calBox.hidden = !afficher;
    calBtn.textContent = afficher ? T.masquer : T.voir;
    if (afficher) {
      if (dateInput.value) { const d = parse(dateInput.value); curseur = { annee: d.getUTCFullYear(), mois: d.getUTCMonth() }; }
      rendreCalendrier();
    }
  });

  // ---------- Récapitulatif ----------
  function devis() {
    const personnes = parseInt(personnesInput.value, 10) || 0;
    const n = nuitsFormule();
    const hebergement = prixHebergement();
    const taxe = Math.round(tarifs.taxeSejourParAdulteParNuit * personnes * n * 100) / 100;
    const caution = personnes > tarifs.voyageursInclus ? tarifs.cautionAuDela : 0;
    return { personnes, n, hebergement, taxe, caution, total: hebergement + tarifs.fraisMenage + taxe + caution };
  }

  function majRecap() {
    const d = devis();
    const arrivee = dateInput.value;
    const depart = arrivee ? ajouterJours(arrivee, d.n) : null;

    $("recap-formule").textContent = libelleFormule();
    $("recap-dates").textContent = arrivee ? T.du(dateFR(arrivee), dateFR(depart)) : "—";
    $("recap-personnes").textContent = d.personnes ? T.pers(d.personnes) : "—";
    $("recap-caution-ligne").hidden = !d.caution;
    $("recap-deco-ligne").hidden = !$("decoration").checked;
    $("recap-caution").textContent = euros(d.caution);
    $("recap-total").textContent = euros(d.total);

    const hint = $("date-hint");
    if (arrivee) {
      hint.hidden = false;
      hint.textContent = T.sejour(d.n * 24, dateFR(arrivee), dateFR(depart));
      if (arrivee < premierJour() || !arriveePossible(arrivee, d.n)) {
        hint.textContent = T.indispo;
        hint.classList.add("alerte");
      } else hint.classList.remove("alerte");
    } else hint.hidden = true;

    btn.textContent = T.payer(euros(d.total));
  }

  // ---------- Envoi ----------
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    erreur.hidden = true;
    const donnees = Object.fromEntries(new FormData(form));
    const d = devis();
    const arrivee = dateInput.value;

    const probleme =
      !arrivee ? T.eDate :
      arrivee < premierJour() || !arriveePossible(arrivee, d.n) ? T.eDispo :
      d.personnes < 1 ? T.ePers :
      d.personnes > tarifs.voyageursMax ? T.eMax(tarifs.voyageursMax) :
      !donnees.nom?.trim() ? T.eNom :
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donnees.email || "") ? T.eEmail :
      !donnees.cgv ? T.eCgv : null;
    if (probleme) { erreur.textContent = probleme; erreur.hidden = false; return; }

    btn.disabled = true;
    const texte = btn.textContent;
    btn.textContent = T.redirection;
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...donnees, decoration: $("decoration").checked, langue: EN ? "en" : "fr", personnes: d.personnes, arrivee, depart: ajouterJours(arrivee, d.n) }),
      });
      const json = await r.json();
      if (!r.ok || !json.url) { const e = new Error(json.erreur || T.eGen); e.status = r.status; throw e; }
      window.location.href = json.url;
    } catch (err) {
      erreur.textContent = err.message;
      erreur.hidden = false;
      btn.disabled = false;
      btn.textContent = texte;
      if (err.status === 409) charger();
    }
  });

  // ---------- Chargement ----------
  async function charger() {
    try {
      const r = await fetch("/api/disponibilites", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const json = await r.json();
      tarifs = { ...tarifs, ...json.tarifs };
      prises = json.periodesIndisponibles;
    } catch {
      console.warn("Disponibilités indisponibles pour le moment.");
    }
    dateInput.min = premierJour();
    personnesInput.max = tarifs.voyageursMax;
    majRecap();
    if (!calBox.hidden) rendreCalendrier();
  }

  majRecap();
  charger();
})();
