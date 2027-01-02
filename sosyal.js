// Sosyal bölümü: arkadaş listesi, istekler ve arkadaşlar arası mesajlar.
// Kimin neyi okuyup yazabileceğine firestore.rules karar verir.
"use strict";

const Sosyal = (() => {
  let dostlar = null;         // null: liste henüz gelmedi
  const kisiler = new Map();  // uid -> {d: oyuncunun kaydı ya da null, zaman}
  let bulunan = null;         // arama sonucu
  let acik = null;            // açık sohbet: {id, uid, birak, liste, hata}
  let gonderiliyor = Promise.resolve(), okunuyor = false;
  const EN_COK_DOST = 99;
  let tanis = null, tanisiyor = false; // bugüne kadar edinilen arkadaşlar

  const ben = () => Bulut.kisi()?.uid;
  const oteki = c => c.uyeler.find(u => u !== ben());
  const cift = uid => (dostlar || []).find(c => c.uyeler.includes(uid));
  const ms = z => z ? z.toMillis() : 0;
  const gelen = c => !c.kabul && c.isteyen !== ben();
  const okunmadi = c => c.kabul && c.son && c.son.kim !== ben() && ms(c.son.zaman) > ms(c.okundu[ben()]);
  const kisi = uid => kisiler.get(uid)?.d;
  const ad = uid => kisi(uid)?.isim || "...";
  const panelAcik = () => al("p-arkadas").offsetParent !== null;
  const cevrimici = d => Kayit.simdi() - ms(d.zaman) < 300000;
  const gorulme = d => cevrimici(d) ? m.cevrimici : m.gorulme(sureYaz((Kayit.simdi() - ms(d.zaman)) / 1000));

  // İsim ve resimler bir dakika bellekte kalır, Firebase boşuna yorulmaz
  async function kisileriOku(uidler, omur = 60000) {
    const eksik = uidler.filter(u => !kisiler.has(u) || Date.now() - kisiler.get(u).zaman > omur);
    await Promise.all(eksik.map(async u => {
      try { kisiler.set(u, {d: await Bulut.oyuncuOku(u), zaman: Date.now()}); }
      catch (e) { console.warn("Oyuncu okunamadı:", e); }
    }));
    return eksik.length > 0;
  }

  // ---------- Arkadaş paneli ----------
  const portre = d => `<span class="kucukResim${d && cevrimici(d) ? " acik" : ""}">${d ? cerceveli(d) : resim(0)}</span>`;
  const isimli = (d, alt) => `<span class="kimAd"><span><b>${d ? kacis(d.isim) : "..."}</b>${d ? cagRozet(d) : ""}</span>${Unvan.etiket(d)}<small>${alt}</small></span>`;
  function satir(c) {
    const uid = oteki(c), d = kisi(uid), yeni = okunmadi(c);
    const alt = !d ? "" : c.kabul && yeni ? `<em>${c.son.metin ? kacis(c.son.metin) : m.mesajSilindi}</em>` : gorulme(d);
    const dugmeler = c.kabul ? `<button type="button" class="mesajDugme" data-is="mesaj" aria-label="${m.mesajDugme}"><svg class="ik"><use href="#ik-mesaj"/></svg>${yeni ? "<i></i>" : ""}</button>`
      : gelen(c) ? `<button type="button" data-is="kabul">${m.kabulEt}</button><button type="button" class="ikincil" data-is="sil">${m.reddet}</button>`
      : `<button type="button" class="ikincil" data-is="sil">${m.istekGeriAl}</button>`;
    return `<li data-uid="${kacis(uid)}"><button type="button" class="kim" data-is="profil">${portre(d)}${isimli(d, alt)}</button>${dugmeler}</li>`;
  }
  function ciz() {
    if (!panelAcik()) return;
    const l = dostlar || [], bolum = (baslik, liste) => liste.length
      ? `${baslik ? `<h3>${baslik} <small>${liste.length}</small></h3>` : ""}<ul class="dostlar">${liste.map(satir).join("")}</ul>` : "";
    // Yeni mesaj atanlar üstte, sonra en son oynayanlar
    const arkadaslar = l.filter(c => c.kabul).sort((a, b) => okunmadi(b) - okunmadi(a)
      || Math.max(ms(b.son?.zaman), ms(kisi(oteki(b))?.zaman)) - Math.max(ms(a.son?.zaman), ms(kisi(oteki(a))?.zaman)));
    al("arkadas").innerHTML = `<button type="button" id="ekleAc">${m.arkadasEkle}</button>`
      + bolum(m.istekler, l.filter(gelen))
      + (!dostlar ? `<p class="bosYazi">${m.yukleniyor}</p>` : arkadaslar.length ? bolum(m.arkadaslar, arkadaslar) : `<p class="bosYazi">${m.arkadasYok}</p>`)
      + bolum(m.gidenler, l.filter(c => !c.kabul && !gelen(c)));
  }
  async function yenile() {
    if (!dostlar || !ben()) return;
    ciz();
    if (await kisileriOku(dostlar.map(oteki))) { ciz(); sohbetUst(); }
  }
  function rozet() {
    const n = (dostlar || []).filter(c => gelen(c) || okunmadi(c)).length, k = Klan.bekleyen();
    for (const [sinif, sayi] of [["r-sosyal", n + k], ["r-arkadas", n], ["r-klan", k]])
      document.querySelectorAll("." + sinif).forEach(r => { r.textContent = sayi || ""; });
  }

  // Düğmeler: hem listede hem oyuncu profilinde
  async function yap(is, uid) {
    const c = cift(uid);
    try {
      if ((is === "istek" || is === "kabul") && (dostlar || []).filter(c => c.kabul).length >= EN_COK_DOST) return bildir(m.dostDolu(EN_COK_DOST));
      if (is === "istek") { if (!c) await Bulut.istekGonder(uid); }
      else if (!c) return;
      else if (is === "kabul") await Bulut.istekKabul(c.id);
      else if (is === "sil") {
        if (c.kabul && !confirm(m.cikarSor(ad(uid)))) return;
        await Bulut.dostSil(c.id);
      } else if (is === "mesaj") sohbetAc(c);
    } catch (e) {
      console.warn("Arkadaşlık hatası:", e);
      bildir(m.sosyalHata);
    }
  }
  const basildi = async (e, uid) => {
    const b = e.target.closest("[data-is]");
    if (!b || b.disabled) return;
    if (b.dataset.is === "profil") {
      await kisileriOku([uid]);
      if (kisi(uid)) oyuncuAc(kisi(uid));
      return;
    }
    b.disabled = true;
    await yap(b.dataset.is, uid);
    b.disabled = false;
  };
  al("arkadas").onclick = e => {
    if (e.target.closest("#ekleAc")) return ekleAc();
    const s = e.target.closest("[data-uid]");
    if (s) basildi(e, s.dataset.uid);
  };

  // ---------- Arkadaş ekleme ----------
  const iliski = uid => {
    const c = cift(uid);
    return uid === ben() ? `<span class="durumYazi">${m.sensin}</span>` : !c ? `<button type="button" data-is="istek">${m.istekGonder}</button>`
      : c.kabul ? `<span class="durumYazi">${m.arkadasin}</span>` : gelen(c) ? `<button type="button" data-is="kabul">${m.kabulEt}</button>`
      : `<span class="durumYazi">${m.istekGitti}</span>`;
  };
  function ekleAc() {
    bulunan = null;
    al("ekleAd").value = "";
    al("ekleSonuc").innerHTML = "";
    pencereAc(al("ekle"), true);
    al("ekleAd").focus();
  }
  function sonucCiz() {
    if (!bulunan) return;
    al("ekleSonuc").innerHTML = bulunan.length ? `<ul class="dostlar">${bulunan.map(d => `<li data-uid="${kacis(d.uid)}">
      <button type="button" class="kim" data-is="profil">${portre(d)}${isimli(d, `${m.guc}: ${gucYaz(d.guc)}`)}</button>${iliski(d.uid)}</li>`).join("")}</ul>`
      : `<p class="bosYazi">${m.aramaBos}</p>`;
  }
  al("ekleForm").onsubmit = async e => {
    e.preventDefault();
    const yazi = al("ekleAd").value.trim().replace(/ +/g, " "), dugme = al("ekleForm").querySelector("button");
    if (!yazi || dugme.disabled) return;
    dugme.disabled = true;
    bulunan = null;
    al("ekleSonuc").innerHTML = `<p class="bosYazi">${m.araniyor}</p>`;
    try {
      bulunan = await Bulut.oyuncuAra(yazi);
      bulunan.forEach(d => kisiler.set(d.uid, {d, zaman: Date.now()}));
      sonucCiz();
    } catch (h) {
      console.warn("Arama hatası:", h);
      al("ekleSonuc").innerHTML = `<p class="bosYazi">${m.aramaHata}</p>`;
    }
    dugme.disabled = false;
  };
  al("ekleSonuc").onclick = e => {
    const s = e.target.closest("[data-uid]");
    if (s) basildi(e, s.dataset.uid);
  };
  al("ekleKapat").onclick = () => al("ekle").close();

  // ---------- Oyuncu profilindeki düğmeler ----------
  let profildeki = null;
  function profilCiz() {
    const kutu = al("oyuncuIc").querySelector(".profilDost");
    if (!kutu || !profildeki) return;
    const c = cift(profildeki.uid);
    kutu.innerHTML = c && c.kabul ? `<button type="button" data-is="mesaj">${m.mesajDugme}</button><button type="button" class="ikincil" data-is="sil">${m.arkadasCikar}</button>`
      : c && !gelen(c) ? `<button type="button" class="ikincil" data-is="sil">${m.istekGeriAl}</button>`
      : c ? `<button type="button" data-is="kabul">${m.kabulEt}</button><button type="button" class="ikincil" data-is="sil">${m.reddet}</button>`
      : `<button type="button" data-is="istek">${m.arkadasEkle}</button>`;
  }
  function profileEkle(d) {
    profildeki = d;
    if (d.uid === ben()) return;
    kisiler.set(d.uid, {d, zaman: Date.now()});
    const kutu = document.createElement("div");
    kutu.className = "dugmeler profilDost";
    kutu.onclick = e => basildi(e, d.uid);
    al("oyuncuIc").querySelector(".profilUst").after(kutu);
    profilCiz();
  }

  // ---------- Sohbet ----------
  const pencere = al("sohbet"), kutu = al("mesajlar"), gir = al("mesajGir");
  function sohbetUst() {
    if (!acik) return;
    const d = kisi(acik.uid);
    al("sohbetKim").innerHTML = portre(d) + isimli(d, d ? gorulme(d) : "");
  }
  function sohbetAc(c) {
    if (acik && acik.id === c.id) return;
    if (acik) sohbetBirak();
    const s = acik = {id: c.id, uid: oteki(c), liste: null, hata: false};
    sohbetUst();
    mesajCiz();
    pencereAc(pencere);
    boyGir();
    boyutla();
    s.birak = Bulut.mesajDinle(c.id, liste => {
      if (acik !== s) return;
      s.liste = liste;
      mesajCiz();
      okunduYaz();
    }, e => {
      console.warn("Mesajlar okunamadı:", e);
      if (acik !== s) return;
      s.hata = true;
      mesajCiz();
    });
    kisileriOku([s.uid]).then(sohbetUst);
  }
  function sohbetBirak() {
    if (acik?.birak) acik.birak();
    acik = null;
    gir.value = "";
    kutu.innerHTML = "";
  }
  pencere.addEventListener("close", sohbetBirak);
  al("sohbetKapat").onclick = () => pencere.close();
  al("sohbetKim").onclick = () => { if (acik && kisi(acik.uid)) oyuncuAc(kisi(acik.uid)); };

  function mesajCiz(yerinde) {
    const {liste, hata} = acik, yer = kutu.scrollTop, sonda = kutu.scrollHeight - kutu.scrollTop - kutu.clientHeight < 80;
    if (hata || !liste || !liste.length) {
      kutu.innerHTML = `<p class="bosYazi">${hata ? m.sohbetHata : liste ? m.mesajYok : m.yukleniyor}</p>`;
      return;
    }
    let gun = "";
    kutu.innerHTML = liste.map(x => {
      const t = x.zaman ? new Date(ms(x.zaman)) : new Date(), g = t.toLocaleDateString(dil, {day: "numeric", month: "long"});
      const ayrac = g !== gun ? `<p class="gun">${g}</p>` : "";
      gun = g;
      return `${ayrac}<div class="balon${x.kim === ben() ? " benim" : ""}${x.bekliyor ? " bekliyor" : ""}${x.silindi ? " silindi" : ""}"${x.kim === ben() && !x.silindi && !x.bekliyor ? ` data-no="${kacis(x.id)}"` : ""}><span>${x.silindi ? m.mesajSilindi : kacis(x.metin)}</span><small>${t.toLocaleTimeString(dil, {hour: "2-digit", minute: "2-digit"})}</small></div>${acik.secili === x.id && !x.silindi ? `<button type="button" class="mesajSil ikincil">${m.mesajSil}</button>` : ""}`;
    }).join("");
    // Eski mesajları okurken yeni mesaj sayfayı kaydırmasın
    if (yerinde && !sonda) kutu.scrollTop = yer;
    else if (yerinde || sonda || !acik.acildi || liste.at(-1).kim === ben()) kutu.scrollTop = kutu.scrollHeight;
    acik.acildi = true;
  }
  async function okunduYaz() {
    const c = acik && pencere.open && (dostlar || []).find(c => c.id === acik.id);
    if (!c || !okunmadi(c) || document.hidden || okunuyor) return;
    okunuyor = true;
    try { await Bulut.mesajOkundu(c.id); }
    catch (e) { console.warn("Okundu yazılamadı:", e); }
    okunuyor = false;
  }
  function boyGir() {
    gir.style.height = "auto";
    gir.style.height = Math.min(110, gir.scrollHeight + 2) + "px";
  }
  // Telefonda klavye açılınca yazı kutusu görünür kalsın
  function boyutla() {
    if (!pencere.open || !window.visualViewport) return;
    const dip = kutu.scrollHeight - kutu.scrollTop - kutu.clientHeight < 80;
    pencere.style.setProperty("--boy", visualViewport.height + "px");
    pencere.style.setProperty("--ust", visualViewport.offsetTop + "px");
    if (dip) kutu.scrollTop = kutu.scrollHeight;
  }
  if (window.visualViewport) for (const a of ["resize", "scroll"]) visualViewport.addEventListener(a, boyutla);
  gir.oninput = boyGir;
  gir.onkeydown = e => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    al("mesajForm").requestSubmit();
  };
  // Mesajlar sırayla gider; sunucu art arda mesajlar arasında kısa bir ara ister
  let sonGiden = 0;
  al("mesajForm").onsubmit = e => {
    e.preventDefault();
    const metin = gir.value.trim(), s = acik;
    if (!metin || !s) return;
    gir.value = "";
    boyGir();
    gir.focus();
    gonderiliyor = gonderiliyor.then(async () => {
      const ara = ms => new Promise(r => setTimeout(r, ms));
      for (let n = 0; ; n++) {
        await ara(Math.max(0, sonGiden + 900 - Date.now()));
        try { await Bulut.mesajGonder(s.id, metin); sonGiden = Date.now(); return; }
        catch (h) {
          sonGiden = Date.now();
          if (n < 1 && h.code === "permission-denied") continue;
          console.warn("Mesaj hatası:", h);
          bildir(m.mesajHata);
          if (acik === s && !gir.value) { gir.value = metin; boyGir(); }
          return;
        }
      }
    });
  };

  // Mesajına dokununca altında "Sil" çıkar
  kutu.onclick = async e => {
    const b = e.target.closest(".balon.benim[data-no]"), sil = e.target.closest(".mesajSil"), s = acik;
    if (!s || !s.liste) return;
    if (!sil) {
      if (b && !getSelection().isCollapsed) return; // yazı seçiliyor
      const yeni = b && s.secili !== b.dataset.no ? b.dataset.no : "";
      if (yeni === (s.secili || "")) return;
      s.secili = yeni;
      mesajCiz(true);
      return;
    }
    const x = s.liste.find(x => x.id === s.secili);
    if (!x || !confirm(m.mesajSilSor)) return;
    sil.disabled = true;
    const son = () => (dostlar || []).find(c => c.id === s.id)?.son?.id === x.id;
    try {
      // Tam o sırada yeni mesaj geldiyse özet artık bu mesaj değildir: bir kez daha denenir
      try { await Bulut.mesajSil(s.id, x, son()); }
      catch (h) {
        if (h.code !== "permission-denied") throw h;
        await new Promise(r => setTimeout(r, 1200));
        await Bulut.mesajSil(s.id, x, son());
      }
      s.secili = "";
    } catch (h) {
      console.warn("Mesaj silinemedi:", h);
      bildir(m.sosyalHata);
    }
    if (acik === s) mesajCiz(true);
  };

  // ---------- Şikâyet ----------
  let sikayetlenen = null;
  al("sikayetAc").onclick = () => {
    if (!acik) return;
    sikayetlenen = {id: acik.id, uid: acik.uid};
    al("sikayetForm").reset();
    al("sikayetBaslik").textContent = m.sikayetBaslik(ad(acik.uid));
    al("sikayetNeden").innerHTML = Object.entries(m.sikayetNeden).map(([k, y]) => `<option value="${k}">${y}</option>`).join("");
    pencereAc(al("sikayet"));
  };
  al("sikayetVazgec").onclick = () => al("sikayet").close();
  al("sikayetForm").onsubmit = async e => {
    e.preventDefault();
    const s = sikayetlenen, dugme = al("sikayetGonder");
    if (!s || dugme.disabled) return;
    dugme.disabled = true;
    try {
      const oldu = await Bulut.sikayetEt(s.id, s.uid, al("sikayetNeden").value, al("sikayetYazi").value.trim());
      al("sikayet").close();
      bildir(oldu ? m.sikayetGitti : m.sikayetVar);
    } catch (h) {
      console.warn("Şikâyet gönderilemedi:", h);
      bildir(m.sosyalHata);
    }
    dugme.disabled = false;
  };

  // ---------- Arkadaş sayısı (unvanlar) ----------
  async function tanisYaz() {
    if (tanisiyor || !ben()) return;
    tanisiyor = true;
    const kim = ben();
    try {
      const l = tanis || await Bulut.tanisOku();
      if (ben() === kim) tanis = l;
      for (;;) {
        const c = tanis && tanis.length < EN_COK_DOST && ben() === kim && (dostlar || []).find(c => c.kabul && !tanis.includes(oteki(c)));
        if (!c) break;
        const yeni = tanis.concat(oteki(c));
        await Bulut.tanisYaz(yeni);
        if (ben() === kim) tanis = yeni;
      }
    } catch (e) { console.warn("Arkadaş sayısı yazılamadı:", e); }
    tanisiyor = false;
  }

  // ---------- Canlı liste ----------
  async function geldi(liste) {
    const once = dostlar;
    dostlar = liste;
    tanisYaz();
    if (acik && !liste.some(c => c.id === acik.id && c.kabul)) pencere.close(); // arkadaşlık bitti
    rozet();
    ciz();
    sonucCiz();
    profilCiz();
    okunduYaz();
    const haber = !once ? [] : liste.map(c => {
      const e = once.find(e => e.id === c.id), sohbette = acik && pencere.open && acik.id === c.id;
      return gelen(c) && !e ? [c, "yeniIstek"] : c.kabul && e && !e.kabul && c.isteyen === ben() ? [c, "yeniArkadas"]
        : okunmadi(c) && !sohbette && c.son.id !== e?.son?.id ? [c, "yeniMesaj"] : null;
    }).filter(Boolean);
    if (panelAcik() || haber.length) await yenile();
    if (haber.length) {
      const [c, tur] = haber.at(-1);
      if (kisi(oteki(c))) bildir(m[tur](ad(oteki(c))));
    }
  }
  document.addEventListener("visibilitychange", okunduYaz);
  setInterval(() => { if (!document.hidden && panelAcik()) yenile(); }, 65000);

  return {
    geldi, rozet, profileEkle, kisi, kisileriOku, portre, isimli,
    arkadaslar: () => (dostlar || []).filter(c => c.kabul).map(c => kisi(oteki(c))).filter(Boolean),
    arkadaslariOku: () => kisileriOku((dostlar || []).filter(c => c.kabul).map(oteki), 300000), dostSayisi: () => tanis ? tanis.length : 0,
    ac: () => { if (panelAcik()) yenile(); },
    temizle() { // çıkış yapıldı ya da bağlantı bırakıldı
      dostlar = bulunan = profildeki = tanis = sikayetlenen = null;
      kisiler.clear();
      if (pencere.open) pencere.close();
      if (al("ekle").open) al("ekle").close();
      if (al("sikayet").open) al("sikayet").close();
      al("arkadas").innerHTML = "";
      rozet();
    }
  };
})();
