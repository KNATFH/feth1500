// Klanlar: arma, klan sekmesi, kurma ekranı, istekler ve davetler.
// Kimin neyi yapabileceğine firestore.rules karar verir.
"use strict";

// ---------- Arma ----------
// 1-3 renk, zemin deseni ve ortada bir simge. Kayıtta yalnız numaraları durur
const Arma = (() => {
  const RENK = ["#b3382f", "#d9772b", "#e3b341", "#7d9a3c", "#2f7d55", "#2a8a8c", "#3b78b8", "#2f4785", "#6d4a9c", "#b14d83", "#e9e2d0", "#2a2d33"];
  const SIMGE = [
    "M4 3l3 .5L17 13.500l2-1 1 1-2 2 3.500 3.500-2 2-3.500-3.500-2 2-1-1 1-2L3.500 6ZM20 3l.5 3-4.700 4.700-2.500-2.500L17 3.500ZM10.700 13.300l-2.900 2.900 1 1.500-1 1-2-1.700-3 3.500-2-2 3.200-3-1.700-2 1-1 2 1 2.900-2.600Z",
    "M3 8l4.500 4L12 5l4.500 7L21 8l-1.800 9.500H4.800ZM4.800 19h14.400v2.200H4.800Z",
    "M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8Z",
    "M14 3.500A9 9 0 1 0 14 20.500 7.800 7.800 0 1 1 14 3.500ZM17.200 8l1.100 2.500 2.700.3-2 1.800.6 2.700-2.400-1.400-2.400 1.400.6-2.700-2-1.800 2.700-.3Z",
    "M5 3h3v2.500h2.500V3h3v2.500H16V3h3v6l-2 2v7l2 1.500v2h-5V16a2 2 0 0 0-4 0v5.500H5v-2L7 18v-7L5 9Z",
    "M14 2L4.500 13.500H11L9.500 22l10-12H13Z",
    "M12.500 2c.5 4 5.500 6.500 5.500 12a6 6 0 0 1-12 0c0-2.500 1.200-4 2.300-5.200.3 1.700 1 2.600 1.900 3-.2-3.300.1-7.300 2.300-9.800ZM12 19a2.500 2.500 0 0 0 2.500-2.500c0-1.500-1.400-2.200-2-3.500-1.600 1.200-3 2.100-3 3.500A2.500 2.500 0 0 0 12 19Z",
    "M11 2h2v20h-2ZM10 4C7 4 5 3.500 3.500 2.800 2.300 6 2.300 10 3.500 13.200 5 12.500 7 12 10 12ZM14 4c3 0 5-.5 6.500-1.200 1.200 3.200 1.200 7.200 0 10.400C19 12.500 17 12 14 12Z",
    "M12 2.500A8.500 8.500 0 0 0 3.500 11c0 3 1.500 5 3.500 6.200V21h2.500v-2H11v2h2v-2h1.500v2H17v-3.800c2-1.200 3.500-3.200 3.500-6.200A8.500 8.500 0 0 0 12 2.500ZM8.500 9a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600ZM15.500 9a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600Z",
    "M12 7.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9ZM10.800 1.500h2.400l-.5 4h-1.400ZM11.300 18.500h1.400l.5 4h-2.400ZM1.500 10.800l4 .5v1.400l-4 .5ZM18.500 11.300l4-.5v2.400l-4-.5ZM3.700 5.400l1.700-1.700 2.500 3.200-1 1ZM16.100 6.900l2.500-3.200 1.700 1.700-3.200 2.500ZM6.900 16.100l1 1-2.500 3.200-1.700-1.700ZM17.100 16.100l3.200 2.500-1.700 1.700-2.500-3.200Z",
    "M7 4h10l4.500 6L12 21.500 2.500 10ZM8.300 5.800L5.500 9.500h3.300ZM15.700 5.800l-.5 3.700h3.300ZM12 6l-1.700 3.500h3.400ZM5.700 11l4.600 5.600L8.700 11ZM18.300 11h-3l-1.600 5.600Z",
    "M4 2.500l4.500 4h7l4.500-4 .5 8-2.500 4.500-3 1.500-1.500 4.500h-3L9 16.500l-3-1.500-2.500-4.500ZM7.500 10l3.700 2.200-3 .8ZM16.500 10l-3.700 2.200 3 .8Z"];
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const y = (d, c) => `<path d="${d}" fill="${c}"/>`;
  // a zemindir; üçüncü renk yoksa c boştur
  const DESEN = [
    (b, c) => c ? r(21.300, 0, 21.400, 64, b) + r(42.700, 0, 22, 64, c) : r(32, 0, 32, 64, b),
    (b, c) => c ? r(0, 22, 64, 18, b) + r(0, 40, 64, 24, c) : r(0, 31, 64, 33, b),
    (b, c) => c ? y("M0 46L46 0H64V18L18 64H0Z", b) + y("M64 18V64H18Z", c) : y("M64 0V64H0Z", b),
    (b, c) => y("M0 64V44L32 20L64 44V64Z", b) + (c ? y("M0 64V58L32 34L64 58V64Z", c) : ""),
    (b, c) => (c ? r(32, 0, 32, 64, c) : "") + r(26, 0, 12, 64, b) + r(0, 25, 64, 12, b),
    (b, c) => (c ? r(0, 0, 64, 64, c) + y("M10 8H54V34Q50 48 32 54Q14 48 10 34Z", "var(--a)") : "") + `<circle cx="32" cy="30" r="17" fill="${b}"/>`];
  let no = 0;
  function svg({renk, desen, simge}) {
    const [a, b, c] = renk.map(i => RENK[i]), id = "kl" + ++no;
    return `<svg class="arma" viewBox="0 0 64 64" aria-hidden="true" style="--a:${a}"><clipPath id="${id}"><path d="M6 5Q20 8 32 2Q44 8 58 5V32Q56 51 32 62Q8 51 6 32Z"/></clipPath>
      <g clip-path="url(#${id})"><rect width="64" height="64" fill="${a}"/>${b ? DESEN[desen](b, c) : ""}<path d="M32 0H64V64H32Z" fill="#0000001c"/></g>
      <path d="M6 5Q20 8 32 2Q44 8 58 5V32Q56 51 32 62Q8 51 6 32Z" fill="none" stroke="#e6c678" stroke-width="2.500"/>
      <path transform="translate(15.800 13) scale(1.350)" d="${SIMGE[simge]}" fill="#fff8e6" fill-rule="evenodd" stroke="#15100a" stroke-width="1.300" stroke-linejoin="round" paint-order="stroke"/></svg>`;
  }
  const rasgele = n => Math.floor(Math.random() * n);
  return {svg, RENK, desenler: DESEN.length, simgeler: SIMGE.length,
    sec(n = 1 + rasgele(3)) {
      const renk = [];
      while (renk.length < n) { const i = rasgele(RENK.length); if (!renk.includes(i)) renk.push(i); }
      return {renk, desen: rasgele(DESEN.length), simge: rasgele(SIMGE.length)};
    }};
})();

const Klan = (() => {
  let benim = null;              // oyuncunun klanı, yoksa null
  let hazir = false;             // üyelik sunucudan geldi mi
  let istek = [], davet = [];    // liderin gördüğü istekler, oyuncuya gelen davetler
  let liste = null, aranan = null, listeZaman = 0; // klansız oyuncunun gördüğü klanlar
  let mesgul = false, sonTaze = 0, ayriliyor = false, kurulan = "";
  const okunan = new Map();      // klan belgeleri: id -> {k, zaman}
  const uyelik = new Map();      // uid -> {id, zaman}

  const ben = () => Bulut.kisi()?.uid;
  const cagim = () => o ? cagi(o) : 1;
  const sayi = k => Object.keys(k.uye).length;
  const lider = () => !!benim && benim.lider === ben();
  const panelAcik = () => al("p-klan").offsetParent !== null;
  // İsmin sade hali: klan belgesinin adı (firestore.rules klanAdi ile aynı)
  const HARF = {ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u"};
  const sade = s => s.trim().replace(/İ/g, "i").toLowerCase().replace(/[çğıöşü]/g, h => HARF[h]).replace(/[ _.-]+/g, "_");
  const isimOlur = s => ISIM.test(s) && sade(s).length >= 3;
  const etiket = k => `<span class="klanTur${k.acik ? " acik" : ""}">${k.acik ? m.klanAcik : m.klanDavetli}</span>`;
  const satir = (k, ek = "") => `<li data-klan="${kacis(k.id)}"><button type="button" class="kim" data-is="ac">${Arma.svg(k)}
    <span class="kimAd"><span><b>${kacis(k.isim)}</b></span><small>${sayi(k)}/${KLAN_KISI} · ${gucYaz(k.toplam)} ${m.klanGuc}</small></span></button>${ek || etiket(k)}</li>`;

  async function klanOku(id, omur = 60000) {
    if (benim && benim.id === id) return benim;
    const b = okunan.get(id);
    if (b && Date.now() - b.zaman < omur) return b.k;
    const k = await Bulut.klanOku(id);
    okunan.set(id, {k, zaman: Date.now()});
    return k;
  }

  // ---------- Klan sekmesi ----------
  const uyeler = (k, yonet) => `<ul class="dostlar klanUyeler">${Object.keys(k.uye).sort((a, b) => k.uye[b] - k.uye[a]).map(uid => {
    const d = Sosyal.kisi(uid);
    return `<li data-uid="${kacis(uid)}"${uid === ben() ? ' class="ben"' : ""}><button type="button" class="kim" data-is="profil">${Sosyal.portre(d)}${Sosyal.isimli(d, `${m.guc}: ${gucYaz(k.uye[uid])}`)}</button>${
      uid === k.lider ? `<span class="klanLider">${m.klanLider}</span>` : yonet ? `<button type="button" class="ikincil" data-is="cikar">${m.klanAt}</button>` : ""}</li>`;
  }).join("")}</ul>`;
  const ust = k => `<div class="klanUst">${Arma.svg(k)}<div><h3>${kacis(k.isim)}</h3>${etiket(k)}</div></div>
    <dl class="sayilar klanSayi"><div><dt>${m.klanToplam}</dt><dd>${gucYaz(k.toplam)}</dd></div><div><dt>${m.klanUyeler}</dt><dd>${sayi(k)}/${KLAN_KISI}</dd></div></dl>`;
  const baslik = (ad, n) => `<h3 class="araBaslik">${ad}${n === undefined ? "" : ` <small>${n}</small>`}</h3>`;

  function ciz() {
    if (!panelAcik()) return;
    const kutu = al("klan");
    if (!hazir) { kutu.innerHTML = `<p class="bosYazi">${m.yukleniyor}</p>`; return; }
    if (benim) {
      const l = lider();
      kutu.innerHTML = ust(benim)
        + (l ? `<div class="dugmeler"><button type="button" data-is="davetAc">${m.klanDavetEt}</button><button type="button" class="ikincil" data-is="ayar">${m.klanDuzenle}</button></div>` : "")
        + (l && istek.length ? baslik(m.klanIstekler, istek.length) + `<ul class="dostlar">${istek.map(uid => {
          const d = Sosyal.kisi(uid);
          return `<li data-uid="${kacis(uid)}"><button type="button" class="kim" data-is="profil">${Sosyal.portre(d)}${Sosyal.isimli(d, d ? `${m.guc}: ${gucYaz(d.guc)}` : "")}</button>
            <button type="button" data-is="kabul">${m.kabulEt}</button><button type="button" class="ikincil" data-is="reddet">${m.reddet}</button></li>`;
        }).join("")}</ul>` : "")
        + baslik(m.klanUyeler, `${sayi(benim)}/${KLAN_KISI}`) + uyeler(benim, l)
        + `<button type="button" class="ikincil klanAyril" data-is="ayril">${sayi(benim) === 1 ? m.klanKapat : m.klanAyril}</button>`;
      return;
    }
    // Yazarken arama kutusu silinmesin
    const yazi = al("klanAraAd") ? al("klanAraAd").value : "", odakta = document.activeElement === al("klanAraAd");
    const kurar = cagim() >= KLAN_KUR, gosterilen = aranan || liste;
    kutu.innerHTML = (davet.length ? baslik(m.klanDavetler, davet.length) + `<ul class="dostlar">${davet.map(d => {
        const k = okunan.get(d.klan)?.k;
        return k ? satir(k, `<button type="button" data-is="gir">${m.klanKatil}</button><button type="button" class="ikincil" data-is="davetSil">${m.reddet}</button>`) : "";
      }).join("")}</ul>` : "")
      + `<button type="button" class="klanKurDugme" data-is="kur"${kurar ? "" : " disabled"}>${m.klanKur}</button>
      <p class="not">${m.klanSart(KLAN_KATIL, KLAN_KUR, KLAN_KISI)}</p>
      <form id="klanAraForm"><input id="klanAraAd" type="text" maxlength="16" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="${m.klanAdi}" placeholder="${m.klanAdi}"><button type="submit">${m.ara}</button></form>`
      + baslik(aranan ? m.klanSonuc : m.klanHepsi)
      + (!gosterilen ? `<p class="bosYazi">${m.yukleniyor}</p>` : gosterilen.length ? `<ul class="dostlar">${gosterilen.map(k => satir(k)).join("")}</ul>`
        : `<p class="bosYazi">${aranan ? m.klanBulunmadi : m.klanYok}</p>`);
    al("klanAraAd").value = yazi;
    if (odakta) al("klanAraAd").focus();
  }
  async function yenile() {
    if (!ben()) return;
    ciz();
    if (!hazir) return;
    if (benim) {
      const k = benim;
      if (await Sosyal.kisileriOku(Object.keys(k.uye).concat(lider() ? istek : []), 300000)) ciz();
      return tazele();
    }
    if (Date.now() - listeZaman > 60000) {
      listeZaman = Date.now();
      try {
        const l = await Bulut.klanSirala(20);
        l.forEach(k => okunan.set(k.id, {k, zaman: Date.now()}));
        liste = l;
      } catch (e) { console.warn("Klanlar okunamadı:", e); liste = liste || []; listeZaman = 0; }
      ciz();
    }
  }

  // ---------- Güç ----------
  // Klandaki payın güncel kalması: kendi gücün ve panelde görülen eski paylar
  async function tazele() {
    const k = benim, d = Bulut.kisi();
    if (!k || !d || mesgul || Date.now() - sonTaze < 60000) return;
    const fark = (uid, guc) => Math.abs(guc - k.uye[uid]) > 0.01 * Math.max(guc, k.uye[uid]);
    const uid = k.uye[d.uid] !== undefined && fark(d.uid, d.guc) ? d.uid
      : panelAcik() && Object.keys(k.uye).find(u => Sosyal.kisi(u) && fark(u, Sosyal.kisi(u).guc));
    if (!uid) return;
    sonTaze = Date.now();
    try { await Bulut.klanTazele(k.id, uid); }
    catch (e) { console.warn("Klan gücü yazılamadı:", e); }
  }
  setInterval(() => { if (!document.hidden && !duruyor) tazele(); }, 600000);
  setInterval(() => { if (!document.hidden && panelAcik()) yenile(); }, 65000);

  // ---------- Düğmeler ----------
  const HATA = {dolu: () => m.klanDolu};
  async function calis(is) {
    if (mesgul || duruyor) return false;
    mesgul = true;
    document.querySelectorAll("#klan button,#klanIc button,#klanDavetSonuc button").forEach(b => { b.disabled = true; });
    let oldu = false;
    try { oldu = await is() !== false; }
    catch (e) {
      console.warn("Klan hatası:", e);
      if (!atildi) bildir((HATA[e.code] || (() => m.sosyalHata))());
    }
    mesgul = false;
    ciz();
    return oldu;
  }
  const davetiSil = id => Bulut.klanDavetSil(id).catch(() => {});
  async function gir(k) {
    if (cagim() < KLAN_KATIL) return bildir(m.klanCag(KLAN_KATIL));
    const oldu = await calis(async () => {
      if (!await Bulut.klanGir(k.id)) { bildir(m.klanKapanmis); return false; }
      await Promise.all(davet.map(d => davetiSil(d.klan)));
    });
    if (!oldu) { okunan.delete(k.id); listeZaman = 0; }
    else if (al("klanPencere").open) al("klanPencere").close();
  }
  async function kabulEt(uid) {
    // Bu arada başka klana girmiş olabilir
    if (await Bulut.uyelik(uid).catch(() => "")) {
      await Bulut.klanIstekSil(benim.id, uid).catch(() => {});
      return bildir(m.klandaVar);
    }
    await calis(() => Bulut.klanKabul(benim.id, uid));
  }
  async function ayril() {
    if (!benim || !confirm(sayi(benim) === 1 ? m.klanKapatSor(benim.isim) : m.klanAyrilSor(benim.isim))) return;
    ayriliyor = true;
    if (!await calis(() => Bulut.klanCikar(benim.id, ben()))) ayriliyor = false;
  }
  al("klan").onclick = async e => {
    const b = e.target.closest("[data-is]");
    if (!b || b.disabled || duruyor) return;
    const is = b.dataset.is, uid = b.closest("[data-uid]")?.dataset.uid, id = b.closest("[data-klan]")?.dataset.klan;
    if (is === "profil") {
      await Sosyal.kisileriOku([uid]);
      if (Sosyal.kisi(uid)) oyuncuAc(Sosyal.kisi(uid));
    } else if (is === "ac") ac(id);
    else if (is === "kur" || is === "ayar") kurAc();
    else if (is === "davetAc") davetAc();
    else if (is === "ayril") ayril();
    else if (is === "gir") gir(okunan.get(id).k);
    else if (is === "davetSil") calis(() => Bulut.klanDavetSil(id));
    else if (is === "kabul") kabulEt(uid);
    else if (is === "reddet") calis(() => Bulut.klanIstekSil(benim.id, uid));
    else if (is === "cikar" && confirm(m.klanAtSor(Sosyal.kisi(uid)?.isim || "..."))) calis(() => Bulut.klanCikar(benim.id, uid));
  };
  al("klan").onsubmit = async e => {
    e.preventDefault();
    const ad = sade(al("klanAraAd").value);
    al("klanAraAd").blur();
    if (!ad) { aranan = null; return ciz(); }
    await calis(async () => {
      aranan = await Bulut.klanAra(ad);
      aranan.forEach(k => okunan.set(k.id, {k, zaman: Date.now()}));
    });
  };

  // ---------- Klan penceresi (herhangi bir klan) ----------
  let bakilan = null, istedi = false;
  function bakilanCiz() {
    const k = bakilan;
    if (!k) return;
    const davetli = davet.some(d => d.klan === k.id && d.lider === k.lider), buyuk = cagim() >= KLAN_KATIL;
    const dugme = benim ? "" : !buyuk ? `<p class="not">${m.klanCag(KLAN_KATIL)}</p>`
      : istedi ? `<button type="button" class="ikincil" data-is="geri">${m.istekGeriAl}</button>`
      : sayi(k) >= KLAN_KISI ? `<p class="not">${m.klanDolu}</p>`
      : k.acik || davetli ? `<button type="button" data-is="gir">${m.klanKatil}</button>`
      : `<button type="button" data-is="iste">${m.klanIste}</button>`;
    al("klanIc").innerHTML = ust(k) + `<div class="klanKatil">${dugme}</div>` + baslik(m.klanUyeler, `${sayi(k)}/${KLAN_KISI}`) + uyeler(k);
  }
  async function ac(id) {
    try {
      const k = await klanOku(id);
      if (!k) { listeZaman = 0; return bildir(m.klanKapanmis); }
      bakilan = k;
      istedi = false;
      bakilanCiz();
      pencereAc(al("klanPencere"), true);
      await Promise.all([Sosyal.kisileriOku(Object.keys(k.uye), 300000),
        benim || k.acik ? null : Bulut.klanIstedi(id).then(v => { if (bakilan === k) istedi = v; })]);
      if (bakilan === k) bakilanCiz();
    } catch (e) { console.warn("Klan açılamadı:", e); bildir(m.sosyalHata); }
  }
  al("klanKapat").onclick = () => al("klanPencere").close();
  al("klanPencere").addEventListener("close", () => { bakilan = null; });
  al("klanIc").onclick = async e => {
    const b = e.target.closest("[data-is]"), k = bakilan;
    if (!b || b.disabled || !k) return;
    const is = b.dataset.is, uid = b.closest("[data-uid]")?.dataset.uid;
    if (is === "profil") {
      await Sosyal.kisileriOku([uid]);
      if (Sosyal.kisi(uid)) oyuncuAc(Sosyal.kisi(uid));
      return;
    }
    if (is === "gir") await gir(k);
    else if (is === "iste" && await calis(() => Bulut.klanIste(k.id))) { istedi = true; bildir(m.klanIstekGitti(k.isim)); }
    else if (is === "geri" && await calis(() => Bulut.klanIstekSil(k.id))) istedi = false;
    if (bakilan === k) bakilanCiz();
  };

  // ---------- Kurma ve düzenleme ----------
  const kur = al("klanKurma");
  let taslak = null, kutuNo = 0;
  const grup = (ad, secili, ogeler) => `<div class="klanSec" role="group" aria-label="${ad}">${ogeler.map(([d, y]) =>
    `<button type="button" data-${d}" aria-pressed="${d.endsWith(`="${secili}`)}">${y}</button>`).join("")}</div>`;
  function taslakCiz() {
    const t = taslak, n = t.renk.length;
    al("klanOnizle").innerHTML = Arma.svg(t);
    al("klanSecenek").innerHTML = `<p class="etiket">${m.klanRenkSayi}</p>${grup(m.klanRenkSayi, n, [1, 2, 3].map(i => [`kac="${i}`, i]))}
      <div class="klanYuva">${t.renk.map((r, i) => `<button type="button" data-yuva="${i}" aria-pressed="${i === kutuNo}" aria-label="${m.klanRenk(i + 1)}" style="background:${Arma.RENK[r]}"></button>`).join("")}<small>${n > 1 ? m.klanRenkNot : ""}</small></div>
      <div class="klanPalet">${Arma.RENK.map((c, i) => `<button type="button" data-renk="${i}" aria-pressed="${i === t.renk[kutuNo]}" aria-label="${m.klanRenk(i + 1)}" style="background:${c}"></button>`).join("")}</div>
      ${n > 1 ? `<p class="etiket">${m.klanDesen}</p><div class="klanCizimler">${Array.from({length: Arma.desenler}, (_, i) => `<button type="button" data-desen="${i}" aria-pressed="${i === t.desen}">${Arma.svg({...t, desen: i})}</button>`).join("")}</div>` : ""}
      <p class="etiket">${m.klanSimge}</p><div class="klanCizimler">${Array.from({length: Arma.simgeler}, (_, i) => `<button type="button" data-simge="${i}" aria-pressed="${i === t.simge}">${Arma.svg({...t, simge: i})}</button>`).join("")}</div>
      <p class="etiket">${m.klanKatilim}</p>${grup(m.klanKatilim, t.acik ? 1 : 0, [['acik="1', m.klanAcik], ['acik="0', m.klanDavetli]])}
      <p class="not">${t.acik ? m.klanAcikNot : m.klanDavetliNot}</p>`;
  }
  function kurAc() {
    if (!benim && cagim() < KLAN_KUR || benim && !lider()) return;
    const yeni = !benim;
    taslak = yeni ? {...Arma.sec(), acik: true} : {renk: benim.renk.slice(), desen: benim.desen, simge: benim.simge, acik: benim.acik};
    kutuNo = 0;
    al("klanKurBaslik").textContent = yeni ? m.klanKur : m.klanDuzenle;
    al("klanKurTamam").textContent = yeni ? m.klanKurTamam : m.kaydet;
    al("klanAd").value = yeni ? "" : benim.isim;
    al("klanAd").disabled = !yeni;
    al("klanAdNot").textContent = yeni ? m.klanAdNot : "";
    al("klanHata").textContent = "";
    taslakCiz();
    pencereAc(kur);
  }
  al("klanRasgele").onclick = () => { Object.assign(taslak, Arma.sec()); kutuNo = 0; taslakCiz(); };
  al("klanSecenek").onclick = e => {
    const d = e.target.closest("button");
    if (!d) return;
    const t = taslak, {kac, yuva, renk, desen, simge, acik} = d.dataset;
    if (kac) {
      t.renk = t.renk.slice(0, kac);
      for (let i = 0; t.renk.length < kac; i++) if (!t.renk.includes(i)) t.renk.push(i);
      kutuNo = Math.min(kutuNo, kac - 1);
    } else if (yuva) kutuNo = Number(yuva);
    else if (renk) { // başka yuvadaki rengi seçince ikisi yer değiştirir
      const r = Number(renk), j = t.renk.indexOf(r);
      if (j >= 0) t.renk[j] = t.renk[kutuNo];
      t.renk[kutuNo] = r;
    } else if (desen) t.desen = Number(desen);
    else if (simge) t.simge = Number(simge);
    else if (acik) t.acik = acik === "1";
    const iz = Object.entries(d.dataset)[0];
    taslakCiz();
    al("klanSecenek").querySelector(`[data-${iz[0]}="${iz[1]}"]`)?.focus({preventScroll: true});
  };
  al("klanKurVazgec").onclick = () => kur.close();
  al("klanKurForm").onsubmit = async e => {
    e.preventDefault();
    if (mesgul) return;
    const isim = al("klanAd").value.trim().replace(/ +/g, " "), yeni = !benim, t = taslak;
    al("klanHata").textContent = yeni && !isimOlur(isim) ? m.klanIsimKural : "";
    if (al("klanHata").textContent) return al("klanAd").focus();
    const dugme = al("klanKurTamam");
    dugme.disabled = true;
    let dolu = false;
    const oldu = await calis(async () => {
      if (!yeni) return Bulut.klanAyar(benim.id, t);
      kurulan = sade(isim);
      if (await Bulut.klanKur(kurulan, {isim, ...t})) return Promise.all(davet.map(d => davetiSil(d.klan)));
      dolu = true;
      return false;
    });
    dugme.disabled = false;
    if (dolu) { al("klanHata").textContent = m.klanAdVar; return al("klanAd").focus(); }
    if (!oldu) return;
    kur.close();
    bildir(yeni ? m.klanKuruldu(isim) : m.klanKaydedildi);
  };

  // ---------- Davet etme ----------
  let bulunan = null;
  const gidenDavet = new Set();
  function davetCiz() {
    const l = bulunan || Sosyal.arkadaslar();
    al("klanDavetSonuc").innerHTML = l.length ? baslik(bulunan ? m.klanSonuc : m.arkadaslar) + `<ul class="dostlar">${l.filter(d => d.uid !== ben()).map(d => `<li data-uid="${kacis(d.uid)}">
      <button type="button" class="kim" data-is="profil">${Sosyal.portre(d)}${Sosyal.isimli(d, `${m.guc}: ${gucYaz(d.guc)}`)}</button>${
        benim && benim.uye[d.uid] !== undefined ? `<span class="durumYazi">${m.klandaBizde}</span>`
        : gidenDavet.has(d.uid) ? `<span class="durumYazi">${m.klanDavetGitti}</span>`
        : cagi(d) < KLAN_KATIL ? `<span class="durumYazi">Age 1</span>` : `<button type="button" data-is="davet">${m.klanCagir}</button>`}</li>`).join("")}</ul>`
      : bulunan ? `<p class="bosYazi">${m.aramaBos}</p>` : "";
  }
  async function davetAc() {
    bulunan = null;
    al("klanDavetAd").value = "";
    davetCiz();
    pencereAc(al("klanDavetPencere"), true);
    if (await Sosyal.arkadaslariOku()) davetCiz();
  }
  al("klanDavetKapat").onclick = () => al("klanDavetPencere").close();
  al("klanDavetForm").onsubmit = async e => {
    e.preventDefault();
    const ad = al("klanDavetAd").value.trim().replace(/ +/g, " ");
    if (!ad) { bulunan = null; return davetCiz(); }
    al("klanDavetSonuc").innerHTML = `<p class="bosYazi">${m.araniyor}</p>`;
    try { bulunan = await Bulut.oyuncuAra(ad); davetCiz(); }
    catch (h) { console.warn("Arama hatası:", h); al("klanDavetSonuc").innerHTML = `<p class="bosYazi">${m.aramaHata}</p>`; }
  };
  async function davetEt(uid) {
    if (!lider()) return false;
    if (sayi(benim) >= KLAN_KISI) { bildir(m.klanDolu); return false; }
    return calis(async () => {
      if (await Bulut.uyelik(uid)) { bildir(m.klandaVar); return false; }
      await Bulut.klanDavet(benim.id, uid);
      gidenDavet.add(uid);
      bildir(m.klanDavetGitti);
    });
  }
  al("klanDavetSonuc").onclick = async e => {
    const b = e.target.closest("[data-is]"), uid = b?.closest("[data-uid]").dataset.uid;
    if (!b || b.disabled) return;
    if (b.dataset.is === "profil") {
      await Sosyal.kisileriOku([uid]);
      if (Sosyal.kisi(uid)) oyuncuAc(Sosyal.kisi(uid));
      return;
    }
    await davetEt(uid);
    davetCiz();
  };

  // ---------- Profildeki klan satırı ----------
  // Kutu boş açılır, klan okununca dolar
  async function profileYaz(kutu, d) {
    const benimki = d.uid === ben();
    const yaz_ = k => {
      const davetEdilir = !k && !benimki && lider() && cagi(d) >= KLAN_KATIL;
      kutu.innerHTML = k ? `<button type="button" class="klanSerit">${Arma.svg(k)}<span><small>${m.klan}</small><b>${kacis(k.isim)}</b></span></button>`
        : davetEdilir ? `<button type="button" class="ikincil klanCagir"${gidenDavet.has(d.uid) ? " disabled" : ""}>${gidenDavet.has(d.uid) ? m.klanDavetGitti : m.klanaCagir}</button>` : "";
      kutu.onclick = async e => {
        if (e.target.closest(".klanSerit")) return benimki ? sekmeAc("klan") : ac(k.id);
        if (e.target.closest(".klanCagir") && await davetEt(d.uid)) yaz_(null);
      };
    };
    if (benimki) return hazir && yaz_(benim);
    try {
      let u = uyelik.get(d.uid);
      if (!u || Date.now() - u.zaman > 60000) uyelik.set(d.uid, u = {id: await Bulut.uyelik(d.uid), zaman: Date.now()});
      yaz_(u.id ? await klanOku(u.id) : null);
    } catch (e) { console.warn("Oyuncunun klanı okunamadı:", e); }
  }

  // ---------- Canlı veri ----------
  const gorunur = () => { Sosyal.rozet(); yenile(); };
  return {
    sade, ac,
    benimki: () => benim,
    bekleyen: () => benim ? lider() ? istek.length : 0 : davet.length,
    profileYaz,
    sekme: () => { if (panelAcik()) yenile(); },
    geldi(k) {
      const once = benim, ilk = !hazir;
      hazir = true;
      benim = k;
      if (!k || k.lider !== ben()) istek = [];
      if (!once !== !k) {
        listeZaman = 0;
        aranan = null;
        gidenDavet.clear();
        liderBellek.klan = null;
        if (!ilk && k && k.id !== kurulan) bildir(m.klanaGirdin(k.isim));
        if (!ilk && !k && !ayriliyor) bildir(m.klandanCiktin(once.isim));
        ayriliyor = false;
        profilDegisti();
      }
      if (!k) for (const d of ["klanKurma", "klanDavetPencere"]) if (al(d).open && once) al(d).close();
      if (k) setTimeout(tazele, 3000);
      gorunur();
    },
    istekler(l) {
      const yeni = l.filter(u => !istek.includes(u));
      istek = l;
      if (yeni.length) Sosyal.kisileriOku(yeni).then(() => {
        const d = Sosyal.kisi(yeni.at(-1));
        if (d && istek.includes(yeni.at(-1))) bildir(m.klanYeniIstek(d.isim));
        ciz();
      });
      gorunur();
    },
    async davetler(l) {
      const yeni = l.filter(d => !davet.some(e => e.klan === d.klan));
      davet = l;
      Sosyal.rozet();
      for (const d of l) await klanOku(d.klan).catch(() => null);
      // Kapanan ya da lideri değişen klanın daveti geçmez
      davet = davet.filter(d => okunan.get(d.klan)?.k?.lider === d.lider || benim?.id === d.klan);
      const k = yeni.length && okunan.get(yeni.at(-1).klan)?.k;
      if (k && !benim && davet.some(d => d.klan === k.id)) bildir(m.klanYeniDavet(k.isim));
      gorunur();
    },
    temizle() {
      benim = liste = aranan = bakilan = bulunan = null;
      hazir = false;
      istek = [];
      davet = [];
      listeZaman = sonTaze = 0;
      okunan.clear();
      uyelik.clear();
      gidenDavet.clear();
      for (const d of ["klanPencere", "klanKurma", "klanDavetPencere"]) if (al(d).open) al(d).close();
      al("klan").innerHTML = "";
    }
  };
})();
