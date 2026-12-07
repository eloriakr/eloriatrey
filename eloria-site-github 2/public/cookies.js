// Bandeau cookies — conforme aux recommandations de la CNIL :
// les services tiers (polices Google Fonts, carte OpenStreetMap) ne se chargent qu'après accord.
// Le choix est mémorisé 6 mois. Lien « Gérer les cookies » pour le modifier.
(() => {
  const CLE = "eloria-cookies";
  const DUREE = 182 * 86400000; // 6 mois

  const lire = () => {
    try {
      const c = JSON.parse(localStorage.getItem(CLE));
      return c && Date.now() - c.date < DUREE ? c.choix : null;
    } catch { return null; }
  };
  const ecrire = (choix) => {
    try { localStorage.setItem(CLE, JSON.stringify({ choix, date: Date.now() })); } catch {}
  };

  function activerServices() {
    if (!document.getElementById("polices-google")) {
      const l = document.createElement("link");
      l.id = "polices-google";
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap";
      document.head.appendChild(l);
    }
    document.querySelectorAll("iframe[data-src]").forEach((f) => { f.src = f.dataset.src; f.removeAttribute("data-src"); });
    document.querySelectorAll(".carte-bloquee").forEach((b) => b.remove());
  }

  // Bouton « Afficher la carte » quand les cookies sont refusés
  document.querySelectorAll(".carte-bloquee button").forEach((b) => b.addEventListener("click", () => {
    const f = b.closest(".carte-bloc").querySelector("iframe[data-src]");
    if (f) { f.src = f.dataset.src; f.removeAttribute("data-src"); }
    b.closest(".carte-bloquee").remove();
  }));

  const bandeau = document.createElement("div");
  bandeau.className = "cookies";
  bandeau.setAttribute("role", "dialog");
  bandeau.hidden = true;
  const EN = document.documentElement.lang === "en";
  bandeau.setAttribute("aria-label", EN ? "Cookie settings" : "Gestion des cookies");
  bandeau.innerHTML = EN ? `
    <p><strong>🍪 Cookies</strong><br>
    This website uses no advertising or analytics cookies. With your consent, it loads external services:
    Google Fonts and the OpenStreetMap map, which may receive your IP address.
    <a href="conditions.html#cookies">Learn more</a></p>
    <div class="cookies-boutons">
      <button type="button" data-choix="refuse">Reject all</button>
      <button type="button" data-choix="accepte">Accept all</button>
    </div>` : `
    <p><strong>🍪 Cookies</strong><br>
    Ce site n'utilise aucun cookie publicitaire ni de mesure d'audience. Avec votre accord, il charge des services
    externes : les polices d'écriture Google Fonts et la carte OpenStreetMap, qui peuvent recevoir votre adresse IP.
    <a href="conditions.html#cookies">En savoir plus</a></p>
    <div class="cookies-boutons">
      <button type="button" data-choix="refuse">Tout refuser</button>
      <button type="button" data-choix="accepte">Tout accepter</button>
    </div>`;
  document.body.appendChild(bandeau);

  bandeau.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    ecrire(b.dataset.choix);
    bandeau.hidden = true;
    if (b.dataset.choix === "accepte") activerServices();
  }));

  document.querySelectorAll("[data-gerer-cookies]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    bandeau.hidden = false;
  }));

  const choix = lire();
  if (choix === "accepte") activerServices();
  else if (!choix) bandeau.hidden = false;
})();
