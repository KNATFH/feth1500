// Altın Saat: her tam saatin ilk 10 dakikasında oyunda olan 3 kat altın ve Diamond kazanır.
// Kazancı Kayit hesaplar, firestore.rules altinSaatAdimi denetler; burası yalnız gösterir.
"use strict";

const Saat = (() => {
  const kutu = al("altinSaat");
  let acik = null, kutlanacak = false;
  const dkSn = ms => {
    const sn = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(sn / 60) + ":" + String(sn % 60).padStart(2, "0");
  };
  function tik() {
    if (!o || duruyor || atildi || !Kayit.hazir() || document.hidden) return;
    const gecen = Kayit.simdi() % SAAT_MS, simdi = gecen < ALTIN_SAAT_MS;
    if (simdi !== acik) {
      kutlanacak = simdi;
      acik = simdi;
      document.body.classList.toggle("altinSaatte", simdi);
      ciz(); // kazanç yazısı hemen 3 katına çıksın ya da geri dönsün
    }
    const odul = elmasVar(o) ? m.saatElmas(ALTIN_SAAT_KAT) : m.saatAltin(ALTIN_SAAT_KAT);
    kutu.hidden = false;
    yaziKoy(al("altinSaatAd"), simdi ? odul : m.altinSaat);
    yaziKoy(al("altinSaatNot"), simdi ? m.altinSaat : odul);
    yaziKoy(al("altinSaatSure"), dkSn((simdi ? ALTIN_SAAT_MS : SAAT_MS) - gecen));
    al("altinSaatDolu").style.transform = `scaleX(${simdi ? (1 - gecen / ALTIN_SAAT_MS).toFixed(3) : 0})`;
    // Başladığını bir kez büyükçe söyler; açık pencerenin üstüne çıkmaz
    if (!kutlanacak || donen || Sans.donuyor() || document.querySelector("dialog[open]")) return;
    kutlanacak = false;
    const altin = '<svg class="ik"><use href="#ik-altin"/></svg>', elmas = '<svg class="ik"><use href="#ik-elmas"/></svg>';
    kutla({baslik: m.altinSaat, alt: odul, resimler: Array.from({length: 8}, (_, i) => elmasVar(o) && i % 2 ? elmas : altin)});
  }
  return {tik, acik: () => !!acik};
})();
