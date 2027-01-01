// Kontrol paneli. Oyuncuların ilerlemesini değiştirmez; yalnız isim değiştirir,
// hesabı askıya alır ya da açar ve uyarı gönderir.
// Kimin açabileceğine bu dosya değil firestore.rules karar verir: yetkisiz bir
// hesap bu sayfayı açsa da sunucu ona oyuncu kimliklerini vermez.
import {ayar, AD_ALANI} from "./firebase-ayar.js?v=36";

const SURUM = "https://www.gstatic.com/firebasejs/12.0.0/firebase-";
const SAYFA = 100;
const al = id => document.getElementById(id);
const kacis = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const tam = n => Math.floor(n).toLocaleString("tr-TR");
const ondalik = n => n < 1000 ? (Math.floor(n * 100 + 1e-6) / 100).toLocaleString("tr-TR") : tam(n);
const BUYUK = [[1e15, "Kn"], [1e12, "Tn"], [1e9, "Mr"], [1e6, "Mn"]];
const kisa = n => {
  const b = BUYUK.find(b => n >= b[0]);
  return b ? (Math.floor(n / b[0] * 100) / 100).toLocaleString("tr-TR") + " " + b[1] : ondalik(n);
};
const yuzde = y => "%" + (Math.floor(y * 1000 + 1e-6) / 1000).toLocaleString("tr-TR", {maximumFractionDigits: 3});
const tarih = ms => new Date(ms).toLocaleString("tr-TR", {dateStyle: "medium", timeStyle: "short"});
const once = ms => {
  const dk = Math.floor((Date.now() - ms) / 60000);
  return dk < 5 ? "Az önce" : dk < 60 ? dk + " dk önce" : dk < 1440 ? Math.floor(dk / 60) + " sa önce"
    : dk < 43200 ? Math.floor(dk / 1440) + " gün önce" : new Date(ms).toLocaleDateString("tr-TR");
};
const misafir = d => /^Guest\d{6}$/.test(d.isim);
// Ad ve şifreyle açılan hesabın giriş adı; Google hesabında boş
const girisAdi = k => k && (k.eposta || "").endsWith(AD_ALANI) ? k.eposta.slice(2, -AD_ALANI.length) : "";
const resim = n => n ? Cizim.birlik(n - 1) : `<svg class="cizim" viewBox="0 0 100 100"><rect width="100" height="100" fill="#4a423c"/><path d="M50 17c12 0 19 9 19 21 0 7-3 14-7 18v5c0 4 3 6 8 8 12 4 21 10 24 31H6c3-21 12-27 24-31 5-2 8-4 8-8v-5c-4-4-7-11-7-18 0-12 7-21 19-21Z" fill="#a99e92"/></svg>`;

let yetki, db, auth, depo;
let ortak = false; // oyunun girişi mi kullanılıyor
let oyuncular = [], son = null, bitti = false, istek = 0;
let uyarilar = new Map(), uyariDinleme = null; // uid -> oyuncuya gönderilen son uyarı
const ASKI = "ASKI";
let sikayetler = [], sikayetDinleme = null; // açık sohbet şikâyetleri
let kilitliler = new Set(), kilitDinleme = null; // ismini değiştiremeyen oyuncular
const askida = d => d.oturum === ASKI;
const kimlikler = new Map(); // uid -> {eposta, ad, giris} ya da null

// ---------- Okuma ----------
const oyunlar = (...ek) => db.query(db.collection(depo, "oyun"), ...ek);
const say = async sorgu => (await db.getCountFromServer(sorgu)).data().count;
async function ozetOku() {
  const zamandan = ms => oyunlar(db.where("zaman", ">=", db.Timestamp.fromMillis(Date.now() - ms)));
  const [hepsi, konuk, simdi, gun] = await Promise.all([say(oyunlar()),
    say(oyunlar(db.where("isim", ">=", "Guest"), db.where("isim", "<", "Guesu"))),
    say(zamandan(300000)), say(zamandan(86400000))]);
  al("ozet").innerHTML = [["Toplam oyuncu", hepsi], ["Hesabı olan", hepsi - konuk], ["Misafir", konuk],
    ["Son 5 dakikada", simdi], ["Son 24 saatte", gun]]
    .map(([ad, n]) => `<div><dt>${ad}</dt><dd>${tam(n)}</dd></div>`).join("");
}
async function kimlikOku(liste) {
  await Promise.all(liste.filter(d => !misafir(d) && !kimlikler.has(d.uid)).map(async d => {
    const b = await db.getDocFromServer(db.doc(depo, "kimlik", d.uid));
    kimlikler.set(d.uid, b.exists() ? b.data() : null);
  }));
}
async function sayfaOku(bastan) {
  const bu = ++istek;
  al("daha").disabled = true;
  al("altYazi").textContent = "Yükleniyor...";
  const ek = [db.orderBy(al("sirala").value, "desc")];
  if (!bastan && son) ek.push(db.startAfter(son));
  const s = await db.getDocsFromServer(oyunlar(...ek, db.limit(SAYFA)));
  const yeni = s.docs.map(b => Object.assign({uid: b.id}, b.data()));
  await kimlikOku(yeni);
  if (bu !== istek) return; // bu arada başka bir sıralama seçildi
  oyuncular = bastan ? yeni : oyuncular.concat(yeni);
  son = s.docs[s.docs.length - 1] || son;
  bitti = s.docs.length < SAYFA;
  ciz();
}

// ---------- Liste ----------
function suzulen() {
  const ara = al("ara").value.trim().toLocaleLowerCase("tr"), tur = al("tur").value;
  return oyuncular.filter(d => {
    const k = kimlikler.get(d.uid);
    if (tur === "aski" ? !askida(d) : tur && tur !== (misafir(d) ? "misafir" : girisAdi(k) ? "sifre" : k ? "google" : "")) return false;
    return !ara || [d.isim, k && k.ad, k && k.eposta, d.uid].some(s => s && s.toLocaleLowerCase("tr").includes(ara));
  });
}
function hesapYazi(d) {
  const k = kimlikler.get(d.uid);
  return misafir(d) ? `<span class="soluk">Misafir</span>`
    : girisAdi(k) ? `<b>${kacis(girisAdi(k))}</b><small>Ad ve şifreyle</small>`
    : k ? `<b>${kacis(k.ad || "Adı yok")}</b><small>${kacis(k.eposta || "E-posta yok")}</small>`
    : `<span class="soluk">Yeni sürümle henüz girmedi</span>`;
}
function ciz() {
  const l = suzulen();
  al("liste").innerHTML = l.map(d => {
    const z = d.zaman.toMillis(), acik = Date.now() - z < 300000;
    return `<tr data-uid="${kacis(d.uid)}">
      <td><button type="button" class="kisi"><span class="resim">${resim(d.resim)}</span><b>${kacis(d.isim)}${cagi(d) > 1 ? ` · Age ${cagi(d)}` : ""}</b>${askida(d) ? `<em class="aski">Askıda</em>` : ""}</button></td>
      <td class="hesap">${hesapYazi(d)}</td>
      <td class="s" data-ad="Güç" title="${ondalik(d.guc / GUC_BOLEN / birim(d))}">${kisa(d.guc / GUC_BOLEN / birim(d))}</td>
      <td class="s" data-ad="Para" title="${ondalik(d.para / PARA_BOLEN / birim(d))}">${kisa(d.para / PARA_BOLEN / birim(d))}</td>
      <td class="s" data-ad="Eşya">${d.esya}/${TOPLAM_ESYA + 1}</td>
      <td class="s" data-ad="Dünya">${yuzde(d.yuzde)}</td>
      <td class="gorulme${acik ? " acik" : ""}" title="${tarih(z)}">${once(z)}</td></tr>`;
  }).join("");
  const suzgec = l.length !== oyuncular.length;
  al("altYazi").textContent = !oyuncular.length ? "Henüz oyuncu yok."
    : (suzgec ? `Yüklenen ${tam(oyuncular.length)} oyuncudan ${tam(l.length)} tanesi uyuyor.` : `${tam(l.length)} oyuncu gösteriliyor.`)
    + (bitti ? "" : " Arama ve süzme yalnızca yüklenenlere bakar.");
  al("daha").hidden = bitti;
  al("daha").disabled = false;
}

// ---------- Tek oyuncu ----------
function ayrintiAc(d) {
  const k = kimlikler.get(d.uid), z = d.zaman.toMillis();
  const satirlar = l => `<dl class="cift">${l.map(([ad, n]) => `<div><dt>${ad}</dt><dd>${n}</dd></div>`).join("")}</dl>`;
  const ordu = BIRLIK_SIRASI.filter(i => d.ordu[i]).map(i =>
    `<li>${Cizim.birlik(i)}<span>${birlikler[i][0]}</span><b>${tam(d.ordu[i])}</b></li>`)
    .concat((d.el || []).map((n, i) => n ? `<li>${Cizim.birlik(birlikler.length + i)}<span>${elmaslar[i][0]}</span><b>${tam(n)}</b></li>` : "")).join("");
  const esyalar = nadir.map((n, i) => {
    const l = [];
    for (let t = 0; t < turSayisi(i); t++) {
      const adet = d.kol[i + "-" + t];
      if (adet) l.push(`<li>${Cizim.kucuk(i, t)}<span>${turler[t][1]}</span><b>${tam(adet)}</b></li>`);
    }
    return l.length ? `<details><summary style="--renk:${n[2]}">${n[0]} <small>${l.length}/${turSayisi(i)}</small></summary><ul>${l.join("")}</ul></details>` : "";
  }).reverse().join("");
  al("ayrintiIc").innerHTML = `
    <div class="ust"><span class="resim">${resim(d.resim)}</span><div><h2>${kacis(d.isim)}</h2>
      <p>${d.bio ? kacis(d.bio) : `<span class="soluk">Bio yazmamış</span>`}</p></div></div>
    ${yonetKutu(d)}
    <h3>Hesap</h3>
    ${satirlar([...(girisAdi(k) ? [["Giriş türü", "Ad ve şifre"], ["Giriş adı", kacis(girisAdi(k))]]
      : [["Google adı", misafir(d) ? "Misafir" : k ? kacis(k.ad || "Yok") : "Henüz bilinmiyor"],
        ["E-posta", misafir(d) ? "Yok" : k ? kacis(k.eposta || "Yok") : "Henüz bilinmiyor"]]),
      ["Son giriş", k && k.giris ? tarih(k.giris.toMillis()) : "Henüz bilinmiyor"],
      ["Son kayıt", tarih(z)], ["Oyuncu kimliği", `<code>${kacis(d.uid)}</code>`]])}
    <h3>Oyun</h3>
    ${satirlar([["Para", ondalik(d.para / PARA_BOLEN / birim(d))], ["En yüksek para", ondalik(d.maxPara / PARA_BOLEN / birim(d))], ["Saniyelik kazanç", ondalik(gelir(d) / PARA_BOLEN / birim(d))],
      ...(elmasVar(d) ? [["Diamond", ondalik(elmasi(d))], ["Kazanılan Diamond", ondalik(d.et)], ["Saniyelik Diamond", ondalik(elmasGelir(d))]] : []),
      ["Age", cagi(d)], ["Güç", ondalik(d.guc / GUC_BOLEN / birim(d))], ["Dünya", yuzde(d.yuzde)], ["Eşya", `${d.esya}/${TOPLAM_ESYA + 1}${d.ultra ? " (Ultra Item var)" : ""}`],
      ["Eşya bonusu", `+%${tam(d.gb)} güç, +%${d.ab.toLocaleString("tr-TR")} altın`],
      ["Bekleyen kasa", tam(d.kasa)], ["Bekleyen Golden Case", tam(d.gk || 0)], ["Açılan kasa", tam(d.acilan)], ["Açılan Golden Case", tam(d.ga || 0)]])}
    <h3>Ordu</h3>${ordu ? `<ul>${ordu}</ul>` : `<p class="soluk">Askeri yok</p>`}
    <h3>Eşyalar</h3>${esyalar || `<p class="soluk">Eşyası yok</p>`}`;
  acikUid = d.uid;
  kilitYaz();
  if (!al("ayrinti").open) { al("ayrinti").showModal(); al("ayrintiIc").scrollTop = 0; }
}

// ---------- Yetkiler ----------
let acikUid = "";
const ISIM = /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_.-][A-Za-z0-9ÇĞİÖŞÜçğıöşü _.-]{1,14}[A-Za-z0-9ÇĞİÖŞÜçğıöşü_.-]$/;
const uyariDurumu = u => !u.zaman ? "Gönderiliyor..." : u.okundu ? `✓ Tamam dedi: ${tarih(u.okundu.toMillis())}` : `Henüz görmedi. Gönderildi: ${tarih(u.zaman.toMillis())}`;
function yonetKutu(d) {
  const u = uyarilar.get(d.uid), ben = auth.currentUser && auth.currentUser.uid === d.uid;
  return `<h3>Yönet</h3><div class="yonet">
    ${ben ? "" : `<div class="yonetSatir"><span>${askida(d) ? "<b>Hesap askıda.</b> Oyuncu giremiyor, gelişmesi durdu." : "Hesap açık."}</span>
      <button type="button" data-is="aski" class="${askida(d) ? "" : "tehlike"}">${askida(d) ? "Askıyı kaldır" : "Askıya al"}</button></div>`}
    <form data-is="isim" class="yonetSatir"><label>Kullanıcı adı<input name="isim" maxlength="16" value="${kacis(d.isim)}" autocomplete="off" spellcheck="false"></label><button>Değiştir</button></form>
    ${misafir(d) ? "" : `<div class="yonetSatir"><span id="kilitYazi"></span><button type="button" data-is="kilit"></button></div>`}
    <form data-is="uyari"><label>Uyarı başlığı<input name="baslik" maxlength="60" autocomplete="off"></label>
      <label>Mesaj<textarea name="metin" maxlength="500" rows="3"></textarea></label>
      <div class="yonetSatir"><small id="uyariSon">${u ? `Son uyarı: <b>${kacis(u.baslik)}</b><br>${uyariDurumu(u)}` : "Henüz uyarı gönderilmedi."}</small><button>Uyarı gönder</button></div></form>
    <p id="yonetHata" role="alert"></p></div>`;
}
function kilitYaz() {
  const y = al("kilitYazi"), b = al("ayrintiIc").querySelector("button[data-is=kilit]"), k = kilitliler.has(acikUid);
  if (!y) return;
  y.innerHTML = k ? "<b>İsim değiştirmesi kapalı.</b> İsmini yalnız sen değiştirebilirsin." : "Oyuncu ismini kendisi değiştirebilir.";
  b.textContent = k ? "İzin ver" : "Hakkını kapat";
  b.className = k ? "" : "tehlike";
}
// Oyuncu o sırada oynuyorsa kaydı değişmiş olabilir: güncel kayıtla birkaç kez denenir
async function kayitYaz(uid, degis) {
  for (let n = 0; ; n++) {
    const yol = db.doc(depo, "oyun", uid), b = await db.getDocFromServer(yol);
    if (!b.exists()) throw Error("Bu oyuncunun kaydı artık yok.");
    const d = b.data(), ek = await degis(d);
    try {
      await db.setDoc(yol, Object.assign({}, d, ek, {tur: "y", sira: d.sira + 1, zaman: db.serverTimestamp()}));
      break;
    } catch (e) { if (n > 3 || e.code !== "permission-denied") throw e; }
  }
  const y = Object.assign({uid}, (await db.getDocFromServer(db.doc(depo, "oyun", uid))).data());
  oyuncular = oyuncular.map(d => d.uid === uid ? y : d);
  ciz();
  if (acikUid === uid && al("ayrinti").open) ayrintiAc(y);
}
async function sunucuSaati() {
  try {
    const t = Date.parse((await fetch("index.html?saat=" + Date.now(), {method: "HEAD", cache: "no-store"})).headers.get("date"));
    if (t) return t;
  } catch (e) {}
  return Date.now() - 5000;
}
let bildirimSaati;
function bildir(yazi) {
  al("bildirim").textContent = yazi;
  al("bildirim").classList.add("acik");
  clearTimeout(bildirimSaati);
  bildirimSaati = setTimeout(() => al("bildirim").classList.remove("acik"), 7000);
}
async function yap(is, f) {
  const d = oyuncular.find(d => d.uid === acikUid), hata = y => { const p = al("yonetHata"); if (p) p.textContent = y; };
  if (!d) return;
  hata("");
  const dugmeler = [...al("ayrintiIc").querySelectorAll(".yonet button")];
  const kilit = k => dugmeler.forEach(b => { b.disabled = k; });
  try {
    if (is === "aski") {
      const al_ = !askida(d);
      if (!confirm(al_ ? `${d.isim} askıya alınsın mı? Sen kaldırana kadar oyuna giremez.` : `${d.isim} yeniden oynayabilsin mi?`)) return;
      kilit(true);
      await kayitYaz(d.uid, async g => al_ ? {oturum: ASKI} : {oturum: "ACIK", son: Math.max(g.son, await sunucuSaati())});
      bildir(al_ ? `${d.isim} askıya alındı.` : `${d.isim} yeniden oynayabilir.`);
    } else if (is === "kilit") {
      const kapat = !kilitliler.has(d.uid), yol = db.doc(depo, "kilit", d.uid);
      kilit(true);
      await (kapat ? db.setDoc(yol, {zaman: db.serverTimestamp()}) : db.deleteDoc(yol));
      bildir(kapat ? `${d.isim} artık ismini değiştiremez.` : `${d.isim} ismini yeniden değiştirebilir.`);
    } else if (is === "isim") {
      const isim = f.isim.value.trim().replace(/ +/g, " ");
      if (/^guest/i.test(isim) || !ISIM.test(isim)) return hata("İsim 3-16 karakter olmalı: harf, rakam ya da . _ - kullan. Guest ile başlayamaz.");
      if (isim === d.isim) return hata("Bu zaten şu anki ismi.");
      kilit(true);
      await kayitYaz(d.uid, () => ({isim}));
      bildir(`${d.isim} artık ${isim}.`);
    } else {
      const baslik = f.baslik.value.trim(), metin = f.metin.value.trim(), eski = uyarilar.get(d.uid);
      if (!baslik || !metin) return hata("Başlığı ve mesajı yaz.");
      if (eski && !eski.okundu && !confirm("Önceki uyarıyı henüz görmedi. Yenisi onun yerine geçsin mi?")) return;
      kilit(true);
      await db.setDoc(db.doc(depo, "uyari", d.uid), {no: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        isim: d.isim, baslik, metin, zaman: db.serverTimestamp(), okundu: null});
      f.reset();
      bildir(`Uyarı ${d.isim} oyuncusuna gönderildi.`);
    }
  } catch (e) {
    console.warn("Yazma hatası:", e);
    hata(e.code === "resource-exhausted" ? "Firebase'in bugünkü sınırı doldu. Yarın yeniden dene." : e.code ? "Yapılamadı. Yeniden dene." : e.message);
  } finally { kilit(false); }
}
al("ayrintiIc").addEventListener("click", e => { const b = e.target.closest("button[data-is]"); if (b) yap(b.dataset.is); });
al("ayrintiIc").addEventListener("submit", e => { e.preventDefault(); yap(e.target.dataset.is, e.target); });

// ---------- Şikâyetler ----------
// Bir sohbet yalnız şikâyet edildiyse ve şikâyet açıkken okunabilir (firestore.rules)
const NEDEN = {hakaret: "Hakaret ya da tehdit", uygunsuz: "Uygunsuz içerik", spam: "Spam", diger: "Başka bir şey"};
const isimler = new Map(); // uid -> isim, şikâyet listesindeki oyuncular
const isimi = uid => (oyuncular.find(d => d.uid === uid) || {}).isim || isimler.get(uid) || "...";
async function oyuncuGetir(uid) {
  const b = await db.getDocFromServer(db.doc(depo, "oyun", uid));
  isimler.set(uid, b.exists() ? b.data().isim : "Silinmiş oyuncu");
  return b.exists() ? Object.assign({uid}, b.data()) : null;
}
function sikayetCiz() {
  al("sikayetler").hidden = !sikayetler.length;
  al("sikayetSayi").textContent = sikayetler.length;
  al("sikayetListe").innerHTML = sikayetler.map(s => `<li><span><b>${kacis(isimi(s.kimi))}</b> oyuncusunu <b>${kacis(isimi(s.kim))}</b> şikâyet etti
    <small>${kacis(NEDEN[s.neden] || s.neden)} · ${s.zaman ? tarih(s.zaman.toMillis()) : ""}</small>${s.yazi ? `<q>${kacis(s.yazi)}</q>` : ""}</span>
    <button type="button" data-id="${kacis(s.id)}">Sohbeti oku</button></li>`).join("");
}
function sikayetIzle() {
  if (sikayetDinleme) sikayetDinleme();
  let ilk = true;
  sikayetDinleme = db.onSnapshot(db.query(db.collection(depo, "sikayet"), db.orderBy("zaman", "desc"), db.limit(100)), async s => {
    const once = sikayetler.map(x => x.id);
    sikayetler = s.docs.map(b => Object.assign({id: b.id}, b.data()));
    const yeni = sikayetler.filter(x => !once.includes(x.id)).length;
    if (yeni) al("sikayetler").open = true;
    if (yeni && !ilk) bildir("Yeni bir sohbet şikâyeti geldi.");
    ilk = false;
    sikayetCiz();
    const eksik = [...new Set(sikayetler.flatMap(x => [x.kim, x.kimi]))].filter(u => isimi(u) === "...");
    await Promise.all(eksik.map(u => oyuncuGetir(u).catch(() => {})));
    if (eksik.length) sikayetCiz();
  }, e => console.warn("Şikâyetler izlenemedi:", e));
}
let sohbet = null; // okunan sohbet: {s, liste, silinen, son, bitti}
async function sohbetOku() {
  const c = sohbet, ek = [db.orderBy("zaman", "desc")];
  if (c.son) ek.push(db.startAfter(c.son));
  const alt = ad => db.collection(depo, "dost", c.s.cift, ad);
  const [b, sil] = await Promise.all([db.getDocsFromServer(db.query(alt("mesaj"), ...ek, db.limit(SAYFA))),
    c.silinen || db.getDocsFromServer(alt("silinen")).then(x => new Map(x.docs.map(d => [d.id, d.data()])))]);
  if (sohbet !== c) return;
  c.silinen = sil;
  c.liste = b.docs.map(d => Object.assign({id: d.id}, d.data())).reverse().concat(c.liste);
  c.son = b.docs[b.docs.length - 1] || c.son;
  c.bitti = b.docs.length < SAYFA;
  sohbetCiz();
}
function sohbetCiz() {
  const c = sohbet;
  al("sohbetIc").innerHTML = (c.bitti ? "" : `<button type="button" id="eskiMesaj">Daha eski mesajlar</button>`)
    + (c.liste.map(x => {
      const sil = x.silindi && c.silinen.get(x.id);
      return `<div class="balon${x.kim === c.s.kimi ? " kimi" : ""}"><b>${kacis(isimi(x.kim))}</b>${kacis(x.silindi ? sil ? sil.metin : "Bu mesaj silindi" : x.metin)}
        <small>${tarih(x.zaman.toMillis())}${x.silindi ? " · Oyuncu bu mesajı sildi" : ""}</small></div>`;
    }).join("") || `<p class="soluk">Bu sohbette mesaj yok.</p>`);
}
al("sikayetListe").onclick = async e => {
  const b = e.target.closest("[data-id]"), s = b && sikayetler.find(x => x.id === b.dataset.id);
  if (!s) return;
  sohbet = {s, liste: [], silinen: null, son: null, bitti: false};
  al("sohbetUst").innerHTML = `<h2>${kacis(isimi(s.kim))} ve ${kacis(isimi(s.kimi))}</h2><p class="soluk">Şikâyet edilen: <b>${kacis(isimi(s.kimi))}</b> · ${kacis(NEDEN[s.neden] || s.neden)}</p>`;
  al("sohbetIc").innerHTML = `<p class="soluk">Yükleniyor...</p>`;
  al("sohbet").showModal();
  try { await sohbetOku(); al("sohbetIc").scrollTop = al("sohbetIc").scrollHeight; }
  catch (h) { console.warn("Sohbet okunamadı:", h); al("sohbetIc").textContent = hataYazi(h); }
};
al("sohbetIc").onclick = async e => {
  if (e.target.id !== "eskiMesaj") return;
  e.target.disabled = true;
  const ic = al("sohbetIc"), alt = ic.scrollHeight - ic.scrollTop;
  try { await sohbetOku(); ic.scrollTop = ic.scrollHeight - alt; }
  catch (h) { console.warn("Sohbet okunamadı:", h); bildir(hataYazi(h)); e.target.disabled = false; }
};
al("sohbetKapat").onclick = () => al("sohbet").close();
al("sohbet").addEventListener("close", () => { sohbet = null; al("sohbetIc").innerHTML = ""; });
// Askı ve uyarı düğmeleri oyuncunun kendi penceresinde
al("sohbetOyuncu").onclick = async () => {
  const uid = sohbet.s.kimi;
  try {
    const d = await oyuncuGetir(uid);
    if (!d) return bildir("Bu oyuncunun kaydı artık yok.");
    await kimlikOku([d]);
    if (!oyuncular.some(x => x.uid === uid)) oyuncular.push(d);
    al("sohbet").close();
    ciz();
    ayrintiAc(d);
  } catch (h) { console.warn("Oyuncu okunamadı:", h); bildir(hataYazi(h)); }
};
al("sikayetKapat").onclick = async () => {
  const s = sohbet.s;
  if (!confirm("Şikâyet kapatılsın mı? Yeniden şikâyet edilmedikçe bu sohbeti bir daha okuyamazsın.")) return;
  try { await db.deleteDoc(db.doc(depo, "sikayet", s.id)); al("sohbet").close(); bildir("Şikâyet kapatıldı."); }
  catch (h) { console.warn("Şikâyet kapatılamadı:", h); bildir("Yapılamadı. Yeniden dene."); }
};

// Gönderilen uyarılar canlı izlenir: oyuncu Tamam deyince burada görünür
const GORULEN = "fetihPanelUyari";
function uyariIzle() {
  if (kilitDinleme) kilitDinleme();
  kilitDinleme = db.onSnapshot(db.collection(depo, "kilit"), s => {
    kilitliler = new Set(s.docs.map(b => b.id));
    kilitYaz();
  }, e => console.warn("Kilitler izlenemedi:", e));
  if (uyariDinleme) uyariDinleme();
  let ilk = true;
  uyariDinleme = db.onSnapshot(db.query(db.collection(depo, "uyari"), db.orderBy("zaman", "desc"), db.limit(100)), s => {
    let son = 0;
    try { son = Number(localStorage.getItem(GORULEN)) || 0; } catch (e) {}
    const yeni = [];
    uyarilar = new Map(s.docs.map(b => [b.id, b.data()]));
    for (const u of uyarilar.values()) if (u.okundu && u.okundu.toMillis() > son) yeni.push(u);
    if (yeni.length) {
      bildir(yeni.length === 1 ? `${yeni[0].isim} uyarını okudu ve Tamam dedi: ${yeni[0].baslik}` : `${yeni.length} oyuncu uyarını okudu ve Tamam dedi.`);
      try { localStorage.setItem(GORULEN, Math.max(...yeni.map(u => u.okundu.toMillis()))); } catch (e) {}
    }
    const bekleyen = [...uyarilar.values()].filter(u => !u.okundu).length;
    al("uyarilar").hidden = !uyarilar.size;
    al("uyariSayi").textContent = `${uyarilar.size - bekleyen} okundu, ${bekleyen} bekliyor`;
    al("uyariListe").innerHTML = [...uyarilar.values()].map(u => `<li class="${u.okundu ? "okundu" : ""}"><b>${kacis(u.isim)}</b><span>${kacis(u.baslik)}</span><small>${uyariDurumu(u)}</small></li>`).join("");
    if (ilk && yeni.length) al("uyarilar").open = true;
    ilk = false;
    const u = uyarilar.get(acikUid);
    if (u && al("uyariSon")) al("uyariSon").innerHTML = `Son uyarı: <b>${kacis(u.baslik)}</b><br>${uyariDurumu(u)}`;
  }, e => console.warn("Uyarılar izlenemedi:", e));
}

// ---------- Giriş ----------
function kapi(yazi, dugme) {
  al("panel").hidden = true;
  al("kapi").hidden = false;
  al("kapiYazi").textContent = yazi;
  al("gir").hidden = !dugme;
  if (dugme) al("gir").textContent = dugme;
  // Çıkınca ekranda oyuncu bilgisi kalmasın
  oyuncular = [];
  son = null;
  istek++;
  kimlikler.clear();
  if (uyariDinleme) uyariDinleme();
  if (kilitDinleme) kilitDinleme();
  if (sikayetDinleme) sikayetDinleme();
  uyariDinleme = kilitDinleme = sikayetDinleme = null;
  sikayetler = [];
  isimler.clear();
  sikayetCiz();
  if (al("sohbet").open) al("sohbet").close();
  kilitliler = new Set();
  uyarilar = new Map();
  al("uyariListe").innerHTML = "";
  al("uyarilar").hidden = true;
  al("liste").innerHTML = al("ozet").innerHTML = al("ayrintiIc").innerHTML = "";
  if (al("ayrinti").open) al("ayrinti").close();
}
const hataYazi = e => e.code === "resource-exhausted" ? "Firebase'in bugünkü okuma sınırı doldu. Yarın yeniden dene."
  : "Veriler okunamadı. İnternetini kontrol edip yeniden dene.";
async function yukle(bastan = true) {
  try { await Promise.all([bastan && ozetOku(), sayfaOku(bastan)]); }
  catch (e) {
    console.warn("Okuma hatası:", e);
    al("altYazi").textContent = hataYazi(e);
    al("daha").disabled = false;
  }
}
async function hesapGeldi(k) {
  if (!k) return kapi("Bu sayfa yalnızca oyunun sahibine açık.", "Google ile giriş yap");
  kapi("Yetkin kontrol ediliyor...");
  try { await db.getDocsFromServer(db.query(db.collection(depo, "kimlik"), db.limit(1))); }
  catch (e) {
    if (e.code !== "permission-denied") {
      kapi(hataYazi(e), "Yeniden dene");
      return ortak;
    }
    if (ortak) return false; // oyundan çıkarma, ayrı giriş iste
    await yetki.signOut(auth);
    return kapi("Bu hesabın kontrol paneline erişimi yok.", "Başka hesapla gir");
  }
  if (auth.currentUser !== k) return;
  al("ben").textContent = k.email || "";
  al("kapi").hidden = true;
  al("panel").hidden = false;
  uyariIzle();
  sikayetIzle();
  await yukle();
  return true;
}

al("gir").onclick = async () => {
  if (auth.currentUser) return hesapGeldi(auth.currentUser);
  const saglayici = new yetki.GoogleAuthProvider();
  if (saglayici.setCustomParameters) saglayici.setCustomParameters({prompt: "select_account"});
  try { await yetki.signInWithPopup(auth, saglayici); }
  catch (e) {
    if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request")
      kapi(e.code === "auth/popup-blocked" ? "Tarayıcı giriş penceresini engelledi. İzin verip yeniden dene."
        : "Giriş yapılamadı. Yeniden dene.", "Google ile giriş yap");
  }
};
al("cik").onclick = () => yetki.signOut(auth);
al("yenile").onclick = () => { kimlikler.clear(); yukle(); };
al("sirala").onchange = () => { oyuncular = []; son = null; sayfaOku(true).catch(e => { al("altYazi").textContent = hataYazi(e); }); };
al("tur").onchange = al("ara").oninput = ciz;
al("daha").onclick = () => yukle(false);
al("kapat").onclick = () => al("ayrinti").close();
al("liste").onclick = e => {
  const s = e.target.closest("tr");
  const d = s && oyuncular.find(d => d.uid === s.dataset.uid);
  if (d) ayrintiAc(d);
};

async function basla() {
  let uyg;
  [uyg, yetki, db] = await Promise.all(["app", "auth", "firestore"].map(p => import(`${SURUM}${p}.js`)));
  // Oyuna sahibin hesabıyla girilmişse aynı giriş kullanılır
  const oyun = uyg.initializeApp(ayar), oyunGiris = yetki.getAuth(oyun);
  await oyunGiris.authStateReady();
  if (oyunGiris.currentUser && !oyunGiris.currentUser.isAnonymous) {
    auth = oyunGiris;
    depo = db.getFirestore(oyun);
    al("cik").hidden = true;
    ortak = true;
    if (await hesapGeldi(auth.currentUser)) return;
    ortak = false;
    al("cik").hidden = false;
  }
  // Ayrı adla açılır: aynı tarayıcıdaki oyunun girişine dokunmaz
  const app = uyg.initializeApp(ayar, "yonetim");
  auth = yetki.getAuth(app);
  depo = db.getFirestore(app);
  let ilk = true, onceki;
  yetki.onAuthStateChanged(auth, k => {
    // Yetkisiz hesap çıkarılırken ekrandaki açıklama silinmesin
    if (!ilk && !k && onceki && al("panel").hidden) { onceki = k; return; }
    ilk = false;
    onceki = k;
    hesapGeldi(k);
  });
}
basla().catch(e => {
  console.warn("Firebase yüklenemedi:", e);
  kapi("Sunucuya ulaşılamadı. Sayfayı yenile.");
});
