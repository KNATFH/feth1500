// Firebase bağlantısı: kimlik, sunucu kaydı, tek oturum ve liderlik sorguları.
// Kaydı firestore.rules denetler; buradaki hiçbir değer kendiliğinden kabul edilmez.
import {ayar, AD_ALANI} from "./firebase-ayar.js?v=40";

const SURUM = "https://www.gstatic.com/firebasejs/12.0.0/firebase-";
const HAMLE_ARASI = 25000;  // hamleler en geç bu kadar sonra gönderilir
const NABIZ = 240000;       // hamle olmasa da bu kadar sürede bir kayıt
const oturum = Math.random().toString(36).slice(2) + Date.now().toString(36);
const bekle = ms => new Promise(r => setTimeout(r, ms));

const ASKI = "ASKI"; // sahibin askıya aldığı hesabın oturumu
const askidaMi = d => !!d && d.oturum === ASKI;

let yetki, db, uyg, auth, depo;
let kullanici = null, belge = null, dinleme = null, varlikDinleme = null, uyariDinleme = null, kilitDinleme = null, dostDinleme = null, klanDinleme = null, isimKilitli = false, kuyruk = [], calisiyor = null, istek = null;
let sonNabiz = Date.now(), deneme = 0, baglaniyor = null, tasinacak = null, tazeleniyor = false;

const oyunBelgesi = (uid = kullanici.uid, d = depo) => db.doc(d, "oyun", uid);
const varlikBelgesi = () => db.doc(depo, "varlik", kullanici.uid);
const misafirMi = () => !kullanici || kullanici.isAnonymous;
// Giriş adı: büyük küçük harf, Türkçe harf ve boşluk farkı aranmaz
const HARF = {ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u"};
const girisAdi = ad => ad.trim().replace(/İ/g, "i").toLowerCase().replace(/[çğıöşü]/g, h => HARF[h]).replace(/[ _.-]+/g, "_");
const adEposta = ad => "o." + girisAdi(ad) + AD_ALANI;
const durumAl = d => { // sunucu kaydından oyunun durumu
  const y = {};
  for (const k of Object.keys(yeniOyun(0))) y[k] = d[k];
  y.gk = d.gk || 0; // hiç birleştirmemiş oyuncunun kaydında yoktur
  y.ordu = birlikler.map((_, i) => d.ordu[i] || 0);
  y.cag = cagi(d);  // Age 1'de kayıtta yoktur
  y.el = d.el || elmaslar.map(() => 0); // Diamond alanları ilk Diamond birliğine kadar yoktur
  for (const k of ["et", "es", "ev"]) y[k] = d[k] || 0;
  return y;
};

// ---------- Kayıt kuyruğu ----------
// gk ve gt (Golden Case sayısı ve tohumu) kayda ilk birleştirmede girer
function veri(temel, adim, sira) {
  const y = Object.assign({}, temel, adim.alan, {
    tohum: adim.yenile ? db.serverTimestamp() : temel.tohum,
    zaman: db.serverTimestamp(), sira, tur: adim.tur});
  if (adim.tur === "d") y.gz = db.serverTimestamp();
  if (adim.tur === "w") y.cz = db.serverTimestamp();
  if (adim.tur === "f") y.uz = db.serverTimestamp();
  if (adim.tur === "o" && y.mo.length === 4) y.mg = db.serverTimestamp(); // üçlünün ilk oyunu
  if (adim.tur === "x" || (adim.tur === "m" || "dw".includes(adim.tur) && adim.alan.gk) && !temel.gt) y.gt = db.serverTimestamp();
  if (!y.gt) delete y.gk;
  if (!(y.cag > 1)) delete y.cag;
  if (!(y.el && y.el[0])) for (const k of ["el", "et", "es", "ev"]) delete y[k];
  // Özel birlik alınmadıkça listede yerleri de yoktur. Diamond'ı olanın ordusu ilk asker
  // alımında 24'e uzar ve öyle kalır; başka adımlar listenin boyuna dokunamaz
  const uzun = adim.tur === "a" ? !!temel.el : !"su".includes(adim.tur) && !!temel.ordu && temel.ordu.length > OZEL_ILK;
  if (!uzun && y.ordu.slice(OZEL_ILK).every(n => !n)) y.ordu = y.ordu.slice(0, OZEL_ILK);
  return y;
}

function oku(d) { // sunucudan gelen kayıt
  belge = d;
  if (d.zaman) Kayit.saat(d.zaman.toMillis());
}
// Yazma sürerken sunucu saatleri boş gelir: kesinleşmiş kayıt beklenir
const SAATLER = ["zaman", "tohum", "gt", "gz", "mg", "cz", "uz"];
const kesin = (b, d) => !b.metadata.hasPendingWrites && d.zaman && d.tohum && SAATLER.every(k => d[k] !== null);
async function sunucudanOku(uid) {
  for (let n = 0; n < 20; n++) {
    const b = await db.getDocFromServer(oyunBelgesi(uid)), d = b.exists() ? b.data() : null;
    if (!d || kesin(b, d)) return d;
    await bekle(200);
  }
  throw Error("kayıt kesinleşmedi");
}

// Telefon uyuyunca ya da sekme arkada kalınca bağlantı haber vermeden ölebilir; o zaman yazılan
// hiçbir şeye cevap gelmez ve oyun donar. Bağlantı kapatılıp yeniden açılır, bekleyen yazmalar
// yeni bağlantıdan gider. Aynı yazma iki kez ulaşırsa ikincisini sıra numarası durdurur.
async function tazele() {
  if (tazeleniyor || !depo) return;
  tazeleniyor = true;
  try {
    await db.disableNetwork(depo);
  } catch (e) { console.warn("Bağlantı kapatılamadı:", e); }
  try {
    await db.enableNetwork(depo);
  } catch (e) { console.warn("Bağlantı açılamadı:", e); }
  tazeleniyor = false;
}
async function gonder(adim) {
  const hedef = belge.sira + 1;
  let gec = setTimeout(function bekledi() {
    durumYaz("cevrimdisi");
    if (!document.hidden) tazele();
    gec = setTimeout(bekledi, 20000);
  }, 7000);
  try {
    await db.setDoc(oyunBelgesi(), veri(belge, adim, hedef));
  } finally { clearTimeout(gec); }
  for (let n = 0; n < 20 && belge.sira < hedef; n++) await bekle(50);
  if (belge.sira < hedef) oku(await sunucudanOku());
  durumYaz("kayitli");
}

// Bizim adımımızın sırasını kontrol paneli kapmış (isim değişmiş): adım yeniden gider
const sahipYazdi = (d, hedef) => d.sira === hedef && d.tur === "y";

// Adımlar sırayla, birer birer gider
function isle() {
  if (calisiyor) return calisiyor;
  calisiyor = (async () => {
    while (kuyruk.length && !atildi && belge) {
      const hedef = belge.sira + 1;
      try {
        await gonder(kuyruk[0]);
        deneme = 0;
      } catch (e) {
        if (e.code !== "permission-denied") { // ağ ya da kota sorunu: aynı adım yeniden denenir
          durumYaz(e.code === "resource-exhausted" ? "sunucuDolu" : "cevrimdisi");
          await bekle(Math.min(60000, 3000 * 2 ** deneme++));
          const d = await sunucudanOku().catch(() => null);
          if (d && d.oturum !== oturum) { devret(d); break; }
          if (!d || d.sira < hedef) continue;
          oku(d);
          if (sahipYazdi(d, hedef)) continue;
        } else {
          const d = await sunucudanOku().catch(() => null);
          if (!d) { await bekle(3000); continue; }
          if (d.oturum !== oturum) { devret(d); break; }
          if (sahipYazdi(d, hedef)) { oku(d); continue; }
          if (d.sira < hedef) { // sunucu kabul etmedi: sunucudaki kayıt geçerlidir
            console.warn("Kayıt reddedildi:", kuyruk[0].tur);
            const atilan = kuyruk;
            kuyruk = [];
            oku(d);
            Kayit.kur(durumAl(d), d.tohum.toMillis());
            atilan.forEach(a => a.hata && a.hata(e));
            bildir(m.esitlendi);
            guncelle();
            surumBak(); // sayfa eskiyse sunucunun yeni kurallarını bilmiyordur
            break;
          }
          oku(d);
        }
      }
      const biten = kuyruk.shift();
      if (biten.yenile) Kayit.tohumGeldi(belge.tohum.toMillis());
      if (biten.tamam) biten.tamam();
      yedekle();
    }
  })().finally(() => {
    calisiyor = null;
    // Döngü biterken eklenen adım kuyrukta beklemesin
    if (kuyruk.length && belge && !atildi) isle();
  });
  return calisiyor;
}
// Sıradaki hamleleri paketleyip gönderir
async function esitle() {
  if (atildi || !belge || !Kayit.hazir()) return;
  clearTimeout(istek);
  istek = null;
  sonNabiz = Date.now();
  if (kuyruk.length) await isle();
  if (atildi || !belge) return;
  kuyruk.push(...Kayit.paketle());
  await isle();
}
function iste() {
  yedekle();
  if (Kayit.tohumBitti() || Kayit.dolu()) esitle();
  else if (!istek) istek = setTimeout(esitle, HAMLE_ARASI);
}
const adimEkle = (tur, alan, ek) => new Promise((tamam, hata) => {
  kuyruk.push(Object.assign({tur, alan, tamam, hata}, ek));
  isle();
});

// Kayit.ozel adımlarını gönderir; sunucu onaylayınca kazanılanı verir: {altin, elmas}
function ozelGonder(tur, f) {
  clearTimeout(istek);
  istek = null;
  const {adimlar, kazanc} = Kayit.ozel(tur, f), son = adimlar[adimlar.length - 1];
  return new Promise((tamam, hata) => {
    son.tamam = () => tamam(kazanc);
    son.hata = hata;
    kuyruk.push(...adimlar);
    isle();
  });
}

// Ekrana dönüldü. Uzun aradan sonra bağlantı yenilenir; kaydın cevabı sunucunun saatini de
// getirir (telefon uyurken sayfanın kendi saati durur), böylece biriken kasalar hemen görünür
async function don(ms) {
  if (ms > 8000) await tazele();
  await Promise.race([esitle(), bekle(8000)]);
}
// Yeni sürüm yayınlandıysa sayfayı bir kez yeniler
async function surumBak() {
  try {
    const no = s => Number((/bulut\.js\?v=(\d+)/.exec(s) || [])[1]) || 0;
    const y = await fetch("index.html?surum=" + Date.now(), {cache: "no-store"});
    const yeni = y.ok ? no(await y.text()) : 0;
    if (yeni <= no(import.meta.url) || !no(import.meta.url) || sessionStorage.getItem("fetihSurum") === String(yeni)) return;
    sessionStorage.setItem("fetihSurum", yeni);
    await Promise.race([esitle(), bekle(4000)]);
    yedekle();
    location.reload();
  } catch (e) { console.warn("Sürüm bakılamadı:", e); }
}

// ---------- Yedek ----------
const yedekAnahtari = () => "fetih6-" + kullanici.uid;
function yedekle() {
  if (atildi || !belge || kuyruk.length || !Kayit.hazir()) return;
  try {
    localStorage.setItem(yedekAnahtari(), JSON.stringify(
      Object.assign(Kayit.yedek(), {sira: belge.sira, oturum})));
  } catch (e) {}
}
function yedekOku(d) {
  try {
    const y = JSON.parse(localStorage.getItem(yedekAnahtari()));
    if (y && y.sira === d.sira && y.oturum === d.oturum) return y;
  } catch (e) {}
  return null;
}

// ---------- Bağlanma ----------
// Yeni kayıt açarken sunucunun saatini bilmek gerekir
async function sunucuSaati() {
  try {
    const y = await fetch("index.html?saat=" + Date.now(), {method: "HEAD", cache: "no-store"});
    const t = Date.parse(y.headers.get("date"));
    if (t) return t;
  } catch (e) {}
  return Date.now() - 2000;
}
// Yeniden denerken aynı isim bir daha sorulmaz
let yazilanIsim = {}, yeniIsim = "";
async function isimAl() {
  const uid = kullanici.uid;
  if (yazilanIsim.uid !== uid) yazilanIsim = {uid, isim: yeniIsim || await isimSor()};
  yeniIsim = "";
  return yazilanIsim.isim;
}
async function yeniKayit(profil) {
  const simdi = await sunucuSaati();
  let tur = "s", alan = yeniOyun(simdi);
  const b = await db.getDocFromServer(db.doc(depo, "oyuncular", kullanici.uid));
  if (b.exists()) { tur = "e"; alan = eskiKayit(b.data().kayit, simdi); }
  const temel = Object.assign({oturum}, profil);
  await db.setDoc(oyunBelgesi(), veri(temel, {tur, alan, yenile: true}, 1));
}

// Hesabı olmayan herkes giriş ekranını görür. Kaydı olan eski misafirin oyunu
// arkada açılır; hesap açınca aynı kayıtla devam eder.
function girisEkrani() {
  if (!belge) beklemeEkrani(m.girisGerek);
  girisAc(belge);
}
async function baglan() {
  birak();
  if (!kullanici) return girisEkrani();
  durumYaz("baglaniyor");
  let d = await sunucudanOku();
  if (askidaMi(d)) return askida();
  if (tasinacak && !misafirMi()) d = await misafiriTasi(d);
  if (!d) {
    if (misafirMi()) return girisEkrani();
    await yeniKayit({isim: await isimAl(), bio: "", resim: 0});
    d = await sunucudanOku();
  }
  const yedek = yedekOku(d);
  if (d.oturum !== oturum) {
    // Bu cihaz oyunu devralır; başka yerde açıksa orası kapanır
    await db.setDoc(oyunBelgesi(), veri(d, {tur: "g", alan: {oturum}}, d.sira + 1));
    d = await sunucudanOku();
  }
  if (d.ordu.length < OZEL_ILK) { // yeni birliklerden önceki kayıt
    await db.setDoc(oyunBelgesi(), veri(d, {tur: "a", alan: birlikEkle(durumAl(d))}, d.sira + 1));
    d = await sunucudanOku();
  }
  kuyruk = [];
  oku(d);
  Kayit.kur(durumAl(d), d.tohum.toMillis());
  if (yedek) Kayit.yedektenAl(yedek);
  dinle();
  durumYaz("kayitli");
  kimlikYaz();
  await oyunAcildi();
  if (yedek && Kayit.bekleyen()) iste();
  if (misafirMi()) return girisEkrani();
  girisKapat();
  if (/^guest/i.test(belge.isim)) await adVer();
}
// Hesabın adı ve e-postası yalnızca oyunun sahibinin panelinde görünür (yonetim.html)
let kimligiYazilan = "";
async function kimlikYaz() {
  const k = kullanici, yol = document.getElementById("panelYolu");
  if (misafirMi()) { yol.hidden = true; kimligiYazilan = ""; }
  if (misafirMi() || kimligiYazilan === k.uid) return;
  kimligiYazilan = k.uid;
  try {
    const eposta = (await k.getIdTokenResult()).claims.email || "";
    const google = k.providerData.find(p => p.providerId === "google.com");
    await db.setDoc(db.doc(depo, "kimlik", k.uid), {eposta,
      ad: (google && google.displayName || k.displayName || "").slice(0, 80), giris: db.serverTimestamp()});
  } catch (e) { console.warn("Kimlik yazılamadı:", e); }
  // Kimlikleri sunucu yalnız oyunun sahibine okutur; okuyabilene panel düğmesi görünür
  const sahip = await db.getDocFromServer(db.doc(depo, "kimlik", k.uid)).then(() => true, () => false);
  if (kullanici === k) yol.hidden = !sahip;
}
// Hesabın adı yoksa oyuna isim yazmadan devam edilmez
async function adVer() {
  const isim = await isimSor();
  await adimEkle("p", {isim});
  profilDegisti();
}

function dinle() {
  dinleme = db.onSnapshot(oyunBelgesi(), {includeMetadataChanges: true}, b => {
    if (!b.exists() || b.metadata.fromCache) return;
    const d = b.data();
    if (!kesin(b, d) || !belge || d.sira < belge.sira) return;
    if (d.oturum !== oturum) return devret(d);
    const adi = belge.isim;
    oku(d);
    if (adi !== d.isim) profilDegisti();
  }, e => console.warn("Dinleme hatası:", e));
  // Atılan cihaz "hâlâ oyunda mısın?" diye sorarsa yanıtla
  varlikDinleme = db.onSnapshot(varlikBelgesi(), b => {
    const d = b.exists() && b.data();
    if (d && !atildi && belge && d.soru !== d.cevap)
      db.setDoc(varlikBelgesi(), {soru: d.soru, cevap: d.soru}).catch(() => {});
  }, e => console.warn("Varlık hatası:", e));
  // Oyunun sahibinden gelen uyarı, okununca panele "okundu" olarak döner
  const yol = db.doc(depo, "uyari", kullanici.uid);
  uyariDinleme = db.onSnapshot(yol, b => {
    const d = b.exists() && b.data();
    if (!d || d.okundu || b.metadata.hasPendingWrites) return uyariGoster(null);
    uyariGoster(d, () => db.setDoc(yol, Object.assign({}, d, {okundu: db.serverTimestamp()})));
  }, e => console.warn("Uyarı hatası:", e));
  // Sahip isim değiştirme hakkını kapattıysa isim kutusu kilitlenir
  kilitDinleme = db.onSnapshot(db.doc(depo, "kilit", kullanici.uid), b => { isimKilitli = b.exists(); },
    e => console.warn("Kilit hatası:", e));
  // Arkadaşlar, istekler ve okunmamış mesajlar tek sorguyla canlı gelir
  dostDinleme = db.onSnapshot(db.query(db.collection(depo, "dost"), db.where("uyeler", "array-contains", kullanici.uid)),
    s => Sosyal.geldi(s.docs.map(b => Object.assign({id: b.id}, b.data({serverTimestamps: "estimate"})))),
    e => console.warn("Arkadaş listesi okunamadı:", e));
  klanDinleme = klanDinle();
}
// ---------- Klan ----------
const klanBelgesi = id => db.doc(depo, "klan", id);
const uyelikBelgesi = uid => db.doc(depo, "klanUye", uid);
const davetBelgesi = (id, uid) => db.doc(depo, "klanDavet", id + "~" + uid);
// Oyuncunun klanı, klanına gelen istekler (yalnız lidere) ve oyuncuya gelen davetler
function klanDinle() {
  const ben = kullanici.uid, kesin = {includeMetadataChanges: true};
  let klanKes = null, istekKes = null, simdiki = "";
  const istekBirak = () => { if (istekKes) istekKes(); istekKes = null; };
  const klanBirak = () => { if (klanKes) klanKes(); klanKes = null; istekBirak(); };
  const uyeKes = db.onSnapshot(uyelikBelgesi(ben), kesin, b => {
    if (b.metadata.hasPendingWrites || b.metadata.fromCache) return;
    const id = b.exists() ? b.data().klan : "";
    if (id && id === simdiki) return;
    simdiki = id;
    klanBirak();
    if (!id) return Klan.geldi(null);
    klanKes = db.onSnapshot(klanBelgesi(id), kesin, k => {
      if (k.metadata.hasPendingWrites || k.metadata.fromCache || !k.exists()) return;
      const d = Object.assign({id}, k.data());
      if (d.lider !== ben) istekBirak();
      else if (!istekKes) istekKes = db.onSnapshot(db.collection(depo, "klan", id, "istek"),
        s => Klan.istekler(s.docs.map(x => x.id)), e => console.warn("Klan istekleri okunamadı:", e));
      Klan.geldi(d);
    }, e => console.warn("Klan okunamadı:", e));
  }, e => console.warn("Klan üyeliği okunamadı:", e));
  const davetKes = db.onSnapshot(db.query(db.collection(depo, "klanDavet"), db.where("uid", "==", ben)),
    s => Klan.davetler(s.docs.map(b => b.data())), e => console.warn("Klan davetleri okunamadı:", e));
  return () => { klanBirak(); uyeKes(); davetKes(); };
}
async function klanOku(id) {
  const b = await db.getDocFromServer(klanBelgesi(id));
  return b.exists() ? Object.assign({id}, b.data()) : null;
}
const gucOku = async uid => (await db.getDocFromServer(oyunBelgesi(uid))).data().guc;
const toplamGuc = uye => Object.values(uye).reduce((a, b) => a + b, 0);
// Klan belgesini değiştirir. Aynı anda başka biri de yazmışsa ya da güç değişmişse
// sunucu reddeder; güncel kayıtla yeniden denenir. f: yeni hali verir, null: gerek kalmadı
async function klanYaz(id, f) {
  for (let n = 0; ; n++) {
    const o = await klanOku(id);
    if (!o) return false;
    const b = db.writeBatch(depo), y = await f(Object.assign({}, o, {uye: Object.assign({}, o.uye)}), b);
    if (!y) return false;
    delete y.id;
    y.toplam = toplamGuc(y.uye);
    b.set(klanBelgesi(id), y);
    try { await b.commit(); return true; }
    catch (e) {
      if (e.code !== "permission-denied" || n > 1) throw e;
      await bekle(400 + Math.random() * 600);
    }
  }
}
const klanaEkle = (id, uid, ek) => klanYaz(id, async (y, b) => {
  if (y.uye[uid] !== undefined) return null;
  if (Object.keys(y.uye).length >= KLAN_KISI) throw Object.assign(Error("klan dolu"), {code: "dolu"});
  y.uye[uid] = await gucOku(uid);
  y.son = uid;
  b.set(uyelikBelgesi(uid), {klan: id});
  if (ek) ek(b);
  return y;
});
// Askıdaki hesap oynayamaz; askı kalkınca oyun kendiliğinden açılır
function askida() {
  birak();
  askiEkrani(!misafirMi());
  dinleme = db.onSnapshot(oyunBelgesi(), b => {
    if (!b.exists() || b.metadata.fromCache || askidaMi(b.data())) return;
    birak();
    beklemeEkrani(m.baglaniyor);
    basla();
  }, e => console.warn("Askı dinleme hatası:", e));
}
// Aynı hesapla oynayan öteki cihaz hâlâ oyunda mı? true, false ya da "bilinmiyor"
async function otekiOyunda() {
  if (!kullanici) return "bilinmiyor";
  const soru = Math.random().toString(36).slice(2), sinir = bekle(12000).then(() => "bilinmiyor");
  let kes = () => {};
  const sor = async () => {
    await db.setDoc(varlikBelgesi(), {soru, cevap: ""});
    const yanit = new Promise(r => {
      kes = db.onSnapshot(varlikBelgesi(), b => { if (b.exists() && b.data().cevap === soru) r(true); }, () => {});
    });
    return Promise.race([yanit, bekle(6000).then(() => false)]);
  };
  try { return await Promise.race([sor(), sinir]); }
  catch (e) { return "bilinmiyor"; }
  finally { kes(); }
}
function birak() {
  if (dinleme) dinleme();
  if (varlikDinleme) varlikDinleme();
  if (uyariDinleme) uyariDinleme();
  if (kilitDinleme) kilitDinleme();
  if (dostDinleme) dostDinleme();
  if (klanDinleme) klanDinleme();
  dinleme = varlikDinleme = uyariDinleme = kilitDinleme = dostDinleme = klanDinleme = null;
  Sosyal.temizle();
  Klan.temizle();
  isimKilitli = false;
  uyariGoster(null);
  belge = null;
  const atilan = kuyruk;
  kuyruk = [];
  atilan.forEach(a => a.hata && a.hata(Error("oturum kapandı")));
  clearTimeout(istek);
  istek = null;
}
function devret(d) {
  if (askidaMi(d)) return askida();
  birak();
  at();
}
let durum = "";
function durumYaz(d) {
  if (durum === d) return;
  durum = d;
  hesapCiz();
}

// Bağlantı kurulana kadar dener; oyun bu sırada bekleme ekranındadır
function basla() {
  if (baglaniyor) return baglaniyor;
  baglaniyor = (async () => {
    for (let n = 0; !atildi; n++) {
      try { await baglan(); return true; }
      catch (e) {
        console.warn("Bağlantı hatası:", e);
        beklemeEkrani(e.code === "resource-exhausted" ? m.sunucuDolu
          : e.code === "permission-denied" ? m.reddedildi : m.baglanamadi);
        await bekle(Math.min(30000, 2000 * 2 ** n));
      }
    }
    return false;
  })().finally(() => { baglaniyor = null; });
  return baglaniyor;
}

// ---------- Giriş ve çıkış ----------
async function misafiriTasi(d) {
  const kaynak = tasinacak;
  tasinacak = null;
  const g = await sunucudanOku(kaynak);
  if (!g) return d;
  const profil = d ? {isim: d.isim, bio: d.bio, resim: d.resim, oturum: d.oturum}
    : {isim: await isimAl(), bio: "", resim: 0, oturum};
  await db.setDoc(oyunBelgesi(), veri(Object.assign({}, g, profil), {tur: "t"}, d ? d.sira + 1 : 1));
  // Misafir kaydı artık bu hesapta; tabloda iki kez görünmesin
  await db.deleteDoc(oyunBelgesi(kaynak)).catch(() => {});
  await db.deleteDoc(db.doc(depo, "aktarim", kullanici.uid)).catch(() => {});
  bildir(m.aktarildi);
  return sunucudanOku();
}
const ilerledi = d => d.acilan > 0 || d.ham > 10;

// Misafir var olan bir hesaba giriyor: hangi oyunla devam edileceği sorulur.
// Girildiyse true döner, vazgeçildiyse boş.
async function varOlanHesap(kimlik) {
  const ikinci = uyg.initializeApp(ayar, "ikinci");
  let secim = "hesap", hedef;
  try {
    const y2 = yetki.initializeAuth(ikinci, {persistence: yetki.inMemoryPersistence});
    hedef = (await yetki.signInWithCredential(y2, kimlik)).user.uid;
    const d2 = db.getFirestore(ikinci);
    const b = await db.getDocFromServer(oyunBelgesi(hedef, d2));
    let hesap = b.exists() ? b.data() : null;
    if (!hesap) {
      const e = await db.getDocFromServer(db.doc(d2, "oyuncular", hedef));
      if (e.exists()) hesap = eskiKayit(e.data().kayit, Date.now());
    }
    await esitle();
    if (!hesap) secim = "misafir";
    else if (ilerledi(belge)) secim = await kayitSec(hesap, belge);
    if (!secim) return;
    if (secim === "misafir") {
      await db.setDoc(db.doc(depo, "aktarim", hedef), {kaynak: kullanici.uid});
      tasinacak = kullanici.uid;
    }
  } finally { uyg.deleteApp(ikinci); }
  birak();
  // Bırakılan misafir oyunu liderlik tablosunda kalmasın
  if (secim === "hesap") await db.deleteDoc(oyunBelgesi()).catch(() => {});
  await yetki.signInWithCredential(auth, kimlik);
  return true;
}
// Misafir hesaba dönüştü: oyuncu kimliği (uid) aynı kaldığı için kaydı yerinde durur
async function hesapOldu(k, isim) {
  kullanici = k;
  // Sunucu yeni yetkiyi ancak yenilenen jetonla görür
  for (let n = 0; ; n++) {
    try { await k.getIdToken(true); break; }
    catch (e) {
      if (n > 4) { location.reload(); return new Promise(() => {}); }
      await bekle(1000 * (n + 1));
    }
  }
  if (!belge) { basla(); return true; }
  hesapCiz();
  kimlikYaz();
  const tamam = isim ? adimEkle("p", {isim}).then(profilDegisti) : adVer();
  tamam.catch(() => atildi || adVer()).catch(e => console.warn("İsim yazılamadı:", e));
  return true;
}
async function hesapAc(isim, sifre) {
  yeniIsim = isim;
  try {
    if (!auth.currentUser) {
      await yetki.createUserWithEmailAndPassword(auth, adEposta(isim), sifre);
      return true;
    }
    const kimlik = yetki.EmailAuthProvider.credential(adEposta(isim), sifre);
    const {user} = await yetki.linkWithCredential(auth.currentUser, kimlik);
    if (belge) yeniIsim = "";
    return hesapOldu(user, isim);
  } catch (e) { yeniIsim = ""; throw e; }
}
async function adlaGir(ad, sifre) {
  if (belge) return varOlanHesap(yetki.EmailAuthProvider.credential(adEposta(ad), sifre));
  await yetki.signInWithEmailAndPassword(auth, adEposta(ad), sifre);
  return true;
}
async function googleGir() {
  const saglayici = new yetki.GoogleAuthProvider();
  try {
    if (!auth.currentUser) {
      await yetki.signInWithPopup(auth, saglayici);
      return true;
    }
    return await hesapOldu((await yetki.linkWithPopup(auth.currentUser, saglayici)).user);
  } catch (e) {
    if (e.code !== "auth/credential-already-in-use") throw e;
    const kimlik = yetki.GoogleAuthProvider.credentialFromError(e);
    if (belge) return varOlanHesap(kimlik);
    await yetki.signInWithCredential(auth, kimlik);
    return true;
  }
}
async function cikisYap() {
  await Promise.race([esitle(), bekle(5000)]);
  if ((kuyruk.length || Kayit.bekleyen()) && !confirm(m.kaydedilemedi)) return;
  birak();
  await yetki.signOut(auth);
}

window.Bulut = {
  iste, esitle, yedekle, don, surumBak, hesapAc, adlaGir, googleGir, cikisYap, misafirMi, girisEkrani,
  // Ad ve şifreyle açılan hesabın giriş adı; Google hesabında boş
  girisAdi: () => kullanici && (kullanici.email || "").endsWith(AD_ALANI) ? kullanici.email.slice(2, -AD_ALANI.length) : "",
  isimKilitli: () => isimKilitli,
  kisi: () => belge && kullanici ? Object.assign({uid: kullanici.uid}, belge) : null,
  durum: () => durum,
  // Uzun süre hamle yapılmazsa da kaydet
  nabiz() { if (Date.now() - sonNabiz > NABIZ) esitle(); },
  async profilYaz(alan) { await adimEkle("p", alan); },
  // Kazanılan unvan basamakları ve kullanılan unvan (unvan.js)
  async unvanYaz(ut, un) { await adimEkle("n", {ut, un}); },
  async sifirla() {
    await esitle();
    await Unvan.kazan(); // unvanlar ve açılan resimler sıfırlanınca da kalır
    await this.resimAc();
    await adimEkle("s", yeniOyun(Math.max(belge.son, Kayit.simdi())), {yenile: true});
    Kayit.kur(durumAl(belge), belge.tohum.toMillis());
  },
  // Sonraki Age: şartlar sunucudaki kayıtta da tamamsa geçer, yoksa false
  async cagAtla() {
    await esitle();
    if (atildi || !belge || !cagHazir(durumAl(belge))) return false;
    await Unvan.kazan(); // birlik unvanları ve resimleri, ordu sıfırlanmadan yazılsın
    await this.resimAc();
    if (atildi || !belge) return false;
    await adimEkle("u", cagAtla(durumAl(belge)));
    Kayit.kur(durumAl(belge), belge.tohum.toMillis());
    return true;
  },
  async askidanCik() { birak(); await yetki.signOut(auth); },
  tekrarGir: basla, otekiOyunda,
  // Nadirliğin her eşyasından 1 tanesini altına çevirir
  cevir: i => ozelGonder("c", y => {
    y.kol = Object.assign({}, y.kol);
    esyaAdlari(i).forEach(k => { y.kol[k]--; });
    kazandir(y, cevirSn(y, i));
    y.acik = [i];
  }),
  // n kez BIRLESTIR kasa verip n Golden Case alır
  birlestir: n => ozelGonder("m", y => {
    y.kasa -= n * BIRLESTIR;
    y.gk += n;
  }),
  // Golden Case açar; sonucu sunucu onayladıktan sonra verir
  async altinAc() {
    await esitle();
    if (atildi || !belge || !belge.gt || !(belge.gk > 0)) return null;
    const [i, t] = altinCikan(Math.floor(belge.gt.toMillis())), k = i + "-" + t;
    const vardi = !!belge.kol[k], ultra = belge.ultra;
    const k2 = await ozelGonder("x", (y, once) => {
      kazandir(y, esyaEkle(y, [k]) * ALTIN_KASA_KAT, once);
      y.gk--;
      y.acik = [k];
      return {ga: (belge.ga || 0) + 1};
    });
    return {i, t, n: belge.kol[k], altin: vardi ? Math.floor(k2.altin) : 0, elmas: k2.elmas, ultra: belge.ultra && !ultra};
  },
  // Bu dönemde ödülü alınan görevlerin yerleri
  alinan: gun => belge && belge.gun === gun ? belge.odul : [],
  odulAl(gun, yer) {
    const odul = this.alinan(gun).concat(yer);
    return ozelGonder("h", y => {
      kazandir(y, ODUL_SN);
      y.kasa = Math.min(EN_COK_KASA, y.kasa + ODUL_KASA);
      return {gun, odul};
    });
  },
  // Oyuncunun üçlüsü. bas: ilk oyunun anı, 0: süre daha başlamadı
  mini() {
    if (!belge || !kullanici) return null;
    const bas = belge.mg && belge.mg.toMillis ? Math.floor(belge.mg.toMillis()) : 0;
    if (bas && Kayit.simdi() < bas + MINI_MS + 1000)
      return {bas, bitis: bas + MINI_MS + 1000, liste: belge.mo.slice(0, 3), oynanan: belge.mo.slice(3)};
    return {bas: 0, bitis: 0, oynanan: [], liste: bas ? miniSonraki(bas, belge.mo.slice(0, 3)) : miniIlk(kullanici.uid)};
  },
  // d: oyun başlarken mini() ne verdiyse o. Süre oyun sırasında dolsa da ödül o üçlüye yazılır
  miniAl(d, oyun, sn) {
    const mo = (d.bas ? belge.mo : d.liste).concat(oyun);
    return ozelGonder("o", y => {
      kazandir(y, sn);
      y.acik = [oyun, sn];
      return {mo};
    });
  },
  // Sıradaki günlük ödül ve gelmesine kalan süre (ms); 0 ya da eksi: hazır
  gunluk: () => belge ? {sira: belge.gn || 0, kalan: belge.gz ? belge.gz.toMillis() + GUNLUK_MS - Kayit.simdi() : 0} : null,
  async gunlukAl() {
    await esitle();
    const g = this.gunluk();
    if (atildi || !g || g.kalan > 0) return null;
    const [tur, n] = GUNLUK[g.sira], esyalar = gunlukEsya(g.sira, belge.gz ? Math.floor(belge.gz.toMillis()) : 0);
    const k = await ozelGonder("d", (y, once) => {
      if (tur === "sn") kazandir(y, n);
      // Ödül kasaları sınırı aşabilir, boşa gitmez
      if (tur === "kasa") y.kasa = Math.min(y.kasa + n, Math.max(EN_COK_KASA, once.kasa + n));
      if (tur === "altin") y.gk += n;
      if (esyalar.length) { kazandir(y, esyaEkle(y, esyalar), once); y.acik = esyalar; }
      return {gn: (g.sira + 1) % GUNLUK.length};
    });
    return Object.assign({sira: g.sira, tur, n, esyalar}, k);
  },
  // Çarkın gelmesine kalan süre (ms); 0 ya da eksi: hazır
  carkKalan: () => !belge ? null : belge.cz ? belge.cz.toMillis() + CARK_ARA - Kayit.simdi() : 0,
  async carkCevir() {
    await esitle();
    if (atildi || !belge || this.carkKalan() > 0) return null;
    const ms = belge.cz ? Math.floor(belge.cz.toMillis()) : harfNo(kullanici.uid) * 997, dilim = carkDilim(ms);
    const [tur, n] = CARK[dilim], esyalar = tur === "mitik" ? [carkEsya(ms)] : [];
    const k = await ozelGonder("w", (y, once) => {
      if (tur === "sn") kazandir(y, n);
      if (tur === "kasa") y.kasa = Math.min(y.kasa + n, Math.max(EN_COK_KASA, once.kasa + n));
      if (tur === "altin") y.gk += n;
      if (esyalar.length) { kazandir(y, esyaEkle(y, esyalar), once); y.acik = esyalar; }
    });
    return Object.assign({dilim, tur, n, esyalar}, k);
  },
  // Uçan sandığın yeniden gelebilmesine kalan süre (ms)
  sandikKalan: () => !belge ? null : belge.uz ? belge.uz.toMillis() + SANDIK_MS + 1000 - Kayit.simdi() : 0,
  async sandikAl() {
    const sn = sandikSn(belge.uz ? Math.floor(belge.uz.toMillis()) : 0);
    return Object.assign({sn}, await ozelGonder("f", y => { kazandir(y, sn); }));
  },
  // Sunucudaki kayda göre hak edilen profil resimlerini açar; yeni açılanları verir
  async resimAc() {
    const yeni = atildi || !belge ? [] : resimAcilan(belge);
    if (yeni.length) await adimEkle("r", {rk: (belge.rk || []).concat(yeni)});
    return yeni;
  },
  // ---------- Arkadaşlık ve mesajlar ----------
  async oyuncuOku(uid) {
    const b = await db.getDocFromServer(oyunBelgesi(uid));
    return b.exists() ? Object.assign({uid}, b.data()) : null;
  },
  async oyuncuAra(ad) {
    const s = await db.getDocsFromServer(db.query(db.collection(depo, "oyun"),
      db.where("isim", ">=", ad), db.where("isim", "<", ad + "\uf8ff"), db.orderBy("isim"), db.limit(10)));
    return s.docs.map(b => Object.assign({uid: b.id}, b.data()));
  },
  istekGonder(uid) {
    const uyeler = [kullanici.uid, uid].sort();
    return db.setDoc(db.doc(depo, "dost", uyeler.join("_")), {uyeler, isteyen: kullanici.uid, kabul: false,
      zaman: db.serverTimestamp(), okundu: {}, son: null});
  },
  istekKabul: id => db.updateDoc(db.doc(depo, "dost", id), {kabul: true}),
  dostSil: id => db.deleteDoc(db.doc(depo, "dost", id)),
  mesajOkundu: id => db.updateDoc(db.doc(depo, "dost", id), {["okundu." + kullanici.uid]: db.serverTimestamp()}),
  mesajGonder(id, metin) {
    const mesaj = db.doc(db.collection(depo, "dost", id, "mesaj")), kim = kullanici.uid, zaman = db.serverTimestamp();
    const b = db.writeBatch(depo);
    b.set(mesaj, {kim, metin, zaman});
    b.update(db.doc(depo, "dost", id), {son: {id: mesaj.id, kim, metin, zaman}});
    return b.commit();
  },
  // Mesajın yazısı silinir, yeri "silindi" diye kalır. Yazı, sohbet şikâyet edilirse
  // incelenebilsin diye yalnız sahibin okuyabildiği yere taşınır
  mesajSil(id, x, sonMu) {
    const yol = db.doc(depo, "dost", id, "mesaj", x.id), b = db.writeBatch(depo);
    b.set(db.doc(depo, "dost", id, "silinen", x.id), {metin: x.metin, zaman: db.serverTimestamp()});
    b.update(yol, {metin: "", silindi: true});
    if (sonMu) b.update(db.doc(depo, "dost", id), {"son.metin": ""});
    return b.commit();
  },
  // Bu sohbeti daha önce şikâyet etmişse false döner
  async sikayetEt(cift, kimi, neden, yazi) {
    const yol = db.doc(depo, "sikayet", cift + "_" + kullanici.uid);
    if ((await db.getDocFromServer(yol)).exists()) return false;
    await db.setDoc(yol, {cift, kim: kullanici.uid, kimi, neden, yazi, zaman: db.serverTimestamp()});
    return true;
  },
  // Bugüne kadar edinilen arkadaşlar (Outgoing unvanları)
  async tanisOku() {
    const b = await db.getDocFromServer(db.doc(depo, "tanis", kullanici.uid));
    return b.exists() ? b.data().kisiler : [];
  },
  tanisYaz: kisiler => db.setDoc(db.doc(depo, "tanis", kullanici.uid), {kisiler}),
  // Son 50 mesaj, eskiden yeniye
  mesajDinle: (id, geldi, hata) => db.onSnapshot(db.query(db.collection(depo, "dost", id, "mesaj"),
    db.orderBy("zaman", "desc"), db.limit(50)), s => geldi(s.docs.map(b => Object.assign({id: b.id,
    bekliyor: b.metadata.hasPendingWrites}, b.data({serverTimestamps: "estimate"}))).reverse()), hata),
  // ---------- Klan ----------
  klanOku,
  async uyelik(uid) {
    const b = await db.getDocFromServer(uyelikBelgesi(uid));
    return b.exists() ? b.data().klan : "";
  },
  // İsim alınmışsa false döner
  async klanKur(id, ayar) {
    if (await klanOku(id)) return false;
    const ben = kullanici.uid, guc = await gucOku(ben), b = db.writeBatch(depo);
    b.set(klanBelgesi(id), Object.assign({lider: ben, uye: {[ben]: guc}, toplam: guc, son: ben, zaman: db.serverTimestamp()}, ayar));
    b.set(uyelikBelgesi(ben), {klan: id});
    await b.commit();
    return true;
  },
  klanGir: id => klanaEkle(id, kullanici.uid),
  klanKabul: (id, uid) => klanaEkle(id, uid, b => b.delete(db.doc(depo, "klan", id, "istek", uid))),
  klanAyar: (id, ayar) => klanYaz(id, y => Object.assign(y, ayar, {son: kullanici.uid})),
  klanTazele: (id, uid) => klanYaz(id, async y => {
    const guc = await gucOku(uid);
    if (y.uye[uid] === undefined || y.uye[uid] === guc) return null;
    y.uye[uid] = guc;
    y.son = uid;
    return y;
  }),
  // Ayrılma ya da çıkarma. Ayrılan liderin yerine en güçlü üye geçer; tek kalan klanı kapatır
  async klanCikar(id, uid) {
    const k = await klanOku(id);
    if (k && Object.keys(k.uye).length === 1 && k.uye[uid] !== undefined) {
      const istekler = await db.getDocsFromServer(db.collection(depo, "klan", id, "istek"));
      await Promise.all(istekler.docs.map(x => db.deleteDoc(db.doc(depo, "klan", id, "istek", x.id)).catch(() => {})));
      const b = db.writeBatch(depo);
      b.delete(klanBelgesi(id));
      b.delete(uyelikBelgesi(uid));
      return b.commit();
    }
    return klanYaz(id, (y, b) => {
      if (y.uye[uid] === undefined) return null;
      delete y.uye[uid];
      y.son = uid;
      if (y.lider === uid) y.lider = Object.keys(y.uye).sort((a, b) => y.uye[b] - y.uye[a])[0];
      b.delete(uyelikBelgesi(uid));
      return y;
    });
  },
  klanIstedi: async id => (await db.getDocFromServer(db.doc(depo, "klan", id, "istek", kullanici.uid))).exists(),
  klanIste: id => db.setDoc(db.doc(depo, "klan", id, "istek", kullanici.uid), {zaman: db.serverTimestamp()}),
  klanIstekSil: (id, uid = kullanici.uid) => db.deleteDoc(db.doc(depo, "klan", id, "istek", uid)),
  klanDavetli: async (id, uid) => {
    const b = await db.getDocFromServer(davetBelgesi(id, uid));
    return b.exists() && b.data().lider === kullanici.uid;
  },
  async klanDavet(id, uid) {
    await db.deleteDoc(davetBelgesi(id, uid)); // eski liderden kalan davet
    await db.setDoc(davetBelgesi(id, uid), {klan: id, uid, lider: kullanici.uid, zaman: db.serverTimestamp()});
  },
  klanDavetSil: (id, uid = kullanici.uid) => db.deleteDoc(davetBelgesi(id, uid)),
  async klanSirala(adet) {
    const s = await db.getDocsFromServer(db.query(db.collection(depo, "klan"), db.orderBy("toplam", "desc"), db.limit(adet)));
    return s.docs.map(b => Object.assign({id: b.id}, b.data()));
  },
  async klanAra(ad) {
    const s = await db.getDocsFromServer(db.query(db.collection(depo, "klan"),
      db.where(db.documentId(), ">=", ad), db.where(db.documentId(), "<", ad + "\uf8ff"), db.limit(10)));
    return s.docs.map(b => Object.assign({id: b.id}, b.data()));
  },
  async siralama(alan, adet) {
    const s = await db.getDocsFromServer(db.query(db.collection(depo, "oyun"),
      db.orderBy(alan, "desc"), db.limit(adet)));
    return s.docs.map(b => Object.assign({uid: b.id}, b.data()));
  }
};

try {
  [uyg, yetki, db] = await Promise.all(["app", "auth", "firestore"].map(p => import(`${SURUM}${p}.js`)));
  const app = uyg.initializeApp(ayar);
  auth = yetki.getAuth(app);
  depo = db.getFirestore(app);
  yetki.onAuthStateChanged(auth, k => {
    birak();
    kullanici = k;
    hesapCiz();
    if (atildi) return;
    beklemeEkrani(m.baglaniyor);
    basla();
  });
} catch (e) {
  console.warn("Firebase yüklenemedi:", e);
  beklemeEkrani(m.baglanamadi, true);
}
