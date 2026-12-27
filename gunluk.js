// Günlük ödül takvimi. Sırayı, 24 saati ve çıkan eşyayı sunucu denetler (firestore.rules).
"use strict";

const Gunluk = (() => {
  const p = al("gunluk");
  let aliyor = false, gosterilen = "", cizilen = "";

  const resim = ([tur]) => tur === "sn" ? '<svg class="ik"><use href="#ik-altin"/></svg>'
    : tur === "kasa" ? Cizim.kasa() : tur === "altin" ? Cizim.altinKasa()
    : Cizim.kucuk(tur === "mitik" ? 8 : 9, 0);
  const renk = ([tur]) => tur === "mitik" ? nadir[8][2] : tur === "sonsuz" ? nadir[9][2] : tur === "altin" ? nadir[4][2] : "";
  const yazi = ([tur, n]) => m.gunlukOdul[tur](n);

  function ciz(g) {
    const hazir = g.kalan <= 0;
    al("gunlukNokta").hidden = !hazir;
    al("gunlukAc").classList.toggle("hazir", hazir);
    if (!p.open) return;
    al("gunlukAl").disabled = !hazir || aliyor || duruyor;
    al("gunlukAl").textContent = hazir ? m.gunlukAl : m.gunlukKalan(sureYaz(g.kalan / 1000));
    const anahtar = [dil, g.sira, hazir].join();
    if (anahtar === cizilen) return;
    cizilen = anahtar;
    al("gunlukListe").innerHTML = GUNLUK.map((x, i) => {
      const r = renk(x);
      return `<li class="${i < g.sira ? "alindi" : i === g.sira ? "bugun" : ""}${r ? " ozel" : ""}"${r ? ` style="--renk:${r}"` : ""}>
        <small>${m.gunlukGun(i + 1)}</small>${resim(x)}<span>${yazi(x)}</span>${i < g.sira ? "<em>✓</em>" : ""}</li>`;
    }).join("");
  }
  function ac() {
    const g = window.Bulut && Bulut.gunluk();
    if (!g || duruyor) return;
    gosterilen = Bulut.kisi().uid + g.sira;
    pencereAc(p, true);
    ciz(g);
  }
  // Ödül hazırsa pencere kendiliğinden bir kez açılır; başka pencerenin üstüne çıkmaz
  function tik() {
    const g = !duruyor && window.Bulut && Bulut.gunluk();
    if (!g || document.hidden) return;
    ciz(g);
    if (g.kalan <= 0 && gosterilen !== Bulut.kisi().uid + g.sira && !document.querySelector("dialog[open]")) ac();
  }
  al("gunlukAc").onclick = ac;
  al("gunlukKapat").onclick = () => p.close();
  al("gunlukAl").onclick = async () => {
    if (aliyor || duruyor) return;
    aliyor = true;
    al("gunlukAl").disabled = true;
    try {
      const s = await Bulut.gunlukAl();
      if (s) {
        const x = GUNLUK[s.sira], esyalar = s.esyalar.map(k => k.split("-").map(Number));
        guncelle();
        p.close();
        kutla({baslik: m.gunluk + " · " + m.gunlukGun(s.sira + 1), renk: renk(x) || undefined,
          alt: esyalar.length ? "+ " + esyalar.map(([i, t]) => m.nadir[i] + " " + m.tur[t]).join(", ")
            : s.tur === "sn" ? m.ekAltin(paraYaz(s.altin)) : "+" + yazi(x),
          resimler: esyalar.length ? esyalar.map(([i, t]) => Cizim.kucuk(i, t)) : [resim(x), resim(x), resim(x)]});
      }
    } catch (e) { if (!atildi) bildir(m.kayitHata); }
    aliyor = false;
  };
  return {tik, ac};
})();
