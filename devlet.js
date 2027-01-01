// Devlet boyutları: dünyanın yüzdesine göre 13 basamak, çizimleri ve penceresi.
"use strict";

const Devlet = (() => {
  // ---------- Çizim parçaları ----------
  // x: orta, y: zemin, s: ölçek. Işık soldan gelir, sağ yüz koyudur.
  const p = (d, renk) => `<path d="${d}" fill="${renk}"/>`;
  const cadir = (x, y, s, a = "#f1e2c0", b = "#cdae7c", serit = "#c8402f") => `<g transform="translate(${x} ${y}) scale(${s})">
    ${p("M-13 0V-8Q-10 -15 0 -18Q10 -15 13 -8V0Z", a)}${p("M2 0V-17.700Q10 -15 13 -8V0Z", b)}
    ${p("M-13 -8H13V-5.500H-13Z", serit)}${p("M-3.500 0V-7Q0 -10 3.500 -7V0Z", "#5a2c1c")}${p("M-2.500 -17.500H2.500V-19.500H-2.500Z", "#7a4a2c")}</g>`;
  const ev = (x, y, s, cati = "#c4472f") => `<g transform="translate(${x} ${y}) scale(${s})">
    ${p("M-9 0V-11H9V0Z", "#f0dfb8")}${p("M3 0V-11H9V0Z", "#cfb283")}${p("M-11.500 -10L-5 -19H5L11.500 -10Z", cati)}${p("M3 -10V-19H5L11.500 -10Z", "#00000030")}
    ${p("M-2.500 0V-6.500H1.500V0Z", "#6b3a22")}${p("M-7 -8H-4V-5H-7ZM4.500 -8H7.500V-5H4.500Z", "#ffcf5a")}</g>`;
  const agac = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${p("M-1.300 0V-7H1.300V0Z", "#6b4326")}<circle cy="-11" r="6.500" fill="#3f9a56"/><circle cx="2" cy="-9.500" r="4.500" fill="#2c7a45"/></g>`;
  const bayrak = (x, y, h, renk = "#e23b2c") => `${p(`M${x - .6} ${y}V${y - h}H${x + .6}V${y}Z`, "#f0dfb8")}${p(`M${x + .6} ${y - h}L${x + 9} ${y - h + 2.5}L${x + .6} ${y - h + 6}Z`, renk)}`;
  // Mazgallı ya da külahlı kule
  const kule = (x, y, w, h, kulah, tas = "#d9cba8", koyu = "#a8976f") => {
    const l = x - w / 2, r = x + w / 2, u = y - h, d = w / 5;
    return p(`M${l} ${y}V${u}H${r}V${y}Z`, tas) + p(`M${x + w * .15} ${y}V${u}H${r}V${y}Z`, koyu)
      + (kulah ? p(`M${l - 1.5} ${u}L${x} ${u - w * 1.2}L${r + 1.5} ${u}Z`, kulah) + p(`M${x + w * .15} ${u}L${x} ${u - w * 1.2}L${r + 1.5} ${u}Z`, "#00000030")
        : p(`M${l - 1} ${u}V${u - 4}H${l + d}V${u - 2}H${l + 2 * d}V${u - 4}H${l + 3 * d}V${u - 2}H${l + 4 * d}V${u - 4}H${r + 1}V${u}Z`, tas))
      + p(`M${x - 1.2} ${u + 9}V${u + 5}Q${x} ${u + 3} ${x + 1.2} ${u + 5}V${u + 9}Z`, "#4a3524");
  };
  const kubbe = (x, y, r, renk = "#3fa7a0", koyu = "#2b7b78") => p(`M${x - r} ${y}V${y - r * .5}H${x + r}V${y}Z`, "#efe0ba")
    + p(`M${x + r * .3} ${y}V${y - r * .5}H${x + r}V${y}Z`, "#c9b083")
    + p(`M${x - r} ${y - r * .5}A${r} ${r} 0 0 1 ${x + r} ${y - r * .5}Z`, renk) + p(`M${x + r * .3} ${y - r * .5}V${y - r * 1.45}A${r} ${r} 0 0 1 ${x + r} ${y - r * .5}Z`, koyu)
    + p(`M${x - .7} ${y - r * 1.5}V${y - r * 1.5 - 5}H${x + .7}V${y - r * 1.5}Z`, "#ffd75e");
  const minare = (x, y, h) => p(`M${x - 1.6} ${y}V${y - h}H${x + 1.6}V${y}Z`, "#f3e7c9") + p(`M${x - 2.6} ${y - h * .7}H${x + 2.6}V${y - h * .7 + 2}H${x - 2.6}Z`, "#c9b083")
    + p(`M${x - 2.2} ${y - h}L${x} ${y - h - 8}L${x + 2.2} ${y - h}Z`, "#3b6fa8");
  const sur = (x1, x2, y, h) => {
    let u = `M${x1} ${y}V${y - h}`;
    for (let x = x1; x < x2; x += 6) u += `H${Math.min(x + 3, x2)}V${y - h + 3}H${Math.min(x + 6, x2)}V${y - h}`;
    return p(u + `V${y}Z`, "#cdbd96") + p(`M${x1} ${y}V${y - 3}H${x2}V${y}Z`, "#a8976f");
  };
  const kapi = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${p("M-6 0V-8A6 6 0 0 1 6 -8V0Z", "#5a3820")}${p("M-.5 0V-14H.5V0ZM-6 -6H6V-5H-6Z", "#2f1c10")}</g>`;
  const saray = (x, y, w, h) => {
    let s = p(`M${x - w / 2} ${y}V${y - h}H${x + w / 2}V${y}Z`, "#b99a62") + p(`M${x - w / 2 - 2} ${y - h}L${x} ${y - h - w * .24}L${x + w / 2 + 2} ${y - h}Z`, "#f3e4bd")
      + p(`M${x - w / 2 - 3} ${y}V${y - 3}H${x + w / 2 + 3}V${y}Z`, "#f3e4bd");
    for (let i = 0; i < 6; i++) { const k = x - w / 2 + 1 + i * (w - 5) / 5; s += p(`M${k} ${y - 3}V${y - h}H${k + 3}V${y - 3}Z`, "#fff3d3"); }
    return s;
  };
  const tac = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${p("M-14 0L-16 -13L-7.500 -6L0 -17L7.500 -6L16 -13L14 0Z", "#ffcf4a")}${p("M0 -17L7.500 -6L16 -13L14 0H4Z", "#e59d22")}${p("M-14 0H14V4H-14Z", "#ffe58a")}
    <circle cx="-16" cy="-14" r="2" fill="#ff5a48"/><circle cy="-18" r="2.300" fill="#58d0ff"/><circle cx="16" cy="-14" r="2" fill="#ff5a48"/></g>`;
  const kisi = (x, y, renk) => `<circle cx="${x}" cy="${y - 8}" r="2" fill="#f2c79a"/>${p(`M${x - 2.6} ${y}L${x - 1.6} ${y - 6}H${x + 1.6}L${x + 2.6} ${y}Z`, renk)}`;
  const isin = (x, y, r, renk) => Array.from({length: 16}, (_, i) => {
    const a = i / 16 * 2 * Math.PI, b = a + .16, n = v => v.toFixed(1);
    return p(`M${x} ${y}L${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}L${n(x + r * Math.cos(b))} ${n(y + r * Math.sin(b))}Z`, renk);
  }).join("");

  // [gök, güneş, uzak tepe, zemin, sahne]
  const SAHNELER = [
    ["#2f4a7d", "#ffd98a", "#39598c", "#4f8a4c", cadir(46, 78, 1.5) + kisi(74, 80, "#d8492f") + kisi(82, 81, "#2f78b8") + p("M66 86L70 77L72 81L74 76L78 86Z", "#ff9a2e") + p("M69 86L72 80L75 86Z", "#ffe06a")],
    ["#355c93", "#ffd98a", "#41699c", "#559550", agac(84, 74, 1.1) + cadir(28, 74, 1) + cadir(66, 74, 1, "#ecd3a4", "#c49d66", "#2f78b8") + cadir(46, 85, 1.25)],
    ["#3a6fa8", "#ffe09a", "#4a7fae", "#5b9f52", cadir(18, 70, .7) + cadir(38, 68, .7, "#ecd3a4", "#c49d66", "#2f78b8") + cadir(63, 68, .7) + cadir(84, 71, .75, "#ecd3a4", "#c49d66", "#2f78b8") + cadir(30, 86, 1.1) + cadir(70, 86, 1.1, "#f1e2c0", "#cdae7c", "#e0a02a") + bayrak(50, 82, 38)],
    ["#3f82bd", "#ffe6a6", "#5490ba", "#62a852", cadir(20, 70, .75) + cadir(81, 70, .75) + bayrak(29, 74, 40) + bayrak(72, 74, 40, "#2f78b8") + cadir(50, 82, 1.9, "#fff0cf", "#dcb878", "#e23b2c")
      + p("M4 92V84L7 81L10 84V92ZM12 92V84L15 81L18 84V92ZM20 92V84L23 81L26 84V92ZM74 92V84L77 81L80 84V92ZM82 92V84L85 81L88 84V92ZM90 92V84L93 81L96 84V92Z", "#8a5a30")],
    ["#4a97cf", "#fff0b0", "#6aa86c", "#6bb554", agac(14, 72, 1.1) + agac(88, 72, 1.2) + ev(34, 72, 1) + ev(66, 71, 1, "#d98a2c") + ev(50, 87, 1.35) + p("M70 92L74 80H94L96 92Z", "#e6b93e") + p("M76 92L78 80H80L79 92ZM84 92V80H86V92ZM91 92L90 80H92L94 92Z", "#c08f24")],
    ["#4f9bd2", "#fff0b0", "#6a9f7c", "#64ab50", ev(20, 78, .95) + ev(82, 78, .95, "#d98a2c") + kule(50, 78, 20, 36) + bayrak(50, 39, 14) + sur(28, 72, 84, 13) + kapi(50, 84, .8) + agac(12, 90, .9)],
    ["#58a4d8", "#fff3bd", "#7ba9a0", "#7cb35c", minare(70, 70, 36) + kubbe(54, 72, 13) + ev(24, 74, .95) + ev(84, 75, .9, "#d98a2c") + ev(38, 86, 1) + ev(62, 87, 1.05, "#2f78b8") + ev(14, 87, .9, "#d98a2c") + ev(87, 88, .9)],
    ["#5fade0", "#fff6c8", "#86aab4", "#8cab66", ev(12, 68, .8) + ev(28, 65, .8, "#d98a2c") + ev(75, 65, .8) + ev(90, 68, .8, "#2f78b8") + minare(32, 74, 46) + minare(68, 74, 46) + kubbe(50, 74, 17)
      + ev(12, 84, .9, "#2f78b8") + ev(29, 86, .95) + ev(46, 89, 1, "#d98a2c") + ev(64, 88, 1) + ev(80, 86, .95, "#2f78b8") + ev(94, 84, .9)],
    ["#f0a35a", "#fff0b0", "#c98062", "#a89a62", minare(36, 66, 38) + minare(64, 66, 38) + kubbe(50, 68, 15, "#e0a92e", "#b57e1c") + ev(22, 70, .8) + ev(78, 70, .8, "#2f78b8") + sur(8, 92, 88, 22) + kule(12, 90, 14, 34, "#c4472f") + kule(88, 90, 14, 34, "#c4472f") + kapi(50, 88, 1.15)],
    ["#e98f55", "#ffe9a0", "#b8705e", "#98a05e", bayrak(16, 84, 50) + bayrak(76, 84, 50) + kubbe(50, 50, 13, "#3fa7a0", "#2b7b78") + saray(50, 82, 58, 28) + p("M30 92L36 82H64L70 92Z", "#e9d8ae") + agac(12, 90, 1) + agac(88, 90, 1)],
    ["#d9674c", "#ffe08a", "#94506a", "#7f9560", kule(18, 80, 11, 44, "#3b6fa8") + kule(82, 80, 11, 44, "#3b6fa8") + bayrak(18, 23, 12) + bayrak(82, 23, 12) + kubbe(50, 48, 17, "#e0a92e", "#b57e1c") + saray(50, 82, 54, 26) + bayrak(30, 92, 24) + bayrak(66, 92, 24) + p("M36 92L41 82H59L64 92Z", "#e9d8ae")],
    ["#6b4aa8", "#ffd45e", "#59408c", "#5d8a58", kule(50, 78, 20, 44, "#c4472f") + kule(30, 82, 14, 38, "#c4472f") + kule(70, 82, 14, 38, "#c4472f") + sur(10, 90, 90, 20) + kule(12, 92, 13, 32, "#8c3bb0") + kule(88, 92, 13, 32, "#8c3bb0") + kapi(50, 90, 1.1) + tac(50, 23, .62)],
    ["#8c1f2c", "#ffd45e", "#6d1524", "#c08a2c", isin(50, 46, 72, "#ffc94a3d") + kule(14, 88, 10, 34, "#e0a92e") + kule(86, 88, 10, 34, "#e0a92e")
      + `<circle cx="50" cy="60" r="24" fill="#2f8fd0"/>` + p("M30 48Q36 38 46 38Q50 44 44 49Q42 57 35 55Q30 55 28 53ZM54 42Q66 40 72 53Q72 64 64 72Q58 70 59 62Q51 58 54 42ZM38 62Q48 60 48 69Q45 78 41 80Q33 74 38 62Z", "#ff4d34") + p("M56 37A24 24 0 0 1 56 83.300A30 30 0 0 0 56 37Z", "#00000030")
      + p("M20 90Q50 100 80 90L76 82Q50 90 24 82Z", "#ffcf4a") + tac(50, 33, 1.05)]];

  const kutu = document.createElement("div");
  kutu.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="dv-k"><circle cx="50" cy="50" r="46"/></clipPath>${SAHNELER.map(([gok, gunes, tepe, zemin, ic], i) =>
    `<symbol id="dv-${i}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="${i > 10 ? "#ffe08a" : i > 7 ? "#ffc94a" : i > 3 ? "#dfe6ea" : "#c98a55"}"/><g clip-path="url(#dv-k)"><rect width="100" height="100" fill="${gok}"/>
      <circle cx="${i % 2 ? 26 : 76}" cy="26" r="${i > 10 ? 0 : 8}" fill="${gunes}"/><path d="M0 66Q18 50 38 62T72 58T100 64V100H0Z" fill="${tepe}"/><path d="M0 74Q50 64 100 74V100H0Z" fill="${zemin}"/>${ic}</g></symbol>`).join("")}</defs></svg>`;
  document.body.prepend(kutu.firstChild);

  // ---------- Hesap ----------
  const no = y => devletler.filter(e => y >= e).length - 1 || 0;
  const cizim = n => `<svg class="cizim devlet" viewBox="0 0 100 100"><use href="#dv-${n}"/></svg>`;
  // Krallık %99'a kadar yazılır ama imparatorluk ancak %100'de başlar
  const aralik = n => n === devletler.length - 1 ? oran(100)
    : `${oran(devletler[n])} – ${oran(n === devletler.length - 2 ? 99 : devletler[n + 1])}`;
  const rozet = y => `<div class="devletRozet">${cizim(no(y))}<span><small>${m.devletBoyutu}</small><b>${m.devlet[no(y)]}</b><small>${aralik(no(y))}</small></span></div>`;
  const kalan = () => {
    const n = no(o.yuzde), hedef = devletler[n + 1];
    return hedef && !fetihHizi(o) ? m.elmasLazim(m.elBirlik[0]) : hedef ? m.devletKalan(m.devlet[n + 1], oran(Math.max(0.001, hedef - o.yuzde)), sureYaz((hedef - o.yuzde) / fetihHizi(o))) : m.devletSon;
  };

  // ---------- Pencere ----------
  let cizilen = "", sonNo = -1;
  // Bütün boyutlar, ana menüdeki kutudan açılan pencerede durur
  const listeCiz = n => {
    al("devletListe").innerHTML = devletler.map((_, i) => `<li class="${i === n ? "simdi" : i < n ? "gecti" : "kilitli"}"${i === n ? ' aria-current="step"' : ""}>
      ${cizim(i)}<span><b>${m.devlet[i]}</b><small>${aralik(i)}</small></span><em>${i === n ? m.simdi : i < n ? "✓" : ""}</em></li>`).join("");
  };
  function ac() {
    if (!o) return;
    listeCiz(no(o.yuzde));
    pencereAc(al("devletPencere"), true);
    al("devletListe").querySelector(".simdi").scrollIntoView({block: "center"});
  }
  al("unvan").onclick = al("devletHepsi").onclick = al("devlet").onclick = ac;
  al("devletKapat").onclick = () => al("devletPencere").close();
  function ciz() {
    const n = no(o.yuzde);
    if (sonNo >= 0 && n > sonNo && n < devletler.length - 1) bildir(m.devletOldu(m.devlet[n]));
    sonNo = n;
    if (al("unvan").dataset.n !== dil + n) {
      al("unvan").dataset.n = dil + n;
      al("unvan").innerHTML = cizim(n) + m.devlet[n];
    }
    if (al("p-devlet").offsetParent === null) return;
    if (cizilen !== dil + n) {
      cizilen = dil + n;
      al("devlet").innerHTML = `${cizim(n)}<div><p class="devletAd"><b>${m.devlet[n]}</b><small>${aralik(n)}</small></p>
        <div class="bar"><div id="devletDolu"></div></div><small id="devletKalan"></small></div>`;
      listeCiz(n);
    }
    const son = devletler[n + 1];
    al("devletDolu").style.width = (son ? (o.yuzde - devletler[n]) / (son - devletler[n]) * 100 : 100) + "%";
    al("devletKalan").textContent = kalan();
  }
  return {ciz, rozet, no, kalan, cizim, yeniHesap() { sonNo = -1; }};
})();
