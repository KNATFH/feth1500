// Resimler ve simgeler. Eşya, birlik ve kasa resimleri resim/ klasöründedir;
// bunlar arac/atolye.html'deki 3B atölyede üretilir.
"use strict";

const Cizim = (() => {
  const SURUM = "11"; // resimler değişince artır
  const simgeler = `
    <symbol id="ik-altin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#f6b92c" stroke="#7a4a08" stroke-width="1.6"/><circle cx="12" cy="12" r="7.4" fill="#ffd95e" stroke="#c98412" stroke-width="1.2"/><path d="M13.6 7.6A4.6 4.6 0 1 0 13.6 16.4A5.2 5.2 0 0 1 13.6 7.6Z" fill="#a8650c"/></symbol>
    <symbol id="ik-elmas" viewBox="0 0 24 24"><path d="M6.200 3H17.800L23 9.500L12 22L1 9.500Z" fill="#5cc8ff" stroke="#0d3f6b" stroke-width="1.500" stroke-linejoin="round"/><path d="M6.200 3L8 9.500H1ZM17.800 3L16 9.500H23Z" fill="#a6e4ff"/><path d="M8 9.500L12 3L16 9.500Z" fill="#e6f8ff"/><path d="M8 9.500H16L12 22Z" fill="#2f9bef"/></symbol>
    <symbol id="ik-ayar" viewBox="0 0 24 24"><g fill="#d9b566"><path d="M10 1.500H14L14.700 4.700L17.400 5.900L20.100 4.100L22.700 6.900L20.700 9.500L21.500 12L20.700 14.500L22.700 17.100L20.100 19.900L17.400 18.100L14.700 19.300L14 22.500H10L9.300 19.300L6.600 18.100L3.900 19.900L1.300 17.100L3.300 14.500L2.500 12L3.300 9.500L1.300 6.900L3.900 4.100L6.600 5.900L9.300 4.700Z"/></g><circle cx="12" cy="12" r="4" fill="#141d1b"/></symbol>
    <symbol id="ik-canta" viewBox="0 0 24 24"><g stroke="#2a1710" stroke-width="1.3" stroke-linejoin="round"><path d="M8 7V5A4 4 0 0 1 16 5V7" fill="none" stroke="#d9b566" stroke-width="2.2"/><path d="M4 9Q4 6.500 7 6.500H17Q20 6.500 20 9L21 20Q21 22 19 22H5Q3 22 3 20Z" fill="#8f6f35"/><path d="M4 9Q4 6.500 7 6.500H17Q20 6.500 20 9V11Q12 17 4 11Z" fill="#d9b566"/><rect x="10" y="11.500" width="4" height="5" rx="1" fill="#f4dfae"/></g></symbol>
    <symbol id="ik-dunya" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#2c7fb0" stroke="#0e2f45" stroke-width="1.6"/><path d="M4 7C7 3 11 3 12 5C13 8 9 8 9 11C9 14 5 13 3 11ZM13 12C16 9 20 10 21.500 12C21 17 18 20 15 20.500C15 17 12 15 13 12ZM15 3.500C18 4 20 6 20.500 8C18 8 15 7 15 3.500Z" fill="#e2452f"/></symbol>
    <symbol id="ik-guc" viewBox="0 0 24 24"><g stroke="#2a1710" stroke-width="1.2" stroke-linejoin="round"><path d="M3 2L6.5 3L18 15L15 18L3 6Z" fill="#dfe9ef"/><path d="M21 2L17.500 3L6 15L9 18L21 6Z" fill="#b9cad4"/><path d="M12.500 18.500L18.500 12.500L20 14L17.800 16.200L21.500 20L20 21.500L16.200 17.800L14 20ZM11.500 18.500L5.500 12.500L4 14L6.200 16.200L2.500 20L4 21.500L7.800 17.800L10 20Z" fill="#f59e0b"/></g></symbol>
    <symbol id="ik-lider" viewBox="0 0 24 24"><path d="M7 3h10v2h4v3c0 3-2 5-4.6 5.2A5.6 5.6 0 0 1 13.4 16v2.4H17V21H7v-2.600h3.600V16a5.600 5.600 0 0 1-3-2.800C5 13 3 11 3 8V5h4Zm0 4H5v1c0 1.300.7 2.400 2 2.900Zm10 0v3.900c1.300-.5 2-1.600 2-2.900V7Z" fill="#d9b566"/></symbol>
    <symbol id="ik-sosyal" viewBox="0 0 24 24"><path d="M16.500 4.200a3.600 3.600 0 0 1 2 6.700v.7c2.300.7 3.900 2.200 4.200 5.400H18c-.6-2.300-1.900-3.700-3.800-4.600a6 6 0 0 0 .4-7.700 3.600 3.600 0 0 1 1.900-.5Z" fill="#a9823a"/><path d="M8.800 3.500a4.300 4.300 0 0 1 2.400 7.900v.9c3 .8 5 2.800 5.300 7.200H1c.3-4.400 2.300-6.400 5.400-7.200v-.9a4.300 4.300 0 0 1 2.400-7.900Z" fill="#d9b566"/></symbol>
    <symbol id="ik-klan" viewBox="0 0 24 24"><path d="M3 3.500Q8 4.500 12 2Q16 4.500 21 3.500V12Q20 19 12 22.500Q4 19 3 12Z" fill="#d9b566"/><path d="M12 2Q16 4.500 21 3.500V12Q20 19 12 22.500Z" fill="#a9823a"/><path d="M12 7l1.600 3.300 3.600.4-2.700 2.400.8 3.600-3.300-1.800-3.300 1.800.8-3.600-2.700-2.400 3.600-.4Z" fill="#fff4d8"/></symbol>
    <symbol id="ik-mesaj" viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4.500V17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="currentColor"/></symbol>
    <symbol id="ik-kasa" viewBox="0 0 24 24"><g stroke="#2a1710" stroke-width="1.2" stroke-linejoin="round"><path d="M2 11Q2 4.500 8 4.500H16Q22 4.500 22 11Z" fill="#b47a3c"/><path d="M2 11H22V19.500H2Z" fill="#8f5a28"/><path d="M5.500 5.200V19.500M18.500 5.200V19.500" stroke="#f2c45c" stroke-width="2.200"/><rect x="9.800" y="9" width="4.400" height="5" rx="1" fill="#ffe39a"/></g></symbol>
    <symbol id="ik-zar" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4.500" fill="#f4e6c4" stroke="#2a1710" stroke-width="1.300"/><g fill="#c4372b"><circle cx="8" cy="8" r="1.900"/><circle cx="16" cy="8" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="8" cy="16" r="1.900"/><circle cx="16" cy="16" r="1.900"/></g></symbol>
    <symbol id="ik-kale" viewBox="0 0 24 24"><path d="M2.500 21.500V9H5V11H7V6H9.500V8H11V3.500L16 5 12.500 6.500V8H14.500V6H17V11H19V9H21.500V21.500Z" fill="#d9b566" stroke="#2a1710" stroke-width="1.200" stroke-linejoin="round"/><path d="M9.500 21.500V17.500a2.500 2.500 0 0 1 5 0V21.500Z" fill="#4a2c12"/></symbol>
    <symbol id="ik-tomar" viewBox="0 0 24 24"><path d="M6 4H19Q21 4 21 6.500H8V18Q8 20.500 5.500 20.500T3 18V16H6Z" fill="#c9974a" stroke="#2a1710" stroke-width="1.200"/><path d="M6 4Q8 4 8 6.500V18Q8 20.500 5.500 20.500H16Q18.500 20.500 18.500 18V6.500" fill="#f4e6c4" stroke="#2a1710" stroke-width="1.200"/><path d="M10.500 10H16M10.500 13H16M10.500 16H14" stroke="#8f5a28" stroke-width="1.400"/></symbol>
    <symbol id="ik-profil" viewBox="0 0 24 24"><path d="M12 2.500c2.900 0 4.700 2.200 4.700 5.200 0 1.900-.8 3.600-1.900 4.600v1c0 .9.700 1.300 1.900 1.800 3 1.100 4.900 2.700 5.300 6.400H2c.4-3.700 2.300-5.300 5.300-6.400 1.200-.5 1.900-.9 1.900-1.800v-1c-1.100-1-1.900-2.700-1.900-4.600 0-3 1.800-5.200 4.700-5.200Z" fill="#d9b566"/></symbol>`;
  // ---------- Age çerçeveleri ----------
  // Resim 60,60 merkezli 44 yarıçaplı dairededir; çerçeve onun çevresini sarar
  const cevir = (n, bas, f) => Array.from({length: n}, (_, i) => `<g transform="rotate(${(bas + i * 360 / n).toFixed(1)} 60 60)">${f(i)}</g>`).join("");
  const gecis = (id, ...r) => `<linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1">${r.map((c, i) => `<stop offset="${i / (r.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const halka = (renk, koyu, acik) => `<circle cx="60" cy="60" r="47.500" fill="none" stroke="${koyu}" stroke-width="9.500"/><circle cx="60" cy="60" r="47.500" fill="none" stroke="url(#${renk})" stroke-width="7"/><circle cx="60" cy="60" r="44.300" fill="none" stroke="${koyu}" stroke-width="1"/><circle cx="60" cy="60" r="49.800" fill="none" stroke="${acik}" stroke-width=".9" opacity=".75"/>`;
  // Defne dalı: iki yanda aşağıdan yukarı açılan yapraklar
  const dal = yon => Array.from({length: 7}, (_, i) => `<g transform="rotate(${yon * (160 - i * 19)} 60 60)"><path d="M60 13.500q${yon * -9} -1 ${yon * -13} -9q${yon * 9} -1.500 13 9Z" fill="url(#cg2)" stroke="#6b4204" stroke-width="1.100"/></g>`).join("");
  const kristal = (boy, en) => `<path d="M60 ${13 - boy}L${60 + en} 9L60 17L${60 - en} 9Z" fill="url(#cg4b)" stroke="#0e3f74" stroke-width="1.100" stroke-linejoin="round"/><path d="M60 ${13 - boy}V17L${60 - en} 9Z" fill="#fff" opacity=".42"/>`;
  const cerceveler = gecis("cg1", "#f0b98a", "#a8612f", "#6d3717") + gecis("cg2", "#fff3b8", "#f2b62a", "#a96a08") + gecis("cg3", "#c9f7cf", "#35b559", "#0f5b2c") + gecis("cg3b", "#e8efe9", "#8fa398", "#46584d") + gecis("cg4", "#f2fbff", "#63c3ff", "#1b62d6") + gecis("cg4b", "#dff5ff", "#58bdff", "#1a5fd0")
    + `<symbol id="cer-1" viewBox="0 0 120 120">${halka("cg1", "#3a1a0a", "#ffd9b0")}${cevir(8, 22.5, () => '<circle cx="60" cy="12.500" r="2.300" fill="#ffd9b0" stroke="#4a210d" stroke-width="1"/>')}<path d="M60 3l9 8-9 11-9-11Z" fill="#d8382c" stroke="#4a120d" stroke-width="1.600" stroke-linejoin="round"/><path d="M60 3v19l-9-11Z" fill="#ff8a72"/></symbol>`
    + `<symbol id="cer-2" viewBox="0 0 120 120">${halka("cg2", "#5a3503", "#fffbe0")}${dal(1)}${dal(-1)}<path d="M47 16L44 3l8 5 8-8 8 8 8-5-3 13Z" fill="url(#cg2)" stroke="#6b4204" stroke-width="1.500" stroke-linejoin="round"/><circle cx="60" cy="10.500" r="2.300" fill="#d8382c"/></symbol>`
    + `<symbol id="cer-3" viewBox="0 0 120 120">${cevir(12, 15, () => '<path d="M54.500 12L56 4.500H64L65.500 12Z" fill="url(#cg3b)" stroke="#1e2b23" stroke-width="1.100" stroke-linejoin="round"/>')}${halka("cg3b", "#18241c", "#fff")}${cevir(4, 45, () => '<path d="M48 13.300A47.500 47.500 0 0 1 72 13.300" fill="none" stroke="#0b3a1b" stroke-width="5"/><path d="M48.500 13.300A47.500 47.500 0 0 1 71.500 13.300" fill="none" stroke="#5dff8c" stroke-width="2.800"/>')}<path d="M44 9l16-8 16 8-4 9H48Z" fill="url(#cg3)" stroke="#0b2a15" stroke-width="1.500" stroke-linejoin="round"/><path d="M60 4.500l1.900 3.900 4.200.5-3.100 2.900.8 4.200-3.800-2.100-3.800 2.100.8-4.200-3.100-2.900 4.200-.5Z" fill="#fff"/></symbol>`
    + `<symbol id="cer-4" viewBox="0 0 120 120">${cevir(16, 11.25, i => kristal(i % 2 ? 5 : 8, 4.5))}${halka("cg4", "#0d3566", "#fff")}${[90, 180, 270].map(a => `<g transform="rotate(${a} 60 60)">${kristal(12, 6.5)}</g>`).join("")}<path d="M51 1.500H69L75.500 9L60 23.500L44.500 9Z" fill="#5cc8ff" stroke="#0d3f6b" stroke-width="1.500" stroke-linejoin="round"/><path d="M51 1.500L54 9H44.500ZM69 1.500L66 9H75.500Z" fill="#a6e4ff"/><path d="M54 9L60 1.500L66 9Z" fill="#fff"/><path d="M54 9H66L60 23.500Z" fill="#2f9bef"/></symbol>`;
  const yol = ad => `resim/${ad}.webp?v=${SURUM}`;
  const img = (ad, ek = "") => `<img class="cizim" src="${yol(ad)}" alt="" width="360" height="360" decoding="async" draggable="false"${ek}>`;
  // Hareketli sahne: arkada nadirliğin ışığı, önde eşyanın üzerinden geçen parıltı
  const sahne = (ad, sinif, ek) => `<span class="sahne ${sinif}" style="--r:url(${yol(ad)})"><i class="fon"></i>${img(ad, ek)}<i class="parilti"></i></span>`;
  return {
    kur() {
      const kutu = document.createElement("div");
      kutu.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${simgeler}${cerceveler}</defs></svg>`;
      document.body.prepend(kutu.firstChild);
      // Pencere başlıklarının simgeleri
      const ikonlar = {gorev: "tomar", devlet: "kale", kasa: "kasa", mini: "zar", ordu: "guc", esya: "canta", unvan: "lider", lider: "lider", arkadas: "sosyal", klan: "klan", profil: "profil", ayar: "ayar"};
      for (const p in ikonlar) document.querySelector(`#p-${p} .bas`).insertAdjacentHTML("afterbegin", `<svg class="ik basIk" aria-hidden="true"><use href="#ik-${ikonlar[p]}"/></svg>`);
    },
    // Çark dönerken boş kart görünmesin diye resimler boş zamanda indirilir
    onYukle() {
      if (navigator.connection && navigator.connection.saveData) return;
      const adlar = ["kasa", "altin-kasa", "ultra"];
      nadir.forEach((_, i) => { for (let t = 0; t < turSayisi(i); t++) adlar.push(i + "-" + t); });
      const sonraki = () => {
        const ad = adlar.shift();
        if (!ad) return;
        const r = new Image();
        r.onload = r.onerror = sonraki;
        r.src = yol(ad);
      };
      for (let n = 0; n < 4; n++) sonraki();
    },
    kucuk: (i, t) => img(i + "-" + t),
    canli: (i, t) => sahne(i + "-" + t, "n" + i, ' loading="lazy"'),
    buyuk: (i, t) => sahne(i + "-" + t, "n" + i + " dev", ""),
    ultra: () => sahne("ultra", "n9 ulu", ""),
    kasa: () => img("kasa"),
    altinKasa: () => img("altin-kasa"),
    birlik: i => img("b" + i),
    cerceve: n => n ? `<svg class="cerceve c${n}" viewBox="0 0 120 120" aria-hidden="true"><use href="#cer-${n}"/></svg>` : ""
  };
})();
