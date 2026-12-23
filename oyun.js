// Ekran, kayıt ve kasa açma animasyonu.
"use strict";

const KAYIT = "fetih5";
const al = id => document.getElementById(id);
const yaz = n => n < 1e6 ? Math.floor(n).toLocaleString(m.yerel)
  : n.toLocaleString(m.yerel, {notation: "compact", maximumFractionDigits: 2});
// Yüzdeyi dile göre yazar: 0.001% ya da %0,001
const oran = (y, hane) => m.yuzde(y.toLocaleString(m.yerel,
  {minimumFractionDigits: hane || 0, maximumFractionDigits: 3}));
// Yukarı yuvarlamaz: %100 ancak gerçekten bitince yazar
const yuzdeYaz = y => oran(Math.floor(y * 1000 + 1e-6) / 1000, 3);

// ---------- Kayıt ----------
// Misafir ve her hesap ayrı kaydedilir
const hesapAnahtari = uid => KAYIT + "-" + uid;
let anahtar;
function anahtarOku() {
  anahtar = KAYIT;
  try {
    const uid = localStorage.getItem("fetihHesap");
    if (uid) anahtar = hesapAnahtari(uid);
  } catch (e) {}
}
anahtarOku();
const hesaptaMi = uid => uid ? anahtar === hesapAnahtari(uid) : anahtar !== KAYIT;
let duruyor = false; // oyun ilerlemiyor
let atildi = false;  // başka yerden girildi: bu sayfa artık kayıt yazamaz

let iade = 0; // kaldırılan eşyalar yerine verilen kasa
function yukle() {
  const yeni = yeniOyun();
  try {
    const k = JSON.parse(localStorage.getItem(anahtar));
    if (k) return kayittan(k);
    if (hesaptaMi()) return yeni;
    // 250 eşyalı sürüm
    const e4 = JSON.parse(localStorage.getItem("fetih4"));
    if (e4) {
      const y4 = kayittan(e4);
      iade = cantaCevir(y4, e4.kol);
      return y4;
    }
    // İlk sürüm: km² yüzdeye çevrilir
    const e = JSON.parse(localStorage.getItem("fetih3"));
    if (e) {
      e.ordu.forEach((n, i) => yeni.ordu[i] = n);
      yeni.para = e.para;
      yeni.yuzde = Math.min(100, Math.max(BASLANGIC_YUZDE, e.toprak / 149000000 * 100));
      iade = cantaCevir(yeni, e.kol);
    }
  } catch (e) {}
  return yeni;
}
let o = yukle();
function kaydet() {
  if (atildi) return;
  try { localStorage.setItem(anahtar, JSON.stringify(o)); } catch (e) {}
}
// Alışveriş ve kasa açma gibi önemli anlar buluta da çabuk yazılsın
function onemliKayit() {
  kaydet();
  if (window.bulutIste) bulutIste();
}
function hesapOku(uid) {
  try {
    return JSON.parse(localStorage.getItem(hesapAnahtari(uid)));
  } catch (e) { return null; }
}
function oyunuAc(yeni) {
  o = kayittan(yeni);
  kazanc = null;
  if (al("rapor").open) al("rapor").close();
  kaydet();
  cantaCiz();
  kontrol();
}
function hesabaGec(uid, kayit) {
  if (!hesaptaMi()) {
    localStorage.setItem(KAYIT, JSON.stringify(yeniOyun()));
    localStorage.setItem("fetihHesap", uid);
    anahtar = hesapAnahtari(uid);
    ilanEt();
  }
  if (kayit !== o) oyunuAc(kayit);
  else kaydet();
}
function misafireGec() {
  if (!hesaptaMi()) return;
  kaydet();
  localStorage.removeItem("fetihHesap");
  anahtar = KAYIT;
  if (!atildi) {
    duraklat(false);
    ilanEt();
  }
  oyunuAc(yukle());
}
function duraklat(d) {
  duruyor = d;
  document.querySelector("main").inert = d;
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

// ---------- Pencereler ----------
const dar = matchMedia("(max-width:1000px)"); // telefon düzeni
// Açık/kapalı pencereler ve gruplar cihazda hatırlanır
let gorunum = {kapali: {}, grup: {}, liste: "canta"};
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

function cantaCiz() {
  let canta = "", hepsi = "", toplam = 0;
  for (let i = nadir.length - 1; i >= 0; i--) {
    let sahip = 0, var_ = "", satir = "";
    for (let t = 0; t < turSayisi(i); t++) {
      const v = o.kol[i + "-" + t], resim = Cizim.kucuk(i, t) + m.tur[t];
      satir += `<li${v ? ' class="var"' : ""}>${resim}</li>`;
      if (!v) continue;
      sahip++;
      var_ += `<li class="var">${resim}${v > 1 ? `<em>${yaz(v)}x</em>` : ""}<small>${m.sans(oran(nadir[i][1]))}</small></li>`;
    }
    toplam += sahip;
    if (sahip) canta += grupKutu("c", i, sahip, var_);
    hepsi += grupKutu("k", i, sahip, satir);
  }
  al("canta").innerHTML = (o.ultra ? ultraKart() : "")
    + (canta || `<p class="bosYazi">${m.bos}</p>`);
  al("koleksiyon").innerHTML = ultraKart() + hepsi;
  al("sayi").textContent = `${toplam}/${TOPLAM_ESYA}`;
  al("toplam").textContent = `${toplam + (o.ultra ? 1 : 0)}/${TOPLAM_ESYA + 1}`;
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

function pencereCiz() {
  document.querySelectorAll(".panel").forEach(p => {
    const ad = p.id.slice(2);
    // Telefonda envanter katlanmaz, alttaki menüyle açılıp kapanır
    const kapali = ad !== "ayar" && !!gorunum.kapali[ad] && !(dar.matches && ad === "esya");
    p.classList.toggle("kapali", kapali);
    const d = p.querySelector(".katla");
    d.setAttribute("aria-expanded", !kapali);
    d.setAttribute("aria-label", (kapali ? m.ac : m.kapatPencere) + ": " + m[{harita: "fetih", kasa: "kasalar", ordu: "ordu", esya: "envanter", ayar: "ayarlar"}[ad]]);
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
function sekmeAc(ad) {
  const ana = document.querySelector("main"), once = document.body.dataset.sekme;
  if (once === "dunya") anaKayma = ana.scrollTop;
  document.body.dataset.sekme = ad;
  document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-current", b.dataset.ac === ad));
  if (once !== ad) ana.scrollTop = ad === "dunya" ? anaKayma : 0;
  if (ad === "esya") yeniSayisi = 0;
  rozetCiz();
}
function ayarAc(ac) {
  document.body.classList.toggle("ayarAcik", ac);
  al("ayarAc").setAttribute("aria-expanded", ac);
}
function rozetCiz() {
  if (!dar.matches || document.body.dataset.sekme === "esya") yeniSayisi = 0;
  al("r-kasa").textContent = o.kasa && document.body.dataset.sekme !== "dunya" ? (o.kasa > 99 ? "99+" : o.kasa) : "";
  al("r-esya").textContent = yeniSayisi || "";
  al("r-ayar").textContent = !al("hesap").hidden && !hesaptaMi() ? "!" : "";
}
document.querySelector("nav").onclick = e => {
  const ad = e.target.closest("button")?.dataset.ac;
  // Açık pencerenin düğmesine yeniden basmak onu kapatır
  if (ad) sekmeAc(document.body.dataset.sekme === ad ? "dunya" : ad);
};
document.querySelectorAll(".panel").forEach(p => {
  const ad = p.id.slice(2);
  p.querySelector(".bas").onclick = e => {
    const dugme = e.target.closest(".katla");
    if (!dugme && !(p.classList.contains("kapali"))) return;
    if (ad === "ayar") { ayarAc(false); sekmeAc("dunya"); return; }
    if (dar.matches && ad === "esya") return sekmeAc("dunya");
    gorunum.kapali[ad] = !p.classList.contains("kapali");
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
dar.addEventListener("change", () => { ayarAc(false); pencereCiz(); cantaCiz(); });

// ---------- Ana ekran ----------
Cizim.kur();
const dugmeler = BIRLIK_SIRASI.map(i => {
  const d = document.createElement("button");
  d.type = "button";
  d.innerHTML = `${Cizim.birlik(i)}<b></b><em></em><small><svg class="ik"><use href="#ik-altin"/></svg> <span></span></small><small><svg class="ik"><use href="#ik-guc"/></svg> <span></span></small>`;
  d.onclick = () => {
    const f = fiyat(o, i);
    if (o.para < f) return;
    o.para -= f;
    o.ordu[i]++;
    onemliKayit();
    ciz();
  };
  al("market").appendChild(d);
  return d;
});

let cizilenKasa = -1;
function kasalariCiz() {
  if (cizilenKasa === o.kasa) return;
  const goster = Math.min(o.kasa, 14);
  const yeni = cizilenKasa >= 0 && o.kasa > cizilenKasa;
  al("kasalar").innerHTML = Array.from({length: goster}, (_, i) =>
    `<button type="button" class="kasa${yeni && i === goster - 1 ? " yeni" : ""}" aria-label="${m.kasaAc}">${Cizim.kasa()}</button>`).join("")
    + (o.kasa > goster ? `<span>+${yaz(o.kasa - goster)}</span>` : "")
    || `<p>${m.bekle}</p>`;
  al("kasaSayi").textContent = m.kasaSayi(yaz(o.kasa));
  al("ac").disabled = al("hepsiniAc").disabled = !o.kasa;
  cizilenKasa = o.kasa;
}

function ciz() {
  const g = guc(o), bitti = fethedildi(o), sure = kasaSuresi(o);
  al("unvan").textContent = m.unvan[unvanlar.filter(u => o.yuzde >= u[0]).length - 1];
  al("dunya").innerHTML = m.dunya(bitti ? oran(100) : yuzdeYaz(o.yuzde));
  al("dolu").style.width = o.yuzde + "%";
  Harita.ciz(o.yuzde);
  al("para").textContent = yaz(o.para);
  al("gelir").textContent = bitti ? m.durdu : m.gelir(yaz(gelir(o, g)));
  al("guc").textContent = yaz(g);
  al("bonus").textContent = (dar.matches ? m.bonusKisa : m.bonus)(oran(gucBonusu(o)));
  al("altinBonus").textContent = m.bonus(oran(altinBonusu(o)));
  al("hiz").textContent = bitti ? m.tamam
    : "+" + oran(fetihHizi(o, g) * 3600, 3);
  al("durum").textContent = bitti ? m.araniyor : m.saatte;
  al("sure").textContent = m.sonraki(Math.max(0, Math.ceil(sure - o.sayac)));
  al("kasaDolu").style.width = Math.min(100, o.sayac / sure * 100) + "%";
  dugmeler.forEach((d, s) => {
    const i = BIRLIK_SIRASI[s], f = fiyat(o, i);
    d.children[1].textContent = m.birlik[i];
    d.children[2].textContent = yaz(o.ordu[i]);
    d.children[3].lastChild.textContent = yaz(f);
    d.children[4].lastChild.textContent = yaz(birlikler[i][2]);
    d.disabled = o.para < f;
  });
  kasalariCiz();
  rozetCiz();
}

let bildirimSaati;
function bildir(yazi) {
  al("bildirim").textContent = yazi;
  al("bildirim").classList.add("acik");
  clearTimeout(bildirimSaati);
  bildirimSaati = setTimeout(() => al("bildirim").classList.remove("acik"), 6000);
}

// Arka planda ya da kapalıyken kazanılanlar; geri dönünce ekranda gösterilir
let kazanc = null, gizli = document.hidden;
const RAPOR_SN = 60;
function raporla({sn, para, kasa, yuzde}) {
  const dk = Math.floor(sn / 60);
  al("raporSure").textContent = m.raporSure(Math.floor(dk / 60), dk % 60);
  al("raporListe").innerHTML = [['<svg class="cizim"><use href="#ik-altin"/></svg>', m.altin, yaz(para)], [Cizim.kasa(), m.kasa, yaz(kasa)],
    ['<svg class="cizim"><use href="#ik-dunya"/></svg>', m.fetih, oran(yuzde, 3)]].map(([i, ad, n]) =>
    `<li><span>${i}</span>${ad}<b>+${n}</b></li>`).join("");
  if (!al("rapor").open) al("rapor").showModal();
}

let sonKayit = 0;
function kontrol() {
  if (duruyor) return;
  const simdi = Date.now(), gecen = Math.max(0, (simdi - o.son) / 1000);
  // Uzun boşluk: sayfa kapalıydı ya da bilgisayar uykudaydı
  const arka = gizli || gecen > 30;
  const once = {para: o.para, kasa: o.kasa, yuzde: o.yuzde}, onceFetih = fethedildi(o);
  o.son = simdi;
  ilerle(o, Math.min(EN_FAZLA_SN, gecen), arka);
  if (!onceFetih && fethedildi(o)) bildir(m.fethedildi);
  if (arka) {
    kazanc = kazanc || {sn: 0, para: 0, kasa: 0, yuzde: 0};
    kazanc.sn += gecen;
    for (const k in once) kazanc[k] += o[k] - once[k];
  }
  if (!gizli && kazanc) {
    if (kazanc.sn >= RAPOR_SN) raporla(kazanc);
    kazanc = null;
  }
  if (o.kasa !== once.kasa || simdi - sonKayit > 5000) {
    sonKayit = simdi;
    kaydet();
  }
  ciz();
}
document.addEventListener("visibilitychange", () => {
  kontrol(); // geçen süre eski duruma göre sayılır
  gizli = document.hidden;
  kontrol();
  if (gizli) kaydet();
});

// ---------- Tek oturum ----------
// Aynı kayıt iki yerde açılırsa son giren kalır, öteki atılır.
const oturumNo = Math.random().toString(36).slice(2) + Date.now().toString(36);
const BEKLEME_MS = 30000;
let kanal = null, ilanZamani = 0, devirSaati;
try { kanal = new BroadcastChannel("fetih"); } catch (e) {}
function ilanEt() {
  ilanZamani = Date.now();
  if (kanal) kanal.postMessage({anahtar, no: oturumNo, zaman: ilanZamani});
}
if (kanal) kanal.onmessage = ({data: d}) => {
  const sonra = d.zaman > ilanZamani || d.zaman === ilanZamani && d.no > oturumNo;
  if (d.anahtar === anahtar && sonra) at();
};
function at() {
  if (atildi) return;
  atildi = true;
  duraklat(true);
  try { sessionStorage.setItem("fetihAtildi", Date.now()); } catch (e) {}
  devirGoster(Date.now());
}
function devirGoster(bas) {
  if (!al("devir").open) al("devir").showModal();
  clearInterval(devirSaati);
  const say = () => {
    const kalan = Math.ceil((bas + BEKLEME_MS - Date.now()) / 1000);
    al("devirDugme").disabled = kalan > 0;
    al("devirDugme").textContent = kalan > 0 ? m.devirBekle(kalan) : m.devirDugme;
    if (kalan <= 0) clearInterval(devirSaati);
  };
  say();
  devirSaati = setInterval(say, 250);
}
al("devir").addEventListener("cancel", e => e.preventDefault());
al("devirDugme").onclick = async () => {
  al("devirDugme").disabled = true;
  try { sessionStorage.removeItem("fetihAtildi"); } catch (e) {}
  // Bu sayfadaki eski değerler atılır, kaydın son hali açılır
  anahtarOku();
  atildi = false;
  o = yukle();
  ilanEt();
  if (window.bulutGir && !await bulutGir()) {
    bildir(m.baglanamadi);
    return at();
  }
  if (atildi) return;
  al("devir").close();
  duraklat(false);
  cantaCiz();
  kontrol();
};
// Atılan sayfayı yenilemek bekleme süresini atlatmaz
function atilmisMi() {
  let t = 0;
  try { t = Number(sessionStorage.getItem("fetihAtildi")); } catch (e) {}
  if (!t || Date.now() - t >= BEKLEME_MS) return false;
  atildi = true;
  duraklat(true);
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

function dugmeleriYaz(donuyor) {
  al("tekrar").hidden = donuyor || !o.kasa;
  al("tekrar").textContent = m.tekrar(yaz(o.kasa));
  al("kapat").textContent = donuyor ? m.gec : m.kapat;
}

function kasaBaslat() {
  if (donen) return;
  const sonuc = kasaAc(o);
  if (!sonuc) return;
  onemliKayit(); // eşya hemen kaydedilir; animasyonda sayfa kapansa da kaybolmaz
  // Şeritteki diğer kartlar da gerçek ihtimallerle seçilir
  const kartlar = Array.from({length: KAZANAN + 6}, zarAt);
  kartlar[KAZANAN] = [sonuc.i, sonuc.t];
  al("serit").innerHTML = kartlar.map(([i, t]) => kart(i, t)).join("");
  al("cark").hidden = false;
  al("sonuc").innerHTML = "";
  dugmeleriYaz(true);
  if (!pencere.open) pencere.showModal();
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
    ${m.sans(oran(nadir[s.i][1]))} · ${s.n === 1 ? m.yeni
      : yaz(s.n) + "x" + (s.altin ? " · " + m.ekAltin(yaz(s.altin)) : "")}<br><span class="etki">${etki(s.i)}</span></div>${ultraKutla(s.ultra)}`;
  // Nadir eşyada daha uzun ezgi
  const nota = [523, 659, 784, 1047, 1319, 1568];
  nota.slice(0, 2 + Math.floor(s.i / 2)).forEach((f, i) => bip(f, 0.35, 0.09, i * 0.1));
  if (s.n === 1) yeniSayisi++;
  dugmeleriYaz(false);
  cantaCiz();
  ciz();
}

function hepsiniAc() {
  if (donen || !o.kasa) return;
  const adet = o.kasa, cikan = {};
  let altin = 0, yeni = 0, ultra = false;
  while (o.kasa) {
    const s = kasaAc(o), k = s.i + "-" + s.t;
    cikan[k] = cikan[k] || {i: s.i, t: s.t, adet: 0, yeni: false};
    cikan[k].adet++;
    if (s.n === 1) { cikan[k].yeni = true; yeni++; }
    altin += s.altin;
    ultra = ultra || s.ultra;
  }
  yeniSayisi += yeni;
  onemliKayit();
  al("cark").hidden = true;
  al("sonuc").innerHTML = `<h3>${m.acildi(yaz(adet))}</h3>
    ${m.yeniEsya(yeni)}${altin ? " · " + m.ekAltin(yaz(altin)) : ""}${ultraKutla(ultra)}
    <div class="esyalar">${Object.values(cikan)
      .sort((a, b) => b.i - a.i || a.t - b.t)
      .map(c => kart(c.i, c.t, c.adet > 1 ? `<em>${c.adet}x</em>` : "",
        sans(c.i) + (c.yeni ? `<small>${m.yeni}</small>` : ""))).join("")}</div>`;
  dugmeleriYaz(false);
  if (!pencere.open) pencere.showModal();
  cantaCiz();
  ciz();
}

al("ac").onclick = al("tekrar").onclick = kasaBaslat;
al("kasalar").onclick = e => { if (e.target.closest(".kasa")) kasaBaslat(); };
al("hepsiniAc").onclick = hepsiniAc;
al("kapat").onclick = () => donen ? kasaBitir() : pencere.close();
// Esc: önce animasyonu geçer, sonra pencereyi kapatır
pencere.addEventListener("cancel", e => {
  if (donen) { e.preventDefault(); kasaBitir(); }
});
pencere.addEventListener("close", () => { if (donen) kasaBitir(); });

al("sifir").onclick = () => {
  if (!confirm(m.silinsin)) return;
  oyunuAc(yeniOyun());
  if (window.bulutaYaz) bulutaYaz();
};
// Oyun iki sekmede açıksa ikisi de aynı kaydı kullansın
addEventListener("storage", e => {
  if (atildi || e.key !== anahtar || !e.newValue) return;
  o = yukle();
  cantaCiz();
  ciz();
});

Harita.kur(al("harita"));
al("raporKapat").onclick = () => al("rapor").close();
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
  if (window.hesapCiz) hesapCiz();
  sesYaz();
  cantaCiz();
}
al("dil").onclick = () => {
  dilSec(dil === "en" ? "tr" : "en");
  dilYaz();
  ciz();
};
dilYaz();
sekmeAc("dunya");
if (!atilmisMi()) ilanEt();
kontrol();
ciz();
if (iade) bildir(m.iade(yaz(iade)));
kaydet();
setInterval(kontrol, 500);
// Tarayıcının geri tuşuyla hafızadan dönen sayfada eski değerler kalmasın
addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
