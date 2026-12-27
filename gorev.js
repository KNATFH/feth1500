// Görev panosu: her 3 saatte bir 9 görevden rasgele 3 tanesi.
// Dönem başına 1 görev silinip yerine başkası alınabilir.
// Ödülü ve dönem başına 3 sınırını sunucu denetler; ilerleme bu cihazda sayılır.
"use strict";

const Gorev = (() => {
  // ad, hedef, resim, (varsa) göreve götüren kısayol
  const LISTE = {
    oyna: [600, () => Cizim.birlik(0)],
    ac: [20, () => Cizim.kasa()],
    onlu: [3, () => Cizim.birlik(1)],
    profil: [1, () => simge("ik-profil"), () => dar.matches ? sekmeAc("profil") : profilDuzenle()],
    bak: [1, () => simge("ik-lider"), () => sekmeAc("lider")],
    harita: [20, () => simge("ik-dunya"), () => al("haritaAc").click()],
    toplu: [1, () => Cizim.kasa()],
    kadim: [1, () => Cizim.kucuk(5, 0)],
    golge: [1, () => Cizim.kucuk(6, 0)]
  };
  const simge = id => `<svg class="cizim" viewBox="0 0 24 24"><use href="#${id}"/></svg>`;
  let kayit = null, gorevler = [], alan = -1, sonTik = 0, cizilen = [];

  // Aynı oyuncuya aynı dönemde her cihazda aynı üç görev çıkar; dördüncüsü silinenin yerine gelir
  function sec(uid, gun) {
    let h = 2166136261;
    const zar = () => { // FNV + xorshift
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
    for (const c of uid + ":" + gun) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = h || 1;
    zar(); zar();
    const adlar = Object.keys(LISTE);
    return Array.from({length: 4}, () => adlar.splice(Math.floor(zar() * adlar.length), 1)[0]);
  }
  function gorevKur() {
    const l = sec(kayit.uid, kayit.gun), yedek = l.pop();
    if (kayit.sil >= 0) l[kayit.sil] = yedek;
    gorevler = l;
    cizilen = [];
  }
  // Dönem ya da hesap değiştiyse yeni görevler
  function hazirla() {
    const k = window.Bulut && Bulut.kisi();
    if (!k || !Kayit.hazir()) return false;
    const gun = gorevNo(Kayit.simdi());
    if (kayit && kayit.uid === k.uid && kayit.gun === gun) return true;
    kayit = null;
    try { kayit = JSON.parse(localStorage.getItem("fetihGorev")); } catch (e) {}
    if (!kayit || kayit.uid !== k.uid || kayit.gun !== gun || !kayit.say) kayit = {uid: k.uid, gun, say: {}};
    gorevKur();
    return true;
  }
  const sakla = () => { try { localStorage.setItem("fetihGorev", JSON.stringify(kayit)); } catch (e) {} };
  const bitti = ad => (kayit.say[ad] || 0) >= LISTE[ad][0];

  // Oyunda bir şey yapıldı. Duyurusu ciz() ile gelir: kasa dönerken belli olmaz
  function olay(ad, n = 1) {
    if (!hazirla() || !gorevler.includes(ad) || bitti(ad)) return;
    kayit.say[ad] = Math.min(LISTE[ad][0], (kayit.say[ad] || 0) + n);
    if (bitti(ad)) (kayit.duyur = kayit.duyur || []).push(ad);
    sakla();
  }
  function tik() {
    const t = performance.now(), sn = (t - sonTik) / 1000;
    sonTik = t;
    if (document.hidden || sn > 5) return;
    olay("oyna", sn);
    if (al("haritaTam").open) olay("harita", sn);
  }

  const sayac = ad => {
    const n = kayit.say[ad] || 0, h = LISTE[ad][0];
    return ad === "oyna" ? m.gorevDk(Math.floor(n / 60), h / 60) : ad === "harita" ? m.gorevSn(Math.floor(n), h) : `${n}/${h}`;
  };
  function ciz() {
    if (!hazirla()) return;
    const alinan = Bulut.alinan(kayit.gun);
    al("gorevSayi").textContent = `${alinan.length}/3`;
    const kalan = sureYaz(((kayit.gun + 1) * GOREV_MS - Kayit.simdi()) / 1000);
    al("gorevSure").textContent = dar.matches ? "⏳ " + kalan : m.gorevKalan(kalan);
    al("gorevOdul").textContent = m.gorevHer(m.gorevOdul(ODUL_KASA, paraYaz(gelir(o) * ODUL_SN)));
    if (kayit.duyur && kayit.duyur.length) {
      bildir(m.gorevBitti(m.gorev[kayit.duyur.shift()]));
      sakla();
    }
    gorevler.forEach((ad, i) => {
      const tamam = bitti(ad), aldi = alinan.includes(i), yuzde = Math.floor(Math.min(1, (kayit.say[ad] || 0) / LISTE[ad][0]) * 50) * 2;
      const anahtar = [dil, ad, tamam, aldi, alan === i, yuzde, sayac(ad), kayit.sil >= 0].join();
      if (cizilen[i] === anahtar) return;
      cizilen[i] = anahtar;
      const li = al("gorevler").children[i];
      li.className = "kagit" + (aldi ? " alindi" : tamam ? " tamam" : "");
      li.innerHTML = `<span class="kagitResim">${LISTE[ad][1]()}</span><b>${m.gorev[ad]}</b>
        ${aldi ? `<em>${m.gorevAlindi}</em>` : tamam
          ? `<button type="button" data-al="${i}"${alan === i ? " disabled" : ""}>${alan === i ? "…" : m.gorevAl}</button>`
          : `<span class="kagitAlt"><span class="bar"><i style="width:${yuzde}%"></i></span><small>${sayac(ad)}</small>${LISTE[ad][2] ? `<button type="button" class="git" data-git="${ad}">${m.gorevGit}</button>` : ""}</span>`}${aldi || tamam || kayit.sil >= 0 ? ""
        : `<button type="button" class="gorevSil" data-sil="${i}" aria-label="${m.gorevSil}" title="${m.gorevSil}">✕</button>`}`;
    });
  }
  al("gorevler").onclick = async e => {
    const d = e.target.closest("button");
    if (!d || duruyor || !o) return;
    if (d.dataset.git) return LISTE[d.dataset.git][2]();
    if (alan >= 0) return;
    if (d.dataset.sil) {
      const i = Number(d.dataset.sil);
      if (!confirm(m.gorevSilSor(m.gorev[gorevler[i]])) || !hazirla() || kayit.sil >= 0) return;
      kayit.sil = i;
      gorevKur();
      sakla();
      bildir(m.gorevSilindi(m.gorev[gorevler[i]]));
      return ciz();
    }
    // Ödül kasaları envantere sığmıyorsa boşa gitmesin
    if (Kayit.canli().kasa + ODUL_KASA > EN_COK_KASA) return bildir(m.gorevYer(ODUL_KASA));
    alan = Number(d.dataset.al);
    ciz();
    try {
      const altin = await Bulut.odulAl(kayit.gun, alan);
      alan = -1;
      guncelle();
      kutla({baslik: m.gorevOdulBaslik, alt: m.gorevOdul(ODUL_KASA, altin >= 1 ? paraYaz(altin) : ""), resimler: [Cizim.kasa(), Cizim.kasa(), Cizim.kasa()]});
    } catch (h) {
      alan = -1;
      if (!atildi) bildir(m.kayitHata);
      if (o) ciz();
    }
  };
  return {olay, tik, ciz, bekleyen: () => hazirla() ? gorevler.filter((ad, i) => bitti(ad) && !Bulut.alinan(kayit.gun).includes(i)).length : 0};
})();
