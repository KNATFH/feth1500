// Kimlik, profil, liderlik tablosu ve hesap ekranları.
"use strict";

const kacis = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

// ---------- Profil resmi ----------
// 0 herkesin başladığı düz resim, sonrası birlik portreleri
const resim = n => n ? Cizim.birlik(n - 1) : `<svg class="cizim" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#4a423c"/><path d="M50 17c12 0 19 9 19 21 0 7-3 14-7 18v5c0 4 3 6 8 8 12 4 21 10 24 31H6c3-21 12-27 24-31 5-2 8-4 8-8v-5c-4-4-7-11-7-18 0-12 7-21 19-21Z" fill="#a99e92"/></svg>`;

// Resim ve üstüne oturan Age çerçevesi
const cerceveli = d => resim(d.resim) + Cizim.cerceve(cercevesi(d));

// ---------- Hesap satırı ----------
function hesapCiz() {
  const k = Bulut.kisi(), misafir = Bulut.misafirMi(), d = Bulut.durum();
  al("hesap").hidden = !k;
  if (!k) return;
  // Telefonda isim zaten bir üst satırda yazar
  al("hesapYazi").textContent = [dar.matches ? "" : k.isim, d && m[d]].filter(Boolean).join(" · ");
  al("hesapDugme").textContent = misafir ? m.girisYap : m.cikis;
  al("isimYazi").textContent = k.isim;
  al("girisAdi").textContent = Bulut.girisAdi() && m.girisAdi(Bulut.girisAdi());
}
al("hesapDugme").onclick = async () => {
  if (duruyor) return;
  if (Bulut.misafirMi()) return Bulut.girisEkrani();
  al("hesapDugme").disabled = true;
  try { await Bulut.cikisYap(); }
  catch (e) { console.warn("Çıkış hatası:", e); bildir(m.girisHata); }
  al("hesapDugme").disabled = false;
};
al("isimDegis").onclick = () => profilDuzenle();

// ---------- Giriş ekranı ----------
// Hesapsız oynanmaz: bu pencere giriş yapılmadan kapanmaz
const giris = al("giris");
let girisZorunlu = false, girisYeni = true, girisMisafiri = null, girisSuruyor = false;
function girisCiz() {
  const k = girisMisafiri;
  al("girisBaslik").textContent = girisYeni ? m.hesapAc : m.girisYap;
  al("girisNot").textContent = !k ? m.girisNeden : girisYeni ? m.girisMisafir(k.isim) : m.girisVar;
  al("girisOzet").hidden = !k;
  if (k) al("girisOzet").innerHTML = [[m.para, paraYaz(k.para)], [m.guc, gucYaz(k.guc)], [m.esya, `${k.esya}/${TOPLAM_ESYA + 1}`]]
    .map(([ad, n]) => `<div><dt>${ad}</dt><dd>${n}</dd></div>`).join("");
  al("sifreGir").autocomplete = girisYeni ? "new-password" : "current-password";
  al("sifreNot").textContent = girisYeni ? m.sifreNot : "";
  al("girisTamam").textContent = girisYeni ? m.hesapAc : m.girisYap;
  al("girisGecis").textContent = girisYeni ? m.hesabimVar : m.hesabimYok;
}
function girisAc(misafir) {
  // Yeniden bağlanırken yazılanlar silinmesin
  if (!girisZorunlu || !giris.open) {
    let once = false;
    try { once = !!localStorage.getItem("fetihHesap"); } catch (e) {}
    girisYeni = !!misafir || !once;
    al("girisForm").reset();
    al("sifreGir").type = "password";
    al("girisHata").textContent = "";
  }
  girisMisafiri = misafir && Object.assign({}, misafir, o); // ekrandaki güncel sayılar
  girisZorunlu = true;
  girisCiz();
  if (!giris.open) giris.showModal();
}
function girisKapat() {
  girisZorunlu = false;
  try { localStorage.setItem("fetihHesap", "1"); } catch (e) {}
  if (giris.open) giris.close();
  al("girisForm").reset(); // şifre sayfada kalmasın
}
giris.addEventListener("cancel", e => e.preventDefault());
giris.addEventListener("close", () => { if (girisZorunlu && !atildi) giris.showModal(); });
al("girisGecis").onclick = () => {
  girisYeni = !girisYeni;
  al("girisHata").textContent = "";
  girisCiz();
};
al("sifreGoster").onchange = e => { al("sifreGir").type = e.target.checked ? "text" : "password"; };
const GIRIS_HATASI = {
  "auth/email-already-in-use": "adDolu", "auth/credential-already-in-use": "adDolu",
  "auth/invalid-credential": "sifreYanlis", "auth/wrong-password": "sifreYanlis", "auth/user-not-found": "sifreYanlis",
  "auth/invalid-email": "sifreYanlis", "auth/weak-password": "sifreKisa", "auth/too-many-requests": "cokDeneme",
  "auth/network-request-failed": "agYok", "auth/popup-blocked": "pencereEngel"
};
async function girisDene(is) {
  if (girisSuruyor) return;
  girisSuruyor = true;
  const dugmeler = giris.querySelectorAll("button");
  dugmeler.forEach(b => b.disabled = true);
  al("girisHata").textContent = "";
  try { if (await is()) girisKapat(); }
  catch (e) {
    if (!/popup-closed|cancelled-popup/.test(e.code)) {
      console.warn("Giriş hatası:", e);
      al("girisHata").textContent = m[GIRIS_HATASI[e.code]] || m.girisHata;
    }
  }
  dugmeler.forEach(b => b.disabled = false);
  girisSuruyor = false;
  profilDegisti();
}
al("googleGir").onclick = () => girisDene(() => Bulut.googleGir());
al("girisForm").onsubmit = e => {
  e.preventDefault();
  const ad = al("adGir").value.trim().replace(/ +/g, " "), sifre = al("sifreGir").value;
  const hata = girisYeni && isimHatasi(ad) || (!ad ? m.isimKural : sifre.length < 6 ? m.sifreKisa : "");
  al("girisHata").textContent = hata;
  if (hata) return al(ad && !(girisYeni && isimHatasi(ad)) ? "sifreGir" : "adGir").focus();
  girisDene(() => girisYeni ? Bulut.hesapAc(ad, sifre) : Bulut.adlaGir(ad, sifre));
};

// ---------- İsim ve profil düzenleme ----------
const ISIM = /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_.-][A-Za-z0-9ÇĞİÖŞÜçğıöşü _.-]{1,14}[A-Za-z0-9ÇĞİÖŞÜçğıöşü_.-]$/;
const isimHatasi = s => /^guest/i.test(s) ? m.isimGuest : ISIM.test(s) ? "" : m.isimKural;
const kimlik = al("kimlik");
let kimlikTamam = null, kimlikZorunlu = false, secilenResim = 0, secilenCerceve = 0;

// Birlikten yeterince olunca resmi açılır ve hep açık kalır; neyin açıldığını sunucu denetler
const birlikAdi = n => n > birlikler.length ? m.elBirlik[n - 1 - birlikler.length] : m.birlik[n - 1];
const resimAcik = (k, n) => !n || n === k.resim || (k.rk || []).includes(n);
let resimYaziliyor = false, resimBekle = 0;
async function resimTik() {
  const k = window.Bulut && Bulut.kisi();
  if (!k || duruyor || atildi || document.hidden || resimYaziliyor || Date.now() < resimBekle || !resimAcilan(k).length) return;
  resimYaziliyor = true;
  try {
    const yeni = await Bulut.resimAc();
    if (yeni.length) bildir(yeni.length === 1 ? m.resimYeni(birlikAdi(yeni[0])) : m.resimCok(yeni.length));
    if (kimlik.open) resimSec();
  } catch (e) {
    console.warn("Resim açılamadı:", e);
    resimBekle = Date.now() + 600000;
  }
  resimYaziliyor = false;
}
function resimSec() {
  const k = Bulut.kisi();
  if (!k) return;
  al("resimler").innerHTML = Array.from({length: birlikler.length + elmaslar.length + 1}, (_, i) => {
    const n = i > birlikler.length ? i : i ? BIRLIK_SIRASI[i - 1] + 1 : 0; // sonda Diamond birlikleri
    const acik = resimAcik(k, n), pay = acik ? 0 : Math.min(1, resimSayi(o || k, n) / resimGerek(n));
    return `<button type="button" role="radio" data-resim="${n}" aria-checked="${n === secilenResim}"${acik ? "" : ` class="kilitli" aria-disabled="true" style="--pay:${Math.floor(pay * 100)}%"`}
      aria-label="${n ? birlikAdi(n) : m.varsayilanResim}">${resim(n)}${acik ? "" : "<i>🔒</i>"}</button>`;
  }).join("");
}
// Ulaşılan Age'lerin çerçeveleri seçilebilir; ilk kutu çerçeveyi çıkarır
function cerceveSec() {
  const k = Bulut.kisi(), takili = cercevesi(k);
  al("cerceveler").innerHTML = Array.from({length: CAG_SON + 1}, (_, n) => {
    const acik = n <= cagi(k) || n === takili;
    return `<button type="button" role="radio" data-cerceve="${n}" aria-checked="${n === secilenCerceve}"${acik ? "" : ' class="kilitli" aria-disabled="true"'}
      aria-label="${n ? "Age " + n : m.cerceveYok}"><span class="cerceveKutu">${resim(secilenResim)}${Cizim.cerceve(n)}</span><small>${n ? "Age " + n : m.cerceveYok}</small>${acik ? "" : "<i>🔒</i>"}</button>`;
  }).join("");
}
al("cerceveler").onclick = e => {
  const d = e.target.closest("[data-cerceve]");
  if (!d) return;
  const n = Number(d.dataset.cerceve), kilitli = d.classList.contains("kilitli");
  al("cerceveNot").textContent = kilitli ? m.cerceveKilit(n) : m.cerceveNot;
  al("cerceveNot").className = "not" + (kilitli ? " uyar" : "");
  if (kilitli) return;
  secilenCerceve = n;
  al("cerceveler").querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", b === d));
};

function kimlikAc({zorunlu, k}) {
  kimlikZorunlu = zorunlu;
  al("kimlikBaslik").textContent = zorunlu ? m.isimSec : m.profilDuzenle;
  al("kimlikNot").textContent = zorunlu ? m.isimNeden : Bulut.isimKilitli() ? m.isimKilitli : "";
  al("isimGir").disabled = !zorunlu && Bulut.isimKilitli();
  al("isimGir").value = k && !(zorunlu && /^guest/i.test(k.isim)) ? k.isim : "";
  al("isimHata").textContent = "";
  al("kimlikEk").hidden = zorunlu;
  al("kimlikVazgec").hidden = zorunlu;
  if (!zorunlu) {
    al("bioGir").value = k.bio;
    secilenResim = k.resim;
    al("resimNot").textContent = m.resimNot(RESIM_SAYI);
    al("resimNot").className = "not";
    resimSec();
    secilenCerceve = cercevesi(k);
    al("cerceveNot").textContent = m.cerceveNot;
    al("cerceveNot").className = "not";
    cerceveSec();
  }
  if (zorunlu) { if (!kimlik.open) kimlik.showModal(); } else pencereAc(kimlik);
  return new Promise(r => { kimlikTamam = r; });
}
// Google hesabıyla ilk kez giren herkes bir isim seçmek zorunda
const isimSor = () => kimlikAc({zorunlu: true, k: Bulut.kisi()}).then(s => s.isim);
al("resimler").onclick = e => {
  const d = e.target.closest("[data-resim]");
  if (!d) return;
  const n = Number(d.dataset.resim), kilitli = d.classList.contains("kilitli");
  al("resimNot").textContent = !kilitli ? n ? birlikAdi(n) : m.varsayilanResim
    : m.resimKilit(birlikAdi(n), yaz(Math.min(resimSayi(o, n), resimGerek(n))), resimGerek(n));
  al("resimNot").className = "not" + (kilitli ? " uyar" : "");
  if (kilitli) return;
  secilenResim = n;
  al("resimler").querySelectorAll("button").forEach(b => b.setAttribute("aria-checked", b === d));
  cerceveSec(); // çerçeveler yeni resmin üstünde görünsün
};
al("kimlikForm").onsubmit = e => {
  e.preventDefault();
  const isim = al("isimGir").value.trim().replace(/ +/g, " "), hata = al("isimGir").disabled ? "" : isimHatasi(isim);
  al("isimHata").textContent = hata;
  if (hata) return al("isimGir").focus();
  kimlik.close();
  kimlikTamam({isim, bio: al("bioGir").value.trim().replace(/\s+/g, " ").slice(0, 120), resim: secilenResim, cerceve: secilenCerceve});
};
al("kimlikVazgec").onclick = () => kimlik.close();
kimlik.addEventListener("cancel", e => { if (kimlikZorunlu) e.preventDefault(); });
// Bazı tarayıcılar ikinci Esc'te yine de kapatır: zorunluysa geri aç
kimlik.addEventListener("close", () => {
  if (kimlikZorunlu && isimHatasi(al("isimGir").value.trim())) kimlik.showModal();
});

async function profilDuzenle() {
  if (!Bulut.kisi() || duruyor || kimlik.open) return;
  // Son alınan birliklerin resimleri de açılmış olsun
  await Promise.race([Bulut.esitle().then(resimTik), new Promise(r => setTimeout(r, 1200))]);
  const k = Bulut.kisi();
  if (!k || duruyor || kimlik.open) return;
  const y = await kimlikAc({k});
  // Yalnız değişenler gider: pencere açıkken ismi sahip değiştirdiyse geri alınmaz
  const alan = {};
  for (const a of ["isim", "bio", "resim"]) if (y[a] !== k[a]) alan[a] = y[a];
  // Bulunduğu Age'in çerçevesini seçen, sonraki Age'e geçince onunkini takar
  if (y.cerceve !== cercevesi(k)) alan.ce = y.cerceve === cagi(k) ? CERCEVE_OTO : y.cerceve;
  if (!Object.keys(alan).length) return;
  try {
    await Bulut.profilYaz(alan);
    Gorev.olay("profil");
  } catch (e) { bildir(m.kayitHata); }
  liderBellek = {};
  profilDegisti();
}

// Hesapta da cihazda da oyun varsa hangisiyle devam edileceğini sorar
function kayitSec(hesap, misafir) {
  const ozet = (d, ad, secim) => `<button type="button" data-secim="${secim}"><b>${ad}${cagRozet(d)}</b>
    <span>${m.altin}: ${paraYaz(d.para)}</span><span>${m.guc}: ${gucYaz(d.guc)}</span>
    <span>${m.esyalar}: ${d.esya}/${TOPLAM_ESYA + 1}</span><span>${m.dunyaKisa}: ${yuzdeYaz(d.yuzde)}</span></button>`;
  al("secenekler").innerHTML = ozet(hesap, m.hesaptaki, "hesap") + ozet(misafir, m.buradaki, "misafir");
  const d = al("secim");
  pencereAc(d);
  return new Promise(r => {
    let secilen = null;
    al("secenekler").onclick = e => {
      const s = e.target.closest("[data-secim]");
      if (!s || !confirm(s.dataset.secim === "hesap" ? m.secimHesap : m.secimMisafir)) return;
      secilen = s.dataset.secim;
      d.close();
    };
    al("secimVazgec").onclick = () => d.close();
    d.addEventListener("close", () => r(secilen), {once: true});
  });
}

// Age 2 ve sonrası ismin yanında küçük bir etiketle görünür
const cagRozet = d => cagi(d) > 1 ? ` <small class="cagRozet c${cagi(d)}">Age ${cagi(d)}</small>` : "";
// ---------- Profil ----------
const istatistik = d => [...(elmasVar(d) ? [["Diamond", elmasYaz(elmasi(d))]] : []), [m.para, paraYaz(d.para)], [m.guc, gucYaz(d.guc)], [m.esya, `${d.esya}/${TOPLAM_ESYA + 1}`]];
function profilIc(d, benim) {
  const esyalar = [];
  if (d.ultra) esyalar.push(`<li class="var ultraKutu" style="--renk:#ffe9b0">${Cizim.ultra()}<span>Ultra Item</span></li>`);
  for (let i = nadir.length - 1; i >= 0; i--) for (let t = 0; t < turSayisi(i); t++) {
    const n = d.kol[i + "-" + t];
    if (n) esyalar.push(esyaKutu(i, t, n));
  }
  return `<div class="profilUst cag${cagi(d)}">
      <${benim ? 'button type="button" id="resimDegis" aria-label="' + m.profilDuzenle + '"' : "div"} class="portre">${cerceveli(d)}</${benim ? "button" : "div"}>
      <div><h3>${kacis(d.isim)}${cagRozet(d)}</h3>${Unvan.etiket(d)}<p class="bio">${d.bio ? kacis(d.bio) : benim ? m.bioYok : ""}</p>
      ${benim ? `<button type="button" id="profilDuzenle" class="ikincil">${m.profilDuzenle}</button>` : ""}</div>
    </div>
    <div class="klanYer"></div>
    <dl class="sayilar${elmasVar(d) ? " elmasli" : ""}">${istatistik(d).map(([ad, n]) => `<div><dt>${ad}</dt><dd>${n}</dd></div>`).join("")}</dl>
    <div class="dunyaPay cag${cagi(d)}"><p>${m.dunyaPay(yuzdeYaz(d.yuzde))}</p><div class="bar"><div style="width:${d.yuzde}%"></div></div></div>
    ${Devlet.rozet(d.yuzde)}
    <details class="profilCanta"${benim && gorunum.grup.profil ? " open" : ""}><summary><b>${m.envanter}</b><span>${d.esya}/${TOPLAM_ESYA + 1}</span><i>${enNadir(d)}</i></summary>
    ${esyalar.length ? `<ul class="esyaIzgara">${esyalar.join("")}</ul>` : `<p class="bosYazi">${benim ? m.bos : m.bosBaska}</p>`}</details>`;
}
// Kapalı envanterin başlığında görünen en nadir üç eşya
function enNadir(d) {
  const k = Object.keys(d.kol).map(a => a.split("-").map(Number)).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  return k.slice(0, 3).map(([i, t]) => Cizim.kucuk(i, t)).join("");
}
const profilAcik = () => al("p-profil").offsetParent !== null;
function profilDegisti() {
  hesapCiz();
  const k = Bulut.kisi();
  if (!k || !o || !profilAcik()) return;
  al("profil").innerHTML = profilIc(Object.assign({}, k, o), true);
  Klan.profileYaz(al("profil").querySelector(".klanYer"), k);
  al("profilDuzenle").onclick = al("resimDegis").onclick = profilDuzenle;
  al("profil").querySelector(".profilCanta").ontoggle = e => { gorunum.grup.profil = e.target.open; gorunumKaydet(); };
}
// Sayılar oyun ilerledikçe canlı değişir
function profilSay() {
  if (!o || !profilAcik()) return;
  const dd = al("profil").querySelectorAll("dd");
  istatistik(o).forEach(([, n], i) => { if (dd[i] && dd[i].textContent !== n) dd[i].textContent = n; });
}
function oyuncuAc(d) {
  if (d.uid !== Bulut.kisi().uid) Gorev.olay("bak");
  al("oyuncuIc").innerHTML = profilIc(d, false);
  Sosyal.profileEkle(d);
  Klan.profileYaz(al("oyuncuIc").querySelector(".klanYer"), d);
  pencereAc(al("oyuncu"), true);
}
al("oyuncuKapat").onclick = () => al("oyuncu").close();

// ---------- Liderlik tablosu ----------
const TABLOLAR = [["guc", "ik-guc", gucYaz], ["esya", "ik-canta", n => `${n}/${TOPLAM_ESYA + 1}`], ["maxPara", "ik-altin", (n, d) => d.et > 0 ? `<svg class="ik"><use href="#ik-elmas"/></svg> ${elmasYaz(d.et)}` : paraYaz(n)],
  ["klan", "ik-klan", (n, k) => gucYaz(k.toplam)]];
// Para tablosunda önce Diamond kazananlar (kazandıkları Diamond'a göre), altta altınlar
async function paraSirala(boy) {
  const elmasli = (await Bulut.siralama("et", boy)).filter(d => d.et > 0);
  if (elmasli.length >= boy) return elmasli;
  const var_ = new Set(elmasli.map(d => d.uid));
  return elmasli.concat((await Bulut.siralama("maxPara", boy)).filter(d => !var_.has(d.uid))).slice(0, boy);
}
const BOYLAR = [5, 20, 100];
let liderBellek = {}, liderBoy = {guc: 0, esya: 0, maxPara: 0, klan: 0}, liderIstek = 0;

function liderCiz() {
  const ben = Bulut.kisi();
  al("lider").innerHTML = TABLOLAR.map(([alan, simge, goster]) => {
    const b = liderBellek[alan], boy = BOYLAR[liderBoy[alan]];
    const klan = alan === "klan", bizim = klan && Klan.benimki();
    const satir = (d, sira) => `<li${(klan ? bizim && d.id === bizim.id : ben && d.uid === ben.uid) ? ' class="ben"' : ""}><button type="button" data-tablo="${alan}" data-sira="${sira}">
      <span class="sira s${sira + 1}">${sira + 1}</span><span class="kucukResim">${klan ? Arma.svg(d) : cerceveli(d)}</span>
      <span class="ad"><span>${kacis(d.isim)}</span>${klan ? `<small class="klanKac">${Object.keys(d.uye).length}/${KLAN_KISI}</small>` : cagRozet(d) + Unvan.etiket(d)}</span><b>${goster(d[alan], d)}</b></button></li>`;
    const liste = b && b.veri.slice(0, boy);
    const benimki = klan ? bizim : ben, icinde = benimki && liste && liste.some(d => klan ? d.id === bizim.id : d.uid === ben.uid);
    const daha = b && b.veri.length >= boy && liderBoy[alan] < BOYLAR.length - 1;
    return `<section class="tablo"><h3><svg class="ik"><use href="#${simge}"/></svg>${m.tablo[alan]}<small>${m.ilk(boy)}</small></h3>
      ${!b ? `<p class="bosYazi">${m.yukleniyor}</p>` : b.hata ? `<p class="bosYazi">${m.tabloHata}</p>` : liste.length ? `<ol>${liste.map(satir).join("")}</ol>` : `<p class="bosYazi">${m.klanYok}</p>`}
      ${benimki && b && !b.hata && !icinde ? `<p class="benAlt">${kacis(benimki.isim)} <b>${goster(benimki[alan], benimki)}</b></p>` : ""}
      ${b && !b.hata && (daha || liderBoy[alan]) ? `<div class="dugmeler">
        ${daha ? `<button type="button" class="ikincil" data-genis="${alan}">${m.genislet(BOYLAR[liderBoy[alan] + 1])}</button>` : ""}
        ${liderBoy[alan] ? `<button type="button" class="ikincil" data-dar="${alan}">${m.daralt}</button>` : ""}</div>` : ""}</section>`;
  }).join("");
}
// Tablolar bir dakika bellekte kalır, Firebase boşuna yorulmaz
async function liderYukle() {
  if (!Bulut.kisi() || al("p-lider").offsetParent === null) return;
  const istek = ++liderIstek;
  liderCiz();
  await Promise.all(TABLOLAR.map(async ([alan]) => {
    const boy = BOYLAR[liderBoy[alan]], b = liderBellek[alan];
    if (b && !b.hata && b.boy >= boy && Date.now() - b.zaman < 60000) return;
    try { liderBellek[alan] = {boy, zaman: Date.now(), veri: await (alan === "maxPara" ? paraSirala(boy) : alan === "klan" ? Bulut.klanSirala(boy) : Bulut.siralama(alan, boy))}; }
    catch (e) {
      console.warn("Tablo okunamadı:", e);
      if (!b) liderBellek[alan] = {boy, zaman: 0, hata: true, veri: []};
    }
  }));
  if (istek === liderIstek) liderCiz();
}
al("lider").onclick = e => {
  const d = e.target.closest("button");
  if (!d) return;
  const {genis, dar: kucult, tablo, sira} = d.dataset;
  if (genis) { liderBoy[genis]++; liderYukle(); }
  else if (kucult) { liderBoy[kucult] = 0; liderCiz(); }
  else if (tablo === "klan") Klan.ac(liderBellek.klan.veri[sira].id);
  else oyuncuAc(liderBellek[tablo].veri[sira]);
};
setInterval(() => { if (!document.hidden) liderYukle(); }, 65000);
