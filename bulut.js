// Google ile giriş ve bulut kaydı. Bu dosya yüklenemezse oyun misafir olarak çalışır.
import {ayar} from "./firebase-ayar.js";

const SURUM = "https://www.gstatic.com/firebasejs/12.0.0/firebase-";
const KAYIT_ARASI = 120000; // buluta en geç 2 dakikada bir yazılır

if (ayar) baslat().catch(e => console.warn("Bulut kaydı açılamadı:", e));

async function baslat() {
  const [uyg, yetki, db] = await Promise.all(
    ["app", "auth", "firestore"].map(p => import(`${SURUM}${p}.js`)));
  const app = uyg.initializeApp(ayar);
  const auth = yetki.getAuth(app), depo = db.getFirestore(app);
  const oturum = oturumNo;
  let kullanici = null, bagli = false, mesgul = null, durum = "";
  let sonSira = 0, dinleme = null, istek = null;

  const belge = () => db.doc(depo, "oyuncular", kullanici.uid);
  const siraAnahtari = () => hesapAnahtari(kullanici.uid) + "-sira";
  const siraOku = () => Number(localStorage.getItem(siraAnahtari()) ?? -1);

  function hesapCiz() {
    al("hesap").hidden = false;
    al("hesapYazi").textContent = kullanici
      ? (kullanici.displayName || kullanici.email || "Google") + (durum ? " · " + m[durum] : "")
      : m.misafir;
    al("hesapDugme").textContent = kullanici ? m.cikis : m.giris;
  }
  window.hesapCiz = hesapCiz;
  function durumYaz(d) { durum = d; hesapCiz(); }

  const veri = (kayit, sira) =>
    ({kayit, oturum, sira, zaman: db.serverTimestamp()});

  // Hesabın kaydını açar; misafir oynanmışsa ilerlemesini hesaba ekler
  async function baglan() {
    const misafirdi = !hesaptaMi();
    durumYaz("baglaniyor");
    let secilen, sira, aktarildi;
    await db.runTransaction(depo, async t => {
      const b = await t.get(belge()), bulut = b.exists() ? b.data() : null;
      const yerel = misafirdi ? hesapOku(kullanici.uid) : o;
      // Sıra aynıysa bu cihazdaki kayıt buluttakinin devamıdır
      secilen = bulut && siraOku() !== bulut.sira ? bulut.kayit : yerel;
      if (!bulut && !misafirdi) secilen = o;
      aktarildi = false;
      if (misafirdi) {
        aktarildi = misafirIlerledi(o);
        secilen = secilen ? birlestir(secilen, o) : o;
      }
      sira = (bulut ? bulut.sira : 0) + 1;
      t.set(belge(), veri(JSON.parse(JSON.stringify(secilen)), sira));
    });
    // Misafir kaydı ancak buluta yazıldıktan sonra sıfırlanır
    hesabaGec(kullanici.uid, secilen);
    localStorage.setItem(siraAnahtari(), sira);
    sonSira = sira;
    bagli = true;
    dinle();
    durumYaz("kayitli");
    if (aktarildi) bildir(m.aktarildi);
  }

  async function yaz() {
    kaydet();
    const kopya = JSON.parse(JSON.stringify(o));
    let sira, baskasi = false;
    await db.runTransaction(depo, async t => {
      const b = await t.get(belge());
      baskasi = b.exists() && b.data().oturum !== oturum;
      if (baskasi) return;
      sira = (b.exists() ? b.data().sira : 0) + 1;
      t.set(belge(), veri(kopya, sira));
    });
    if (baskasi) return devret();
    sonSira = sira;
    localStorage.setItem(siraAnahtari(), sira);
    durumYaz("kayitli");
  }

  // Hesaba başka cihazdan girilince haber anında gelir
  function dinle() {
    if (dinleme) dinleme();
    dinleme = db.onSnapshot(belge(), b => {
      const d = b.data();
      if (bagli && d && d.oturum !== oturum && d.sira > sonSira) devret();
    }, e => console.warn("Dinleme hatası:", e));
  }
  function birak() {
    bagli = false;
    if (dinleme) dinleme();
    dinleme = null;
  }
  function devret() {
    birak();
    at();
  }

  // Aynı anda tek işlem çalışır
  function esitle() {
    if (!kullanici || atildi) return Promise.resolve(false);
    if (mesgul) return mesgul;
    mesgul = (bagli ? yaz() : baglan()).then(() => true, e => {
      console.warn("Bulut hatası:", e);
      durumYaz("cevrimdisi");
      return false;
    }).finally(() => { mesgul = null; });
    return mesgul;
  }
  window.bulutaYaz = esitle;
  // Önemli değişiklikten sonra en geç 15 saniyede yaz
  window.bulutIste = () => {
    if (kullanici && !istek) istek = setTimeout(() => { istek = null; esitle(); }, 15000);
  };
  // Atılan sayfa yeniden giriyor: kaydın son halini al
  window.bulutGir = async () => {
    if (!kullanici) return true;
    birak();
    if (mesgul) await mesgul;
    return await esitle() || atildi;
  };

  yetki.onAuthStateChanged(auth, async k => {
    birak();
    kullanici = k;
    durum = "";
    hesapCiz();
    if (!k) return misafireGec();
    if (atildi) return;
    if (hesaptaMi() && !hesaptaMi(k.uid)) misafireGec();
    const dondur = !hesaptaMi();
    if (dondur) duraklat(true);
    await esitle();
    if (dondur && !atildi) duraklat(false);
    if (!bagli && dondur) bildir(m.baglanamadi);
  });

  al("hesapDugme").onclick = async () => {
    al("hesapDugme").disabled = true;
    try {
      if (!kullanici) {
        await yetki.signInWithPopup(auth, new yetki.GoogleAuthProvider());
      } else if (await esitle() && !atildi || confirm(m.kaydedilemedi)) {
        await yetki.signOut(auth);
      }
    } catch (e) {
      if (!/popup-closed|cancelled-popup/.test(e.code)) {
        console.warn("Giriş hatası:", e);
        bildir(m.girisHata);
      }
    }
    al("hesapDugme").disabled = false;
  };

  setInterval(esitle, KAYIT_ARASI);
  document.addEventListener("visibilitychange", esitle);
}
