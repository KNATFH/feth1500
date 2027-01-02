// Şans çarkı ve uçan sandık. Ne zaman alınabileceklerini ve ne çıkacağını sunucu
// denetler (firestore.rules carkAdimi ve sandikAdimi); burası yalnız gösterir.
"use strict";

const Sans = (() => {
  const altinIkon = '<svg class="ik"><use href="#ik-altin"/></svg>';

  // ---------- Çark ----------
  const p = al("sansCarki"), disk = al("carkDisk"), DILIM = 360 / CARK.length;
  let aci = 0, mesgul = false, donme = null, sonuc = null;
  const simge = ([tur]) => tur === "sn" ? altinIkon : tur === "kasa" ? Cizim.kasa() : tur === "altin" ? Cizim.altinKasa() : Cizim.kucuk(8, 0);
  const kisa = ([tur, n]) => tur === "sn" ? m.carkDk(n / 60) : tur === "mitik" ? m.nadir[8] : n + "x";
  const uzun = ([tur, n]) => m.gunlukOdul[tur](n);

  function kur() {
    disk.innerHTML = CARK.map((d, i) => `<span class="c-${d[0]}" style="--a:${i * DILIM}deg">${simge(d)}<b>${kisa(d)}</b></span>`).join("");
    al("carkListe").innerHTML = CARK.map(d => `<li class="c-${d[0]}">${simge(d)}<span>${uzun(d)}</span><b>${oran(d[2] / 10)}</b></li>`).join("");
  }
  function ac() {
    if (duruyor || !o || p.open || Bulut.carkKalan() === null) return;
    kur();
    pencereAc(p, true);
    ciz();
  }
  async function cevir() {
    if (mesgul || duruyor || !(Bulut.carkKalan() <= 0)) return;
    mesgul = true;
    ciz();
    try {
      sonuc = await Bulut.carkCevir();
      if (sonuc && p.open && !azHareket.matches) await don(sonuc.dilim);
    } catch (e) {
      console.warn("Çark çevrilemedi:", e);
      if (!atildi) bildir(m.kayitHata);
    }
    mesgul = false;
    bitir();
    if (o) ciz();
  }
  // Ok tepededir: kazanan dilim 6 turdan sonra onun altında durur
  function don(dilim) {
    const bas = aci % 360, hedef = 360 * 6 - dilim * DILIM + (Math.random() - 0.5) * DILIM * 0.7;
    const sure = 5200, yavasla = t => 1 - Math.pow(1 - t, 3.4);
    let t0 = 0, son = -1;
    return new Promise(tamam => {
      donme = {kes() { cancelAnimationFrame(donme.kare); donme = null; aci = hedef; disk.style.transform = `rotate(${aci}deg)`; tamam(); }};
      const kare = simdi => {
        t0 = t0 || simdi;
        const t = Math.min(1, (simdi - t0) / sure);
        aci = bas + (hedef - bas) * yavasla(t);
        disk.style.transform = `rotate(${aci.toFixed(2)}deg)`;
        const n = Math.floor(aci / DILIM + 0.5);
        if (n !== son) { son = n; bip(760, 0.03, 0.05); al("carkOk").animate([{transform: "rotate(-16deg)"}, {transform: "none"}], {duration: 110}); }
        if (t < 1) donme.kare = requestAnimationFrame(kare);
        else setTimeout(() => donme && donme.kes(), 550);
      };
      donme.kare = requestAnimationFrame(kare);
    });
  }
  // Ödülü söyler; pencere dönerken kapatıldıysa da
  function bitir() {
    const s = sonuc;
    sonuc = null;
    if (!s || atildi) return;
    const d = CARK[s.dilim], esyalar = s.esyalar.map(k => k.split("-").map(Number)), r = simge(d);
    guncelle();
    if (p.open) p.close();
    kutla({baslik: m.cark, renk: s.tur === "mitik" ? nadir[8][2] : undefined,
      alt: esyalar.length ? "+ " + esyalar.map(([i, t]) => m.nadir[i] + " " + m.tur[t]).join(", ") : s.tur === "sn" ? kazancYaz(s) : "+" + uzun(d),
      resimler: esyalar.length ? esyalar.map(([i, t]) => Cizim.kucuk(i, t)) : [r, r, r]});
  }
  p.addEventListener("close", () => { if (donme) donme.kes(); });
  al("carkAc").onclick = ac;
  al("carkKapat").onclick = () => p.close();
  al("carkDon").onclick = cevir;

  function ciz() {
    const kalan = window.Bulut ? Bulut.carkKalan() : null;
    if (kalan === null) return;
    const hazir = kalan <= 0 && !mesgul, sure = sureYaz(Math.max(1, kalan / 1000));
    al("carkSatir").classList.toggle("hazir", hazir);
    degis("carkSure", hazir ? m.carkHazir : mesgul ? "…" : m.carkKalan(sure));
    degis("carkAc", hazir ? m.carkCevir : m.carkBak);
    if (!p.open) return;
    al("carkDon").disabled = !hazir;
    degis("carkDon", mesgul ? m.carkDonuyor : hazir ? m.carkCevir : m.carkKalan(sure));
  }
  const degis = (id, yazi) => { if (al(id).textContent !== yazi) al(id).textContent = yazi; };

  // ---------- Uçan sandık ----------
  // Oyun açık ve ekran boşken 2 dakikada bir geçer; kaçan sandığın yerine yenisi 2 dakika sonra gelir
  const SANDIK = `<svg viewBox="0 0 90 112" aria-hidden="true"><path d="M45 3C20 3 5 19 4 38q7-7 14 0 6-8 13 0 7-9 14 0 7-9 14 0 7-8 13 0 7-7 14 0C85 19 70 3 45 3Z" fill="#c4372b" stroke="#4a120d" stroke-width="2"/><path d="M31 38C32 20 38 8 45 3c7 5 13 17 14 35-7-9-14-9-14 0-0-9-7-9-14 0Z" fill="#f2c45c" stroke="#7a4b09" stroke-width="1.500"/><path d="M5 39l25 36M31 39l6 36M59 39l-6 36M85 39L60 75" stroke="#e9dcc0" stroke-width="1.600" fill="none"/><path d="M25 84q0-11 10-11h20q10 0 10 11v4H25Z" fill="#a8743a" stroke="#3c230d" stroke-width="2"/><rect x="23" y="86" width="44" height="22" rx="3" fill="#8a5a2a" stroke="#3c230d" stroke-width="2"/><path d="M33 74v34M57 74v34M23 88h44" stroke="#f2c45c" stroke-width="3"/><rect x="40" y="83" width="10" height="12" rx="2" fill="#ffe08a" stroke="#7a4b09" stroke-width="1.500"/></svg>`;
  const UCUS = 13000;
  let sandik = null, sonraki = performance.now() + 30000;

  function ucur() {
    const e = document.createElement("button"), ters = Math.random() < 0.5, en = innerWidth + 110;
    const ust = document.querySelector("main").getBoundingClientRect().top + 14, oynak = Math.min(110, innerHeight * 0.14);
    e.type = "button";
    e.className = "ucanSandik";
    e.setAttribute("aria-label", m.sandik);
    e.innerHTML = SANDIK;
    e.style.top = ust + Math.random() * innerHeight * 0.22 + "px";
    document.body.appendChild(e);
    const kareler = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t, i) => ({
      transform: `translate(${(ters ? 1 - t : t) * en - 90}px,${oynak * (t + (i % 2 ? 0.25 : 0))}px)`, easing: "ease-in-out"}));
    sandik = e;
    const ucus = e.animate(kareler, {duration: UCUS, fill: "both"});
    ucus.onfinish = () => { if (sandik === e) birak(); };
    e.onpointerdown = e.onclick = olay => { olay.preventDefault(); yakala(e); };
  }
  function birak() {
    if (sandik) sandik.remove();
    sandik = null;
    sonraki = performance.now() + SANDIK_MS;
  }
  async function yakala(e) {
    if (sandik !== e || duruyor || atildi) return;
    const k = e.getBoundingClientRect(), x = k.left + k.width / 2, y = k.top + k.height / 2;
    birak();
    bip(660, 0.12, 0.08);
    bip(990, 0.2, 0.08, 0.09);
    const yazi = patlat(x, y);
    try {
      const s = await Bulut.sandikAl();
      guncelle();
      if (s.sn > 60) { yazi.remove(); return kutla({baslik: m.sandikBuyuk(s.sn / 60), alt: kazancYaz(s), resimler: [SANDIK, SANDIK, SANDIK]}); }
      yazi.innerHTML = `<b>${m.gunlukOdul.sn(s.sn)}</b>${kazancYaz(s)}`;
      const sol = Math.max(8, Math.min(innerWidth - yazi.offsetWidth - 8, x - yazi.offsetWidth / 2));
      yazi.style.left = sol + "px";
      yazi.animate([{opacity: 0, transform: "translateY(12px) scale(.8)"}, {opacity: 1, transform: "none", offset: 0.12}, {opacity: 1, transform: "translateY(-14px)", offset: 0.8},
        {opacity: 0, transform: "translateY(-34px)"}], {duration: 2600}).onfinish = () => yazi.remove();
    } catch (h) {
      console.warn("Sandık alınamadı:", h);
      yazi.remove();
      if (!atildi) bildir(m.kayitHata);
    }
  }
  // Sandığın yerinden altınlar saçılır; ödül yazısının kutusunu döndürür
  function patlat(x, y) {
    if (!azHareket.matches) for (let i = 0; i < 12; i++) {
      const a = document.createElement("i"), yon = i / 12 * 2 * Math.PI, u = 45 + Math.random() * 45;
      a.className = "sacilan";
      a.innerHTML = altinIkon;
      a.style.cssText = `left:${x}px;top:${y}px`;
      document.body.appendChild(a);
      a.animate([{transform: "translate(-50%,-50%) scale(.4)", opacity: 1}, {transform: `translate(${Math.cos(yon) * u - 12}px,${Math.sin(yon) * u - 12}px) scale(1)`, opacity: 1, offset: 0.5},
        {transform: `translate(${Math.cos(yon) * u * 1.15 - 12}px,${Math.sin(yon) * u + 46}px) scale(.7)`, opacity: 0}], {duration: 800, easing: "cubic-bezier(.2,.7,.4,1)"}).onfinish = () => a.remove();
    }
    const e = document.createElement("div");
    e.className = "sandikYazi";
    e.setAttribute("role", "status");
    e.style.top = Math.max(70, y - 20) + "px";
    document.body.appendChild(e);
    return e;
  }
  function tik() {
    ciz();
    if (sandik && (duruyor || atildi)) birak();
    if (sandik || duruyor || !o || document.hidden || donen || performance.now() < sonraki || document.querySelector("dialog[open]")) return;
    const kalan = Bulut.sandikKalan();
    if (kalan !== null && kalan <= 0) ucur();
  }
  return {tik, ac, donuyor: () => mesgul, dilYaz: () => { if (p.open) kur(); }};
})();
