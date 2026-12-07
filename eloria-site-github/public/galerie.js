// Galerie : agrandir les photos en plein écran (clic, flèches du clavier, balayage sur mobile)
(() => {
  const photos = [...document.querySelectorAll(".galerie2 .photo")];
  const v = document.getElementById("visionneuse");
  if (!photos.length || !v) return;
  const img = v.querySelector("img"), legende = v.querySelector("figcaption");
  let i = 0;

  const afficher = (n) => {
    i = (n + photos.length) % photos.length;
    const p = photos[i].querySelector("img");
    img.src = p.dataset.grande;
    img.alt = p.alt;
    legende.textContent = `${p.alt} · ${i + 1} / ${photos.length}`;
  };
  const ouvrir = (n) => { afficher(n); v.hidden = false; document.body.style.overflow = "hidden"; };
  const fermer = () => { v.hidden = true; document.body.style.overflow = ""; };

  photos.forEach((p, n) => p.addEventListener("click", () => ouvrir(n)));
  v.querySelector(".v-fermer").onclick = fermer;
  v.querySelector(".v-prec").onclick = () => afficher(i - 1);
  v.querySelector(".v-suiv").onclick = () => afficher(i + 1);
  v.addEventListener("click", (e) => { if (e.target === v) fermer(); });
  document.addEventListener("keydown", (e) => {
    if (v.hidden) return;
    if (e.key === "Escape") fermer();
    if (e.key === "ArrowLeft") afficher(i - 1);
    if (e.key === "ArrowRight") afficher(i + 1);
  });
  let x0 = null;
  v.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  v.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) afficher(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
