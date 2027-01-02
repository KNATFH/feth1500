// Ekran, kayıt ve kasa açma animasyonu.
"use strict";

const al = id => document.getElementById(id);
const yaz = n => n < 1e6 ? Math.floor(n).toLocaleString(m.yerel)
  : n >= 1e15 ? buyukYaz(n) : n.toLocaleString(m.yerel, {notation: "compact", maximumFractionDigits: 2});
// Sıfırları atılmış para ve güç. Küçük sayılar ondalıklı yazılır; fiyat yukarı
// yuvarlanır ki "param yetiyor" görünüp de alınamayan bir şey olmasın.
function kusurat(n, yukari) {
  if (n >= 1000) return yaz(yukari ? Math.ceil(n * (1 - 1e-12)) : n);
  // İlk saniyelerdeki kazanç çok küçük olabilir; sıfırlar kartı taşırmasın
  if (n > 0 && n < 1e-5) return "<" + (1e-5).toLocaleString(m.yerel, {maximumFractionDigits: 5});
  const h = n >= 100 ? 1 : n >= 0.1 || n <= 0 ? 2 : Math.min(7, 1 - Math.floor(Math.log10(n))), k = 10 ** h, pay = n * k;
  return ((yukari ? Math.ceil(pay - 1e-6) : Math.floor(pay + 1e-6)) / k).toLocaleString(m.yerel, {maximumFractionDigits: h});
}
const paraYaz = (n, yukari) => kusurat(n / PARA_BOLEN, yukari);
const gucYaz = n => kusurat(n / GUC_BOLEN);
// Diamond'dan sıfır atılmaz. kazancYaz: altın ve varsa Diamond; kazancSn: sn saniyelik kazanç
const elmasYaz = (n, yukari) => kusurat(n, yukari);
const kazancYaz = k => [k.altin >= 1 && m.ekAltin(paraYaz(k.altin)), k.elmas > 0 && m.ekElmas(elmasYaz(k.elmas))].filter(Boolean).join(" · ");
const kazancSn = sn => ({altin: gelir(o) * sn, elmas: elmasGelir(o) * sn});
// Trilyondan sonrası: katrilyon, kentilyon... en sonunda 1,23e40
const buyukYaz = n => {
  const b = Math.floor(Math.log10(n) / 3 + 1e-9), ad = m.buyuk[b - 5];
  return ad ? (n / 10 ** (3 * b)).toLocaleString(m.yerel, {maximumFractionDigits: 2}) + " " + ad
    : n.toExponential(2).replace("+", "").replace(".", m.yerel === "tr-TR" ? "," : ".");
};
// Yüzdeyi dile göre yazar: 0.001% ya da %0,001
const oran = (y, hane) => m.yuzde(y.toLocaleString(m.yerel,
  {minimumFractionDigits: hane || 0, maximumFractionDigits: 3}));
// Yukarı yuvarlamaz: %100 ancak gerçekten bitince yazar
const yuzdeYaz = y => oran(Math.floor(y * 1000 + 1e-6) / 1000, 3);

let o = null;        // ekrandaki durum; sunucu kaydı ve bekleyen hamlelerden hesaplanır
let duruyor = true;  // sunucuya bağlanana kadar oyun işlemez
let atildi = false;  // başka yerden girildi: bu sayfa artık kayıt yazamaz
function duraklat(d) {
  duruyor = d;
  document.querySelector("main").inert = d;
}
// Bağlanırken görünen ekran; yazi boşsa kapanır
function beklemeEkrani(yazi, yenile) {
  al("bekleme").hidden = !yazi;
  al("beklemeCikis").hidden = true;
  al("bekleme").classList.remove("aski");
  if (!yazi) return;
  duraklat(true);
  al("beklemeYazi").textContent = yazi;
  al("yenile").hidden = !yenile;
}

// Oyunun sahibi hesabı askıya aldı
function askiEkrani(cikilir) {
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  beklemeEkrani(m.askida);
  al("bekleme").classList.add("aski");
  al("beklemeCikis").hidden = !cikilir;
}
al("beklemeCikis").onclick = () => Bulut.askidanCik();

// Sahibinden gelen uyarı: en az 6 saniye ekranda kalır, Tamam deyince okundu sayılır
const UYARI_SN = 6;
let uyariNo = "", uyariOkunan = "", uyariSaati, uyariTamam = null;
function uyariGoster(d, tamam) {
  const p = al("uyari");
  if (!d || d.no === uyariOkunan) {
    uyariNo = "";
    clearInterval(uyariSaati);
    if (p.open) p.close();
    return;
  }
  uyariTamam = tamam;
  if (d.no === uyariNo) return;
  uyariNo = d.no;
  al("uyariBaslik").textContent = d.baslik;
  al("uyariMetin").textContent = d.metin;
  const son = Date.now() + UYARI_SN * 1000;
  const say = () => {
    const kalan = Math.ceil((son - Date.now()) / 1000);
    al("uyariDugme").disabled = kalan > 0;
    al("uyariDugme").textContent = kalan > 0 ? m.uyariBekle(kalan) : m.uyariTamam;
    if (kalan <= 0) clearInterval(uyariSaati);
  };
  clearInterval(uyariSaati);
  uyariSaati = setInterval(say, 200);
  say();
  if (!p.open) p.showModal();
}
al("uyariDugme").onclick = () => {
  const no = uyariNo;
  uyariOkunan = no;
  uyariNo = "";
  al("uyari").close();
  uyariTamam().catch(e => { // yazılamadı: bir sonraki girişte yeniden çıkar
    console.warn("Uyarı yanıtı yazılamadı:", e);
    if (uyariOkunan === no) uyariOkunan = "";
  });
};
al("uyari").addEventListener("cancel", e => e.preventDefault());
// Bazı tarayıcılar ikinci Esc'te yine de kapatır
al("uyari").addEventListener("close", () => { if (uyariNo && !atildi) al("uyari").showModal(); });

const sureYaz = sn => {
  const d = Math.max(1, Math.ceil(sn / 60));
  return m.sure(Math.floor(d / 1440), Math.floor(d / 60) % 24, d % 60);
};
const kisaSure = sn => sn % 60 ? m.saniye(Math.round(sn)) : sureYaz(sn);
// Pencereyi açar; geri tuşu ve (istenirse) boşluğa basmak kapatır
function pencereAc(d, bosluk) {
  if (d.open) return;
  d.showModal();
  d.scrollTop = 0;
  d.addEventListener("close", Gecmis.katman(() => d.open ? d.close() : false), {once: true});
  if (bosluk) d.onclick = e => {
    const k = d.getBoundingClientRect();
    if (e.target === d && (e.clientX < k.left || e.clientX > k.right || e.clientY < k.top || e.clientY > k.bottom)) d.close();
  };
}

// ---------- Eşya kartları ----------
const kart = (i, t, ek = "", alt = "") =>
  `<div class="esya" style="--renk:${nadir[i][2]}">${ek}
  ${Cizim.kucuk(i, t)}
  <b>${m.nadir[i]}</b>${m.tur[t]}${alt}</div>`;
const etki = i => m.etki(oran(nadir[i][4]), oran(nadir[i][5]));
const sans = i => `<small>${m.sans(oran(nadir[i][1]))}</small><small class="etki">${etki(i)}</small>`;
const ultraKart = () => `<div class="ultraSatir ultra ${o.ultra ? "var" : ""}">${Cizim.ultra()}<div><b>Ultra Item</b>
  <small>${o.ultra ? m.senin : m.topla(TOPLAM_ESYA)} · ${m.dusmez}</small>
  <small class="etki">${m.etki(oran(ULTRA_GUC), oran(ULTRA_ALTIN))}</small></div></div>`;

// Envanter, liste ve profilde aynı kutu; adet 0 ise henüz bulunmamış
const esyaKutu = (i, t, adet, alt = "") => `<li class="n${i}${adet ? " var" : ""}" style="--renk:${nadir[i][2]}">${adet ? Cizim.canli(i, t) : Cizim.kucuk(i, t)}
  <span>${m.tur[t]}</span>${adet > 1 ? `<em>${yaz(adet)}x</em>` : ""}${alt}</li>`;

// ---------- Pencereler ----------
const dar = matchMedia("(max-width:1000px)"); // telefon düzeni
// Açık/kapalı pencereler ve gruplar cihazda hatırlanır
let gorunum = {kapali: {}, grup: {}, liste: "canta", adet: 1};
try { gorunum = Object.assign(gorunum, JSON.parse(localStorage.getItem("fetihGorunum"))); } catch (e) {}
function gorunumKaydet() {
  try { localStorage.setItem("fetihGorunum", JSON.stringify(gorunum)); } catch (e) {}
}
let yeniSayisi = 0; // Eşyalar penceresine bakılmadan önce çıkan yeni eşyalar

// Telefonda tüm eşyaların grupları kapalı başlar, liste kısa kalır
const grupAcik = g => gorunum.grup[g] ?? (g[0] === "c" || !dar.matches);
const grupKutu = (g, i, sahip, ic) => `<details class="grup" data-g="${g + i}" style="--renk:${nadir[i][2]}"${grupAcik(g + i) ? " open" : ""}>
  <summary><b>${m.nadir[i]}</b><span>${sahip}/${turSayisi(i)}</span><small>${m.sans(oran(nadir[i][1]))} · <span class="etki">${etki(i)}</span></small></summary>
  <ul>${ic}</ul></details>`;
// Bir nadirliğin her eşyasından en az 2 tane olunca açılan düğme; biriktikçe kaç tane kaldığını yazar
let cevriliyor = -1;
function cevirKutu(i) {
  const n = cevirSayisi(o, i), h = turSayisi(i);
  if (n < h) return `<p class="cevirNot" style="--renk:${nadir[i][2]}">${m.cevirKalan(n, h)}</p>`;
  return `<button type="button" class="cevir" data-cevir="${i}" style="--renk:${nadir[i][2]}"${cevriliyor >= 0 ? " disabled" : ""}>
    <svg class="ik"><use href="#ik-altin"/></svg><b>${m.cevir}<i>${m.cevirHak(cevirHakki(o, i))}</i></b><span>${m.cevirPay(kisaSure(cevirSn(o, i)), kazancYaz(kazancSn(cevirSn(o, i))))}</span></button>`;
}
async function cevir(i) {
  if (duruyor || cevriliyor >= 0 || !cevrilir(Kayit.canli(), i)) return;
  cevriliyor = i;
  cantaCiz();
  const resimler = esyaAdlari(i).map(k => Cizim.kucuk(...k.split("-")));
  try {
    const k = await Bulut.cevir(i);
    cevriliyor = -1;
    guncelle();
    kutla({baslik: m.cevrildi(m.nadir[i], kisaSure(cevirSn(o, i))), alt: kazancYaz(k), resimler, renk: nadir[i][2]});
  } catch (e) {
    cevriliyor = -1;
    if (!atildi) bildir(m.kayitHata);
    if (o) cantaCiz();
  }
}
al("canta").addEventListener("click", e => {
  const d = e.target.closest("[data-cevir]");
  if (d) cevir(Number(d.dataset.cevir));
});

// Yüz eşyalık listeler yalnız ekrandayken ve bir şey değiştiyse yeniden çizilir
let cizilenCanta = "";
function cantaCiz() {
  if (!o) return;
  profilDegisti();
  yaziKoy(al("sayi"), `${Object.values(o.kol).filter(Boolean).length}/${TOPLAM_ESYA}`);
  yaziKoy(al("toplam"), `${o.esya}/${TOPLAM_ESYA + 1}`);
  const anahtar = [dil, cevriliyor, o.ultra, JSON.stringify(o.kol)].join();
  if (anahtar === cizilenCanta || al("p-esya").offsetParent === null) return;
  cizilenCanta = anahtar;
  let canta = "", hepsi = "";
  for (let i = nadir.length - 1; i >= 0; i--) {
    let sahip = 0, var_ = "", satir = "";
    for (let t = 0; t < turSayisi(i); t++) {
      const v = o.kol[i + "-" + t] || 0;
      satir += esyaKutu(i, t, v && 1);
      if (!v) continue;
      sahip++;
      var_ += esyaKutu(i, t, v, `<small>${m.sans(oran(nadir[i][1]))}</small>`);
    }
    if (sahip) canta += grupKutu("c", i, sahip, var_) + (sahip === turSayisi(i) ? cevirKutu(i) : "");
    hepsi += grupKutu("k", i, sahip, satir);
  }
  al("canta").innerHTML = (o.ultra ? ultraKart() : "")
    + (canta || `<p class="bosYazi">${m.bos}</p>`);
  al("koleksiyon").innerHTML = ultraKart() + hepsi;
}
for (const id of ["canta", "koleksiyon"]) al(id).addEventListener("click", e => {
  const d = e.target.closest("summary")?.parentElement;
  if (!d) return;
  gorunum.grup[d.dataset.g] = !d.open; // tarayıcı birazdan tersine çevirir
  gorunumKaydet();
});
al("grupHepsi").onclick = () => {
  const gruplar = [...al(gorunum.liste).querySelectorAll("details")];
  const ac = !gruplar.some(d => d.open);
  gruplar.forEach(d => { d.open = ac; gorunum.grup[d.dataset.g] = ac; });
  gorunumKaydet();
};

const SOSYAL = ["lider", "arkadas", "klan", "profil"]; // Sosyal bölümünün sekmeleri
const CANTA = ["esya", "unvan"]; // Envanter bölümünün sekmeleri
const grubu = ad => SOSYAL.includes(ad) ? "sosyal" : CANTA.includes(ad) ? "esya" : ad;
const SEKMELER = ["dunya", ...CANTA, ...SOSYAL, "ayar"]; // yana kaydırma sırası
let sonSosyal = "lider";
const YAN = [...CANTA, ...SOSYAL]; // bilgisayarda sağ sütunu paylaşırlar
function pencereCiz() {
  document.querySelectorAll(".panel").forEach(p => {
    const ad = p.id.slice(2), yan = YAN.includes(ad);
    // Telefonda yan pencereler katlanmaz, alttaki menüyle açılıp kapanır
    const kapali = ad !== "ayar" && !!gorunum.kapali[yan ? "yan" : ad] && !(dar.matches && yan);
    p.classList.toggle("kapali", kapali);
    const d = p.querySelector(".katla");
    d.setAttribute("aria-expanded", !kapali);
    d.setAttribute("aria-label", (kapali ? m.ac : m.kapatPencere) + ": " + m[{gorev: "gorevler", harita: "fetih", kasa: "kasalar", mini: "miniler", ordu: "ordu", esya: "envanter", unvan: "unvanlar", devlet: "devletBoyutu", lider: "liderlik", arkadas: "arkadaslar", klan: "klan", profil: "profil", ayar: "ayarlar"}[ad]]);
  });
  for (const id of ["canta", "koleksiyon"]) {
    al(id).hidden = gorunum.liste !== id;
    al("t-" + id).setAttribute("aria-selected", gorunum.liste === id);
  }
  // Hesap satırı bilgisayarda üstte, telefonda Ayarlar'da durur
  (dar.matches ? al("hesapYeri") : al("sag")).prepend(al("hesap"));
  al("hesapYeri").hidden = !dar.matches;
}
let anaKayma = 0; // ana menüye dönünce kaldığı yerden devam eder
function sekmeAc(ad, geri) {
  if (ad === "sosyal") ad = sonSosyal;
  if (SOSYAL.includes(ad)) sonSosyal = ad;
  const ana = document.querySelector("main"), veri = document.body.dataset, once = veri.sekme;
  const yer = () => dar.matches ? veri.sekme : veri.yan, onceYer = yer();
  if (once === "dunya") anaKayma = ana.scrollTop;
  document.body.dataset.sekme = ad;
  if (YAN.includes(ad)) document.body.dataset.yan = ad;
  if (once && !geri) Gecmis.sekme(onceYer, yer());
  const isaretle = (secici, acik) => document.querySelectorAll(secici).forEach(b =>
    b.setAttribute("aria-current", b.dataset.ac === acik));
  isaretle("nav button", grubu(ad));
  isaretle(".yanSekme button", grubu(veri.yan));
  isaretle(".cantaBar button", veri.yan);
  isaretle(".sosyalBar button", sonSosyal);
  if (window.Bulut) {
    profilDegisti();
    liderYukle();
    Sosyal.ac();
    Klan.sekme();
    Unvan.ciz(true);
  }
  if (once !== ad) ana.scrollTop = ad === "dunya" ? anaKayma : 0;
  if (ad === "esya") yeniSayisi = 0;
  if (o && ad === "esya") cantaCiz();
  if (o && once && !duruyor) ciz();
  rozetCiz();
  if (o) Devlet.ciz();
  // Yeni pencere, menüdeki yönünden kayarak gelir
  if (once && once !== ad && dar.matches && !azHareket.matches) {
    const s = SEKMELER;
    const yon = Math.sign(s.indexOf(ad) - s.indexOf(once));
    ana.animate([{transform: `translateX(${yon * 22}%)`, opacity: 0.3}, {transform: "none", opacity: 1}], {duration: 190, easing: "cubic-bezier(.2,.8,.3,1)"});
  }
}
let ayarBirak = null;
function ayarAc(ac) {
  if (ac && !ayarBirak) ayarBirak = Gecmis.katman(() => { ayarBirak = null; ayarAc(false); });
  else if (!ac && ayarBirak) { ayarBirak(); ayarBirak = null; }
  document.body.classList.toggle("ayarAcik", ac);
  al("ayarAc").setAttribute("aria-expanded", ac);
}
function rozetCiz() {
  if (!o) return;
  if (!dar.matches || document.body.dataset.sekme === "esya") yeniSayisi = 0;
  yaziKoy(al("r-kasa"), o.kasa && document.body.dataset.sekme !== "dunya" ? (o.kasa > 99 ? "99+" : o.kasa) : "");
  yaziKoy(al("r-esya"), yeniSayisi || "");
  Sosyal.rozet();
}
document.querySelectorAll(".yanSekme,.sosyalBar,.cantaBar").forEach(b => b.onclick = e => {
  const ad = e.target.closest("button")?.dataset.ac;
  if (ad) sekmeAc(ad);
});
document.querySelector("nav").onclick = e => {
  const ad = e.target.closest("button")?.dataset.ac;
  // Açık pencerenin düğmesine yeniden basmak onu kapatır
  const simdi = document.body.dataset.sekme;
  if (ad) sekmeAc(grubu(simdi) === ad ? "dunya" : ad);
};
document.querySelectorAll(".panel").forEach(p => {
  const ad = p.id.slice(2);
  p.querySelector(".bas").onclick = e => {
    const dugme = e.target.closest(".katla");
    if (!dugme && !(p.classList.contains("kapali"))) return;
    if (ad === "ayar") { ayarAc(false); sekmeAc("dunya"); return; }
    if (dar.matches && YAN.includes(ad)) return sekmeAc("dunya");
    gorunum.kapali[YAN.includes(ad) ? "yan" : ad] = !p.classList.contains("kapali");
    gorunumKaydet();
    pencereCiz();
  };
});
for (const id of ["canta", "koleksiyon"]) al("t-" + id).onclick = () => {
  gorunum.liste = id;
  gorunumKaydet();
  pencereCiz();
};
al("ayarAc").onclick = () => ayarAc(!document.body.classList.contains("ayarAcik"));
addEventListener("pointerdown", e => {
  if (!e.target.closest("#p-ayar,#ayarAc")) ayarAc(false);
});
addEventListener("keydown", e => {
  if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
  ayarAc(false);
  sekmeAc("dunya");
});
dar.addEventListener("change", () => { ayarAc(false); Gecmis.temizle(); delete document.body.dataset.sekme; sekmeAc("dunya"); pencereCiz(); cantaCiz(); });

// ---------- Ana ekran ----------
Cizim.kur();
const dugmeler = BIRLIK_SIRASI.map(i => {
  const d = document.createElement("button");
  d.type = "button";
  d.innerHTML = `${Cizim.birlik(i)}<b></b><em></em><small><svg class="ik"><use href="#ik-altin"/></svg> <span></span></small><small><svg class="ik"><use href="#ik-guc"/></svg> <span></span></small>`;
  d.onclick = () => {
    if (duruyor || !o) return;
    const n = gorunum.adet === "max" ? enCok(Kayit.canli(), i) : gorunum.adet;
    if (!Kayit.askerAl(i, n)) return;
    if (gorunum.adet === 10) Gorev.olay("onlu");
    d.animate([{filter: "brightness(1.7)"}, {filter: "none"}], 220);
    o = Kayit.canli();
    Bulut.iste();
    ciz();
  };
  al("market").appendChild(d);
  return d;
});

// Diamond birlikleri: ilki altınla ve bir kez, ötekiler Diamond'la alınır
const elmasDugmeler = elmaslar.map((b, i) => {
  const d = document.createElement("button"), ikon = ad => `<svg class="ik"><use href="#ik-${ad}"/></svg>`;
  d.type = "button";
  d.innerHTML = `${Cizim.birlik(birlikler.length + i)}<b></b><em></em><small>${ikon(i ? "elmas" : "altin")} <span></span></small><small>${ikon("elmas")} <span></span></small>`;
  d.onclick = () => {
    if (duruyor || !o) return;
    const n = !i ? 1 : gorunum.adet === "max" ? elmasEnCok(Kayit.canli(), i) : gorunum.adet;
    if (!Kayit.elmasAl(i, n)) return;
    if (gorunum.adet === 10 && i) Gorev.olay("onlu");
    d.animate([{filter: "brightness(1.7)"}, {filter: "none"}], 220);
    o = Kayit.canli();
    if (i) Bulut.iste();
    else { // Diamond üretimi hemen başlasın
      Bulut.esitle();
      profilDegisti();
      kutla({baslik: m.elmasAcildi, alt: m.ekElmas(elmasYaz(elmasGelir(o))) + "/" + m.sn, renk: "#5cc8ff", simge: "elmas",
        resimler: [0, 0, 0, 0].map(() => Cizim.birlik(birlikler.length))});
    }
    ciz();
  };
  al("elmasMarket").appendChild(d);
  return d;
});
function elmasUstCiz(kat) {
  al("elmasKutu").hidden = !elmasVar(o);
  if (!elmasVar(o)) return;
  yaziKoy(al("elmas"), elmasYaz(elmasi(o)));
  yaziKoy(al("elmasGelir"), m.gelir(elmasYaz(elmasGelir(o) * kat)));
}
function elmasCiz() {
  const acik = cagi(o) >= ELMAS_CAG, var_ = elmasVar(o);
  al("p-ordu").classList.toggle("elmasUst", var_);
  yaziKoy(al("elmasNot"), !acik ? m.cagAcilir(ELMAS_CAG) : var_ ? m.elmasNot : m.elmasIlk(m.elBirlik[0]));
  elmasDugmeler.forEach((d, i) => {
    const n = !i ? 1 : gorunum.adet === "max" ? Math.max(1, elmasEnCok(o, i)) : gorunum.adet, f = elmasFiyat(o, i, n);
    const alindi = !i && var_, kilitli = !acik || i > 0 && !var_;
    d.classList.toggle("kilitli", kilitli || alindi);
    yaziKoy(d.children[1], m.elBirlik[i] + (n > 1 && !kilitli ? " +" + n : ""));
    yaziKoy(d.children[2], alindi ? "✓" : kilitli ? "🔒" : i ? yaz(o.el[i]) : "");
    yaziKoy(d.children[3].lastChild, alindi ? m.elmasAlindi : !acik ? m.cagAcilir(ELMAS_CAG) : kilitli ? m.elmasKilit(m.elBirlik[0])
      : i ? elmasYaz(f, true) : paraYaz(f, true));
    yaziKoy(d.children[4].lastChild, `+${yaz(elmaslar[i][2])}/${m.sn}`);
    const ipucu = m.guc + ": " + gucYaz(elmaslar[i][2] * ELMAS_GUC);
    if (d.title !== ipucu) d.title = ipucu;
    if (d.disabled !== !elmasAlinir(o, i, n)) d.disabled = !elmasAlinir(o, i, n);
    d.style.setProperty("--pay", alindi || kilitli ? "0%" : Math.min(100, (i ? elmasi(o) : o.para) / f * 100).toFixed(1) + "%");
  });
}

// Tek seferde 1, 10 ya da paranın yettiği kadar asker
const adetCiz = () => al("adet").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.adet === String(gorunum.adet)));
al("adet").onclick = e => {
  const a = e.target.closest("button")?.dataset.adet;
  if (!a) return;
  gorunum.adet = a === "max" ? a : Number(a);
  gorunumKaydet();
  adetCiz();
  ciz();
};
adetCiz();

let cizilenKasa = -1, birlesiyor = false;
function kasalariCiz() {
  al("altinKasa").classList.toggle("var", o.gk > 0);
  yaziKoy(al("altinSayi"), "x" + o.gk);
  al("altinAc").disabled = !o.gk;
  al("birlestir").disabled = birlesiyor || o.kasa < BIRLESTIR || o.gk >= EN_COK_ALTIN_KASA;
  if (cizilenKasa === o.kasa) return;
  const goster = Math.min(o.kasa, 14);
  const yeni = cizilenKasa >= 0 && o.kasa > cizilenKasa;
  al("kasalar").innerHTML = Array.from({length: goster}, (_, i) =>
    `<button type="button" class="kasa${yeni && i === goster - 1 ? " yeni" : ""}" aria-label="${m.kasaAc}">${Cizim.kasa()}</button>`).join("")
    + (o.kasa > goster ? `<span>+${yaz(o.kasa - goster)}</span>` : "")
    || `<p>${m.bekle}</p>`;
  yaziKoy(al("kasaSayi"), m.kasaSayi(yaz(o.kasa)));
  al("ac").disabled = al("hepsiniAc").disabled = !o.kasa;
  cizilenKasa = o.kasa;
}

// Yarım saniyede bir çağrılır: değişmeyen yazıya dokunmaz, telefon boşuna çalışmaz
const yaziKoy = (e, yazi) => { if (e.textContent !== String(yazi)) e.textContent = yazi; };
let cizilenDunya = "", sonKasaPay = 0;
function ciz() {
  if (!o) return;
  const g = o.guc, bitti = fethedildi(o);
  yaziKoy(al("para"), paraYaz(o.para));
  const kat = window.Bulut && Kayit.hazir() && altinSaatMi(Kayit.simdi()) ? ALTIN_SAAT_KAT : 1; // Altın Saat'te 3
  yaziKoy(al("gelir"), m.gelir(paraYaz(gelir(o) * kat)).replace("+<", "<"));
  yaziKoy(al("guc"), gucYaz(g));
  yaziKoy(al("bonus"), (dar.matches ? m.bonusKisa : m.bonus)(oran(o.gb)));
  yaziKoy(al("altinBonus"), m.bonus(oran(o.ab)));
  yaziKoy(al("hiz"), bitti ? m.tamam
    : "+" + oran(fetihHizi(o) * 3600, 3));
  yaziKoy(al("durum"), bitti ? m.araniyor : m.saatte);
  elmasUstCiz(kat);
  cagCiz();
  rozetCiz();
  profilSay();
  Devlet.ciz();
  Gorev.ciz(); // biten görevi her sekmede haber verir
  // Telefonda ana menü görünmüyorsa oradaki harita, kasa ve birlikler boşuna çizilmez
  if (!dar.matches || document.body.dataset.sekme === "dunya") anaCiz(bitti);
  Harita.ciz(o.yuzde, cagi(o));
  document.querySelectorAll("[data-cevir] span").forEach(s => {
    const i = Number(s.parentElement.dataset.cevir);
    yaziKoy(s, m.cevirPay(kisaSure(cevirSn(o, i)), kazancYaz(kazancSn(cevirSn(o, i)))));
  });
  if (al("haritaTam").open) {
    al("tamYuzde").innerHTML = m.dunya(bitti ? oran(100) : yuzdeYaz(o.yuzde));
    yaziKoy(al("tamKalan"), Devlet.kalan());
  }
}
function anaCiz(bitti) {
  const sure = kasaSuresi(o), dunyaYazi = m.dunya(bitti ? oran(100) : yuzdeYaz(o.yuzde));
  if (dunyaYazi !== cizilenDunya) al("dunya").innerHTML = cizilenDunya = dunyaYazi;
  al("dolu").style.width = o.yuzde + "%";
  const dolu = o.kasa >= EN_COK_KASA;
  yaziKoy(al("sure"), dolu ? m.kasaDolu(EN_COK_KASA) : m.sonraki(Math.max(0, Math.ceil(sure - o.sayac / 1000 / ARKA_KASA))));
  const kasaPay = dolu ? 100 : Math.min(100, o.sayac / kasaBoyu(o) * 100);
  al("kasaDolu").style.transition = kasaPay < sonKasaPay ? "none" : ""; // yeni kasada çubuk geriye kaymasın
  al("kasaDolu").style.transform = `translateX(${((sonKasaPay = kasaPay) - 100).toFixed(1)}%)`;
  dugmeler.forEach((d, s) => {
    const i = BIRLIK_SIRASI[s], n = gorunum.adet === "max" ? Math.max(1, enCok(o, i)) : gorunum.adet, f = topluFiyat(o, i, n);
    const kilitli = !birlikAcik(o, i); // Age 3 birlikleri: fiyat yerine ne zaman açılacağı yazar
    yaziKoy(d.children[1], m.birlik[i] + (n > 1 && !kilitli ? " +" + n : ""));
    yaziKoy(d.children[2], kilitli ? "🔒" : yaz(o.ordu[i]));
    yaziKoy(d.children[3].lastChild, kilitli ? m.cagAcilir(OZEL_CAG) : paraYaz(f, true));
    yaziKoy(d.children[4].lastChild, gucYaz(birlikler[i][2]));
    d.classList.toggle("ozel", i >= OZEL_ILK);
    d.classList.toggle("kilitli", kilitli);

    if (d.disabled !== !alinir(o, i, n)) d.disabled = !alinir(o, i, n);
    d.style.setProperty("--pay", Math.min(100, o.para / f * 100).toFixed(1) + "%"); // paranın ne kadarı birikti
  });
  elmasCiz();
  kasalariCiz();
  Mini.ciz();
}

// Haritanın altındaki şerit: sıradaki çağın iki şartı ve geçiş düğmesi
const cagKat = n => CAG_GELIR[n - 1] / CAG_GELIR[n - 2]; // altın bir önceki Age'e göre kaç kat
let cizilenCag = "";
function cagCiz() {
  const c = cagi(o), son = c >= CAG_SON, hazir = cagHazir(o), dunya = fethedildi(o), guc = o.guc >= CAG_GUC;
  // Güç yalnız Age 2'ye geçerken istenir
  const fetheden = c < ELMAS_CAG || dunya ? "" : !elmasFethi(o) ? "elmasSinir" : elmasVar(o) ? "elmasFeth" : "elmasDurdu";
  const anahtar = [dil, c, hazir, dunya, guc, fetheden].join();
  if (anahtar === cizilenCag) return;
  cizilenCag = anahtar;
  document.body.dataset.cag = c;
  const sart = (id, yazi, tamam) => {
    al(id).textContent = (tamam ? "✓ " : "") + yazi;
    al(id).classList.toggle("tamam", tamam);
  };
  al("cagAd").textContent = "Age " + c;
  al("cagGuc").hidden = c > 1;
  sart("cagGuc", m.cagGuc(gucYaz(CAG_GUC)), guc);
  sart("cagDunya", son && dunya ? m.cagBitti : m.cagDunya, dunya);
  // Age 4: %10'dan sonra yalnız Diamond birlikleri fetheder
  al("cagElmas").hidden = !fetheden;
  al("cagElmas").textContent = fetheden && m[fetheden](oran(ELMAS_PAY));
  al("cagElmas").className = fetheden === "elmasDurdu" ? "uyar" : "";
  al("cagGec").hidden = son;
  al("cagGec").textContent = m.cagGec(c + 1);
  al("cagGec").disabled = !hazir;
  al("cagGec").classList.toggle("hazir", hazir);
}
al("cagGec").onclick = () => {
  if (!o || duruyor || !cagHazir(o)) return;
  const n = cagi(o) + 1, liste = (sinif, ad, l) => `<section class="${sinif}"><h3>${ad}</h3><ul>${l.map(x => `<li>${x}</li>`).join("")}</ul></section>`;
  al("cagBaslik").textContent = m.cagSor(n);
  al("cagIc").innerHTML = liste("kalan", m.cagKalir, m.cagKalan) + liste("giden", m.cagGider, m.cagGiden) + liste("yeni", m.cagGelir, m.cagYeni(cagKat(n), n === OZEL_CAG ? birlikler.length - OZEL_ILK : 0, n === ELMAS_CAG ? elmaslar.length : 0));
  al("cagTamam").textContent = m.cagGec(n);
  pencereAc(al("cagPencere"));
};
al("cagVazgec").onclick = () => al("cagPencere").close();
al("cagTamam").onclick = async () => {
  if (duruyor) return;
  al("cagPencere").close();
  duraklat(true);
  let oldu = false, hata = m.cagOlmadi;
  try { oldu = await Bulut.cagAtla(); } catch (e) { hata = m.kayitHata; }
  if (atildi) return;
  duraklat(false);
  Devlet.yeniHesap();
  guncelle();
  liderBellek = {};
  profilDegisti();
  if (!oldu) return bildir(hata);
  kutla({baslik: m.cagOldu(cagi(o)), alt: m.cagOlduAlt(cagKat(cagi(o))), renk: ["#ffd23f", "#5fe36a", "#5cc8ff"][cagi(o) - 2],
    resimler: (cagi(o) >= ELMAS_CAG ? elmaslar.map((_, i) => birlikler.length + i) : BIRLIK_SIRASI.filter(i => birlikAcik(o, i)).slice(-10)).map(i => Cizim.birlik(i))});
};

let bildirimSaati;
function bildir(yazi) {
  al("bildirim").textContent = yazi;
  al("bildirim").classList.add("acik");
  clearTimeout(bildirimSaati);
  bildirimSaati = setTimeout(() => al("bildirim").classList.remove("acik"), 6000);
}

// Kutlama: eşyalar ortada toplanır, altına dönüşüp üstteki para kutusuna uçar
function kutla({baslik, alt, resimler, renk = "#f2c45c", simge = "altin"}) {
  const k = al("kutlama"), sakin = azHareket.matches;
  k.innerHTML = `<div class="isik"></div><div class="kutlaYazi"><b></b><strong></strong></div>`;
  k.style.setProperty("--renk", renk);
  k.querySelector("b").textContent = baslik;
  k.querySelector("strong").textContent = alt;
  const son = k.kutlaNo = (k.kutlaNo || 0) + 1;
  setTimeout(() => { if (k.kutlaNo === son) k.innerHTML = ""; }, 2700);
  [523, 659, 784, 1047, 1319].forEach((f, i) => bip(f, 0.3, 0.08, 0.35 + i * 0.07));
  if (sakin) return;
  const x = innerWidth / 2, y = innerHeight * 0.44, r = Math.min(innerWidth, innerHeight) * 0.36;
  const hedef = al(simge === "elmas" ? "elmas" : "para").getBoundingClientRect(), hx = hedef.left - 12, hy = hedef.top + hedef.height / 2;
  const koy = (html, sinif) => {
    const e = document.createElement("i");
    e.className = sinif;
    e.innerHTML = html;
    k.appendChild(e);
    return e;
  };
  const yer = (a, b, olcek, don = 0) => `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translate(-50%,-50%) scale(${olcek}) rotate(${don}deg)`;
  // Eşyalar halkadan ortaya çekilir
  resimler.forEach((h, i) => {
    const a = i / resimler.length * 2 * Math.PI - Math.PI / 2;
    const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
    koy(h, "ucanEsya").animate([
      {transform: yer(px, py, 0.2), opacity: 0},
      {transform: yer(px, py, 1), opacity: 1, offset: 0.35, easing: "cubic-bezier(.6,0,.9,.4)"},
      {transform: yer(x, y, 0.25, 200), opacity: 0}], {duration: 620, delay: i * 8, fill: "both", easing: "ease-out"});
  });
  // Patlayan altınlar para kutusuna uçar
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * 2 * Math.PI, u = r * (0.35 + Math.random() * 0.6);
    const px = x + u * Math.cos(a), py = y + u * Math.sin(a);
    koy(`<svg class="ik"><use href="#ik-${simge === "elmas" || elmasVar(o) && i % 2 ? "elmas" : "altin"}"/></svg>`, "ucanAltin").animate([
      {transform: yer(x, y, 0.3), opacity: 0},
      {transform: yer(px, py, 1.15, 160), opacity: 1, offset: 0.4, easing: "cubic-bezier(.5,0,.8,.5)"},
      {transform: yer(hx, hy, 0.5, 420), opacity: 0.9}], {duration: 950, delay: 560 + i * 26, fill: "both", easing: "cubic-bezier(.1,.8,.3,1)"});
  }
  al("para").parentElement.animate([{filter: "none"}, {filter: "brightness(1.8)", transform: "scale(1.07)"}, {filter: "none"}],
    {duration: 520, delay: 1480});
}

// Arka planda ya da kapalıyken kazanılanlar; geri dönünce ekranda gösterilir
const RAPOR_SN = 60;
let gidis = null, gidisAni = 0; // arka plana geçerkenki durum ve cihazın saati
function raporla(once, sonra) {
  const sn = (sonra.son - once.son) / 1000;
  if (sn < RAPOR_SN) return;
  const dk = Math.floor(sn / 60);
  al("raporSure").textContent = m.raporSure(Math.floor(dk / 60), dk % 60);
  al("raporListe").innerHTML = [['<svg class="cizim"><use href="#ik-altin"/></svg>', m.altin, paraYaz(sonra.para - once.para)],
    ...(elmasVar(once) ? [['<svg class="cizim"><use href="#ik-elmas"/></svg>', "Diamond", elmasYaz(sonra.et - once.et)]] : []),
    [Cizim.kasa(), m.kasa, yaz(sonra.kasa - once.kasa)],
    ['<svg class="cizim"><use href="#ik-dunya"/></svg>', m.fetih, oran(sonra.yuzde - once.yuzde, 3)]].map(([i, ad, n]) =>
    `<li><span>${i}</span>${ad}<b>+${n}</b></li>`).join("");
  pencereAc(al("rapor"), true);
}

function guncelle() {
  o = Kayit.canli();
  cantaCiz();
  ciz();
}
function kontrol() {
  if (duruyor || !Kayit.hazir()) return;
  const onceFetih = o && fethedildi(o), oncePay = o && elmasFethi(o), onceKim = o && cagi(o);
  Gorev.tik();
  Kayit.tik(!document.hidden);
  o = Kayit.canli();
  if (!onceFetih && fethedildi(o)) bildir(m.fethedildi);
  else if (onceKim === cagi(o) && !oncePay && elmasFethi(o)) bildir(elmasVar(o) ? m.elmasGecis(oran(ELMAS_PAY)) : m.elmasDurdu(oran(ELMAS_PAY)));
  Bulut.nabiz();
  if (!document.hidden && !donen && !Sans.donuyor()) ciz(); // dönerken çıkan ödül sayılardan belli olmasın
}
document.addEventListener("visibilitychange", () => {
  if (duruyor || !Kayit.hazir()) return;
  Kayit.tik(document.hidden); // geçen süre eski duruma göre sayılır
  o = Kayit.canli();
  if (document.hidden) {
    gidis = o;
    gidisAni = Date.now();
    Bulut.yedekle();
    if (Kayit.bekleyen() || Kayit.altinVar()) Bulut.esitle();
  } else {
    ciz();
    geriDon();
  }
});
// Kazanılanlar, kayıt sunucudan onaylanınca gösterilir: telefon uyuduysa sayfanın saati geridedir
async function geriDon() {
  const once = gidis, ms = gidisAni ? Date.now() - gidisAni : 0;
  gidis = null;
  await Bulut.don(ms);
  if (atildi || duruyor || document.hidden || !Kayit.hazir()) {
    gidis = gidis || once; // yeniden arkaya alındı: ilk gidişten beri sayılır
    return;
  }
  guncelle();
  if (once) raporla(once, o);
  if (ms > 600000) Bulut.surumBak();
}
addEventListener("pagehide", () => window.Bulut && Bulut.yedekle());

// Sunucudan kayıt geldi: oyun başlar
function oyunAcildi() {
  const once = Bulut.kisi();
  Devlet.yeniHesap();
  o = Kayit.canli();
  beklemeEkrani("");
  duraklat(false);
  if (al("devir").open) al("devir").close();
  cantaCiz();
  ciz();
  profilDegisti();
  raporla(once, o);
  eskiMisafirUyar();
  sayiNotu();
  Cizim.onYukle();
}
// Eski sürümde yalnız bu cihazda tutulan misafir kaydı doğrulanamaz
function eskiMisafirUyar() {
  try {
    const e = JSON.parse(localStorage.getItem("fetih5"));
    if (!e || localStorage.getItem("fetih5-uyari") || !Object.keys(e.kol).length) return;
    localStorage.setItem("fetih5-uyari", "1");
    if (Bulut.misafirMi()) bildir(m.eskiMisafir);
  } catch (e) {}
}

// Age 2 ve sonrasında sayılar eskiden küçültülerek yazılırdı; değişikliği bir kez anlatır
function sayiNotu() {
  try {
    if (localStorage.getItem("fetihSayilar")) return;
    localStorage.setItem("fetihSayilar", "1");
  } catch (e) { return; }
  if (cagi(o) > 1 && Date.now() < Date.UTC(2027, 1, 1)) pencereAc(al("sayilar"), true);
}

// ---------- Tek oturum ----------
// Aynı hesap iki yerde açılırsa son giren kalır, öteki atılır.
const BEKLEME_MS = 30000;
let devirSaati, devirBas = 0, soruluyor = false;
function at() {
  if (atildi) return;
  atildi = true;
  duraklat(true);
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  beklemeEkrani("");
  duraklat(true);
  try { sessionStorage.setItem("fetihAtildi", Date.now()); } catch (e) {}
  devirGoster(Date.now());
}
const devirKalan = () => Math.ceil((devirBas + BEKLEME_MS - Date.now()) / 1000);
function devirYaz() {
  const kalan = devirKalan();
  al("devirDugme").disabled = soruluyor;
  al("devirDugme").textContent = soruluyor ? m.devirSoruluyor : kalan > 0 ? m.devirBekle(kalan) : m.devirDugme;
}
function devirGoster(bas) {
  devirBas = bas;
  soruluyor = false;
  al("devirDurum").textContent = "";
  if (!al("devir").open) al("devir").showModal();
  clearInterval(devirSaati);
  devirYaz();
  devirSaati = setInterval(devirYaz, 250);
}
al("devir").addEventListener("cancel", e => e.preventDefault());
// İlk 30 saniyede düğme yalnız öteki cihaz oyundan çıktıysa işler; sonra onu çıkarır
al("devirDugme").onclick = async () => {
  if (soruluyor) return;
  if (devirKalan() > 0) {
    soruluyor = true;
    al("devirDurum").textContent = "";
    devirYaz();
    const oyunda = window.Bulut ? await Bulut.otekiOyunda() : "bilinmiyor";
    soruluyor = false;
    if (!atildi) return;
    devirYaz();
    if (oyunda !== false) {
      al("devirDurum").textContent = oyunda === true ? m.devirOyunda : m.devirBilinmiyor;
      return;
    }
  }
  clearInterval(devirSaati);
  try { sessionStorage.removeItem("fetihAtildi"); } catch (e) {}
  atildi = false;
  al("devir").close();
  beklemeEkrani(m.baglaniyor);
  Bulut.tekrarGir();
};
// Atılan sayfayı yenilemek bekleme süresini atlatmaz
function atilmisMi() {
  let t = 0;
  try { t = Number(sessionStorage.getItem("fetihAtildi")); } catch (e) {}
  if (!t || Date.now() - t >= BEKLEME_MS) return false;
  atildi = true;
  devirGoster(t);
  return true;
}

// ---------- Ses ----------
let sesAcik = true, sesBaglam;
try { sesAcik = localStorage.getItem("fetihSes") !== "0"; } catch (e) {}
function sesYaz() {
  al("ses").textContent = sesAcik ? "🔊" : "🔇";
  al("ses").setAttribute("aria-label", sesAcik ? m.sesKapat : m.sesAc);
}
al("ses").onclick = () => {
  sesAcik = !sesAcik;
  try { localStorage.setItem("fetihSes", sesAcik ? "1" : "0"); } catch (e) {}
  sesYaz();
};
function bip(frekans, sure, siddet, gecikme = 0) {
  if (!sesAcik) return;
  try {
    sesBaglam = sesBaglam || new AudioContext();
    if (sesBaglam.state !== "running") sesBaglam.resume(); // telefon arkadan dönünce sesi durdurur
    const t = sesBaglam.currentTime + gecikme;
    const ses = sesBaglam.createOscillator(), kazanc = sesBaglam.createGain();
    ses.type = "triangle";
    ses.frequency.value = frekans;
    kazanc.gain.setValueAtTime(siddet, t);
    kazanc.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    ses.connect(kazanc).connect(sesBaglam.destination);
    ses.start(t);
    ses.stop(t + sure);
  } catch (e) {}
}

// ---------- Kasa açma ----------
const CARK_MS = 6000, KAZANAN = 46, KART_EN = 128; // 120 kart + 8 boşluk
const azHareket = matchMedia("(prefers-reduced-motion:reduce)");
const pencere = al("pencere");
let donen = null; // {sonuc, kare}

const ultraKutla = u => u ? `<div class="ultra">${Cizim.ultra()}<b>ULTRA ITEM</b><br>
  ${m.ultra(TOPLAM_ESYA)}</div>` : "";

let altinMi = false; // penceredeki Golden Case mi
function dugmeleriYaz(donuyor) {
  const kalan = altinMi ? o.gk : o.kasa;
  al("tekrar").hidden = donuyor || !kalan;
  al("tekrar").textContent = m.tekrar(yaz(kalan));
  al("kapat").textContent = donuyor ? m.gec : m.kapat;
}

function kasaOlayi(s) {
  Gorev.olay("ac");
  if (s.i === 5) Gorev.olay("kadim");
  if (s.i === 6) Gorev.olay("golge");
}
// Sunucu her birkaç kasada bir yeni tohum verir; gerekirse onu bekler. Cevap gelmezse
// oyuncuyu kilitlemez, kasa envanterde kalır
const KASA_BEKLE = 15000;
async function kasaCek() {
  const son = performance.now() + KASA_BEKLE, bekle = ms => new Promise(r => setTimeout(r, ms));
  while (!duruyor && performance.now() < son) {
    const s = Kayit.kasaAc();
    if (s && s !== "bekle") kasaOlayi(s);
    if (s !== "bekle") return s;
    await Promise.race([Bulut.esitle(), bekle(Math.max(100, son - performance.now()))]);
    await bekle(100);
  }
  if (!duruyor) bildir(m.kasaBekle);
  return null;
}
// Sunucu beklenirken düğmeler dönen bir işaretle bunu belli eder
function kasaMesgul(d) {
  cekiyor = d;
  document.body.classList.toggle("mesgul", d);
}
// Şeritteki geçen kartlar yalnız görüntüdür, sonucu etkilemez
function gorselZar() {
  const zar = Math.random() * 100000, i = (altinMi ? ESIK_ALTIN : ESIK).findIndex(e => zar < e);
  return [i, Math.floor(Math.random() * turSayisi(i))];
}

let cekiyor = false;
async function altinCek() {
  try {
    const s = await Bulut.altinAc();
    if (s) kasaOlayi(s);
    return s;
  } catch (e) {
    if (!atildi) bildir(m.kayitHata);
    return null;
  }
}
async function kasaBaslat(altin = false) {
  if (donen || cekiyor || duruyor || !o || altin && !o.gk) return;
  kasaMesgul(true);
  const sonuc = await (altin ? altinCek() : kasaCek()).finally(() => kasaMesgul(false));
  if (!sonuc) return;
  altinMi = altin;
  pencere.classList.toggle("altinPencere", altin);
  o = Kayit.canli();
  Bulut.iste();
  const kartlar = Array.from({length: KAZANAN + 6}, gorselZar);
  kartlar[KAZANAN] = [sonuc.i, sonuc.t];
  al("serit").innerHTML = kartlar.map(([i, t]) => kart(i, t)).join("");
  al("cark").hidden = false;
  al("sonuc").innerHTML = "";
  dugmeleriYaz(true);
  pencereAc(pencere);
  kasalariCiz();
  donen = {sonuc, kare: 0};
  if (azHareket.matches) return kasaBitir();

  const hedef = KAZANAN * KART_EN + 60 + (Math.random() - 0.5) * 96;
  const orta = al("cark").clientWidth / 2;
  let bas = 0, sonKart = -1;
  const kare = simdi => {
    if (!donen) return;
    bas = bas || simdi;
    const t = Math.min(1, (simdi - bas) / CARK_MS);
    const yer = hedef * (1 - Math.pow(1 - t, 4));
    al("serit").style.transform = `translateX(${orta - yer}px)`;
    const k = Math.floor(yer / KART_EN);
    if (k !== sonKart) { sonKart = k; bip(900, 0.04, 0.05); }
    if (t < 1) donen.kare = requestAnimationFrame(kare);
    else kasaBitir();
  };
  donen.kare = requestAnimationFrame(kare);
}

function kasaBitir() {
  const {sonuc: s, kare} = donen;
  cancelAnimationFrame(kare);
  donen = null;
  al("serit").style.transform = `translateX(${al("cark").clientWidth / 2 - KAZANAN * KART_EN - 60}px)`;
  al("sonuc").innerHTML = `<div class="buyuk" style="--renk:${nadir[s.i][2]}">
    ${Cizim.buyuk(s.i, s.t)}
    <b>${m.nadir[s.i]} ${m.tur[s.t]}</b>
    ${m.sans(oran(sansi(s.i, altinMi)))} · ${s.n === 1 ? m.yeni
      : yaz(s.n) + "x" + (s.altin ? " · " + kazancYaz(s) : "")}<br><span class="etki">${etki(s.i)}</span></div>${ultraKutla(s.ultra)}`;
  // Nadir eşyada daha uzun ezgi
  const nota = [523, 659, 784, 1047, 1319, 1568];
  nota.slice(0, 2 + Math.floor(s.i / 2)).forEach((f, i) => bip(f, 0.35, 0.09, i * 0.1));
  if (s.n === 1) yeniSayisi++;
  dugmeleriYaz(false);
  cantaCiz();
  ciz();
}

async function hepsiniAc() {
  if (donen || cekiyor || duruyor || !o.kasa) return;
  kasaMesgul(true);
  dur = altinMi = false;
  pencere.classList.remove("altinPencere");
  const hedef = o.kasa, cikan = {};
  let adet = 0, altin = 0, elmas = 0, yeni = 0, ultra = false;
  al("cark").hidden = true;
  al("tekrar").hidden = true;
  al("kapat").textContent = m.dur;
  al("sonuc").innerHTML = `<h3 id="ilerleme"></h3><div class="bar genis"><div id="acilisDolu"></div></div>`;
  pencereAc(pencere);
  while (adet < hedef && !dur) {
    const s = await kasaCek();
    if (!s) break;
    const k = s.i + "-" + s.t;
    cikan[k] = cikan[k] || {i: s.i, t: s.t, adet: 0, yeni: false};
    cikan[k].adet++;
    if (s.n === 1) { cikan[k].yeni = true; yeni++; }
    altin += s.altin;
    elmas += s.elmas;
    ultra = ultra || s.ultra;
    adet++;
    al("ilerleme").textContent = m.aciliyor(adet, hedef);
    al("acilisDolu").style.width = adet / hedef * 100 + "%";
  }
  kasaMesgul(false);
  if (adet >= 10) Gorev.olay("toplu");
  yeniSayisi += yeni;
  Bulut.iste();
  o = Kayit.canli();
  al("sonuc").innerHTML = `<h3>${m.acildi(yaz(adet))}</h3>
    ${m.yeniEsya(yeni)}${altin ? " · " + kazancYaz({altin, elmas}) : ""}${ultraKutla(ultra)}
    <div class="esyalar">${Object.values(cikan)
      .sort((a, b) => b.i - a.i || a.t - b.t)
      .map(c => kart(c.i, c.t, c.adet > 1 ? `<em>${c.adet}x</em>` : "",
        sans(c.i) + (c.yeni ? `<small>${m.yeni}</small>` : ""))).join("")}</div>`;
  dugmeleriYaz(false);
  cantaCiz();
  ciz();
}
let dur = false; // "Hepsini aç" yarıda kesildi

al("ac").onclick = () => kasaBaslat();
al("tekrar").onclick = () => kasaBaslat(altinMi);
al("altinAc").onclick = () => kasaBaslat(true);

// BIRLESTIR kasa 1 Golden Case olur; sunucu onaylayınca görünür
al("birlestir").onclick = async () => {
  if (birlesiyor || cekiyor || donen || duruyor || Kayit.canli().kasa < BIRLESTIR) return;
  birlesiyor = true;
  al("birlestir").disabled = true;
  try {
    await Bulut.birlestir(1);
    kutla({baslik: m.birlesti, alt: "+1 Golden Case", resimler: [Cizim.altinKasa(), Cizim.altinKasa(), Cizim.altinKasa()]});
  } catch (e) { if (!atildi) bildir(m.kayitHata); }
  birlesiyor = false;
  if (Kayit.hazir()) guncelle();
};
function sansCiz() {
  al("sansTablo").innerHTML = `<tr><th>${m.nadirlik}</th><th>${m.normalKasa}</th><th>Golden Case</th></tr>` + nadir.map((n, i) =>
    `<tr style="--renk:${n[2]}"><td>${m.nadir[i]}</td><td>${oran(n[1])}</td><td>${sansi(i, true) ? oran(sansi(i, true)) : "–"}</td></tr>`).join("");
}
al("sansAc").onclick = () => { sansCiz(); pencereAc(al("sanslar")); };
al("sansKapat").onclick = () => al("sanslar").close();
al("kasalar").onclick = e => { if (e.target.closest(".kasa")) kasaBaslat(); };
al("hepsiniAc").onclick = hepsiniAc;
al("kapat").onclick = () => cekiyor ? dur = true : donen ? kasaBitir() : pencere.close();
// Esc: önce animasyonu geçer, sonra pencereyi kapatır
pencere.addEventListener("cancel", e => {
  if (cekiyor) { e.preventDefault(); dur = true; }
  else if (donen) { e.preventDefault(); kasaBitir(); }
});
pencere.addEventListener("close", () => {
  dur = true;
  if (!donen) return;
  // Dönerken geri tuşuyla kapandı: çıkan eşya yine de söylensin
  const {i, t} = donen.sonuc;
  kasaBitir();
  bildir(m.kasaCikti(m.nadir[i] + " " + m.tur[t]));
});

al("sifir").onclick = async () => {
  if (duruyor || !confirm(m.silinsin)) return;
  duraklat(true);
  try { await Bulut.sifirla(); } catch (e) { bildir(m.kayitHata); }
  duraklat(false);
  guncelle();
};
al("yenile").onclick = () => location.reload();

Harita.kur(al("harita"));
const tamHarita = Harita.kur(al("buyukHarita"), true);
al("haritaAc").onclick = al("harita").onclick = () => {
  if (!o) return;
  pencereAc(al("haritaTam"));
  tamHarita.basa();
  ciz();
};
al("haritaKapat").onclick = () => al("haritaTam").close();
al("yakin").onclick = () => tamHarita.yakinlas(1.5);
al("uzak").onclick = () => tamHarita.yakinlas(1 / 1.5);
al("tumHarita").onclick = () => tamHarita.tumu();
al("raporKapat").onclick = () => al("rapor").close();
al("sayilarKapat").onclick = () => al("sayilar").close();
al("baskent").style.left = Harita.baskent[0] + "%";
al("baskent").style.top = Harita.baskent[1] + "%";

function dilYaz() {
  document.documentElement.lang = dil;
  document.querySelectorAll("[data-m]").forEach(e => e.textContent = m[e.dataset.m]);
  al("harita").setAttribute("aria-label", m.haritaYazi);
  al("dil").textContent = "🌐 " + m.diger;
  document.querySelectorAll("[data-etiket]").forEach(e => e.setAttribute("aria-label", m[e.dataset.etiket]));
  pencereCiz();
  cizilenKasa = -1;
  sansCiz();
  Sans.dilYaz();
  if (window.Bulut) { profilDegisti(); liderCiz(); }
  sesYaz();
  cantaCiz();
}
al("dil").onclick = () => {
  dilSec(dil === "en" ? "tr" : "en");
  dilYaz();
  ciz();
};
