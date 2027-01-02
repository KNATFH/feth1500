// Mini oyunlar: her oyuncuya 8 oyundan 3'ü gelir, her biri bir kez oynanır.
// İlki oynanınca o oyuncunun 30 dakikası başlar, dolunca yeni üçlü gelir.
// Ödülün tavanını ve kaç kez alınabileceğini sunucu denetler (firestore.rules miniAdimi).
"use strict";

const Mini = (() => {
  const p = al("mini"), alan = al("miniAlan");
  const svg = (ic, ek = "") => `<svg class="cizim" viewBox="0 0 48 48" aria-hidden="true"${ek}>${ic}</svg>`;
  const BOMBA = svg(`<circle cx="22" cy="29" r="15" fill="#20262b" stroke="#07090a" stroke-width="2"/><path d="M30 17l5-5" stroke="#8a8f94" stroke-width="6"/><path d="M36 11c2-5 6-5 8-2" fill="none" stroke="#b98d4a" stroke-width="2.500"/><circle cx="44" cy="9" r="3.500" fill="#ffb02e"/><circle cx="44" cy="9" r="1.600" fill="#fff3b0"/><path d="M13 25a10 10 0 0 1 7-6" fill="none" stroke="#7d8890" stroke-width="3" stroke-linecap="round"/>`);
  const ELMA = svg(`<path d="M24 15c-5-5-17-3-17 10 0 10 7 18 12 18 2 0 3-1 5-1s3 1 5 1c5 0 12-8 12-18 0-13-12-15-17-10Z" fill="#d8332a" stroke="#6d120d" stroke-width="2"/><path d="M24 15c0-5 1-8 4-11" fill="none" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/><path d="M27 10c3-5 9-6 13-4-2 5-8 7-13 4Z" fill="#5fb648" stroke="#2c6a24" stroke-width="1.500"/><path d="M12 24c0-4 2-6 5-7" fill="none" stroke="#ffb3a6" stroke-width="3" stroke-linecap="round"/>`);
  const SEPET = svg(`<path d="M4 8h72l-8 30q-1 4-6 4H18q-5 0-6-4Z" fill="#a8743a" stroke="#4a2d12" stroke-width="2.500"/><path d="M9 20h62M12 31h56M22 9l4 32M40 9v32M58 9l-4 32" stroke="#6b451d" stroke-width="2.500"/><rect x="1" y="3" width="78" height="9" rx="4.500" fill="#d09a55" stroke="#4a2d12" stroke-width="2.500"/>`).replace("0 0 48 48", "0 0 80 45");
  const KALE = `<svg class="sKale" viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 120V74l40-22 44 26 50-38 58 44 46-30 60 34 48-26 54 30v28Z" fill="#14362f"/><path d="M150 120V58h8v-8h8v8h10v-8h8v8h10V34l14-14 14 14v24h10v-8h8v8h10v-8h8v8h8v62Z" fill="#0d2520"/><path d="M208 20V6l14 5-14 5" fill="#c4372b"/><path d="M201 120V94q9-13 18 0v26Z" fill="#f2c45c66"/></svg>`;
  const RESIM = {
    zaman: svg(`<rect x="3" y="18" width="42" height="13" rx="4" fill="#0c1715" stroke="#c9a45c" stroke-width="2"/><rect x="24" y="20" width="11" height="9" fill="#f2c45c"/><path d="M29 10v28" stroke="#fff4e2" stroke-width="3.500" stroke-linecap="round"/>`),
    sepet: svg(`<path d="M6 28h36l-4 14q-1 3-4 3H14q-3 0-4-3Z" fill="#a8743a" stroke="#4a2d12" stroke-width="2"/><rect x="3" y="24" width="42" height="7" rx="3.500" fill="#d09a55" stroke="#4a2d12" stroke-width="2"/><path d="M24 3l6 6-6 10-6-10Z" fill="#7dd3fc" stroke="#1d5570" stroke-width="2"/><path d="M8 8v8M40 8v8" stroke="#f2c45c" stroke-width="2.500" stroke-linecap="round"/>`),
    elma: ELMA,
    halka: svg(`<circle cx="24" cy="24" r="21" fill="#3f83c9"/><circle cx="24" cy="24" r="14" fill="#f2c45c"/><circle cx="24" cy="24" r="7" fill="#c4372b"/><circle cx="24" cy="24" r="11" fill="none" stroke="#fff" stroke-width="2.500"/>`),
    hafiza: svg([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${4 + i % 3 * 14}" y="${4 + Math.floor(i / 3) * 14}" width="12" height="12" rx="2.500" fill="${[1, 3, 8].includes(i) ? "#f2c45c" : "#2f5a4d"}"/>`).join("")),
    renk: svg(`<rect x="3" y="6" width="42" height="16" rx="4" fill="#d93a2b"/><rect x="3" y="26" width="42" height="16" rx="4" fill="#2f6fe0"/><path d="M12 14h24" stroke="#8fb8ff" stroke-width="5" stroke-linecap="round"/><path d="M12 34h24" stroke="#ffaea4" stroke-width="5" stroke-linecap="round"/>`),
    hesap: svg(`<rect x="7" y="3" width="34" height="42" rx="5" fill="#2b4f73" stroke="#0d2135" stroke-width="2"/><rect x="12" y="8" width="24" height="9" rx="2" fill="#bfe6cf"/><path d="M16 23v8M12 27h8M28 27h8M13 35l6 6M19 35l-6 6M28 36h8M28 40h8" stroke="#ffe08a" stroke-width="2.600" stroke-linecap="round"/>`),
    bardak: svg(`<path d="M8 38 13 12q1-3 4-3h14q3 0 4 3l5 26Z" fill="#c4372b" stroke="#4a120d" stroke-width="2"/><path d="M10.500 27h27M12.300 17h23.400" stroke="#f2c45c" stroke-width="3"/><rect x="5" y="36" width="38" height="6" rx="3" fill="#e0574a" stroke="#4a120d" stroke-width="2"/><circle cx="39" cy="38" r="7" fill="#f6b92c" stroke="#7a4a08" stroke-width="2"/>`)
  };
  const BARDAK = `<svg class="cizim" viewBox="0 0 80 92" aria-hidden="true"><defs><linearGradient id="bKizil"><stop offset="0" stop-color="#8d2219"/><stop offset=".35" stop-color="#e2594a"/><stop offset="1" stop-color="#7a1b13"/></linearGradient></defs><path d="M10 82 20 12q1-6 7-6h26q6 0 7 6l10 70Z" fill="url(#bKizil)" stroke="#3c0e09" stroke-width="2.500"/><path d="M14.300 52h51.400M17.300 31h45.400" stroke="#f2c45c" stroke-width="5"/><rect x="5" y="78" width="70" height="11" rx="5.500" fill="url(#bKizil)" stroke="#3c0e09" stroke-width="2.500"/></svg>`;
  const rasgele = (a, b) => a + Math.random() * (b - a);
  const karistir = l => {
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  };
  const sinir = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const hud = (sol, sag, kalan) => {
    al("miniSol").textContent = sol;
    al("miniSag").textContent = sag;
    if (kalan !== undefined) al("miniKalan").style.width = sinir(kalan) * 100 + "%";
  };
  const isabetSesi = () => bip(880, 0.12, 0.08), hataSesi = () => bip(150, 0.25, 0.1);
  const zipla = (e, n = 1.25) => e.animate([{transform: `scale(${n})`}, {transform: "none"}], {duration: 180});
  const yildiz = n => `<div class="yildizlar" aria-hidden="true">${[0.01, 0.5, 0.9].map((s, i) => `<i class="${n >= s ? "var" : ""}" style="--i:${i}">★</i>`).join("")}</div>`;
  const parlat = (e, iyi) => e.animate([{boxShadow: `0 0 0 4px ${iyi ? "#7ed996" : "#e5533f"}`}, {boxShadow: "0 0 0 4px #0000"}], {duration: 320});

  // ---------- Oyunlar ----------
  // Her oyun şunları verir: kare(ms) her karede çağrılır ve bitince false döner,
  // bas(e) ekrana ya da boşluk tuşuna basılınca, oran() 0 ile 1 arası başarı, ozet() sonuç yazısı.
  const OYUN = {
    zaman() {
      const TOPLAM = 30000, EN_AZ = 14; // erken kapatan, tek isabetle tam ödül alamaz
      alan.innerHTML = `<div class="zAlan"><div class="zSeri"></div><div class="zBar"><i class="zBolge"></i><i class="zIsaret"></i></div><div class="zBas">${m.miniVur}</div></div>`;
      const [bolge, isaret] = alan.querySelectorAll("i"), bar = alan.querySelector(".zBar"), dugme = alan.querySelector(".zBas"), seriYazi = alan.querySelector(".zSeri");
      let gecen = 0, yer = 0, x = 0.5, en = 0.2, ters = true, mola = 0, tur = 0, isabet = 0, seri = 0;
      const koy = n => (ters ? 1 - n : n) * 100 + "%";
      const sure = () => 1800 - 1100 * Math.min(1, gecen / TOPLAM); // baştan sona 2,5 kat hızlanır
      function yeni() {
        yer = 0;
        ters = !ters;
        en = 0.22 - 0.07 * gecen / TOPLAM;
        x = rasgele(0.32, 0.97 - en / 2);
        bolge.style.width = en * 100 + "%";
        bolge.style.left = koy(x);
      }
      function turBitti(iyi) {
        tur++;
        if (iyi) { isabet++; seri++; bip(740 + Math.min(seri, 10) * 45, 0.12, 0.08); } else { seri = 0; hataSesi(); }
        seriYazi.textContent = seri > 1 ? `🔥 ${seri}x` : "";
        if (seri > 1) zipla(seriYazi);
        parlat(bar, iyi);
        mola = 240;
      }
      yeni();
      return {
        kare(ms) {
          gecen += ms;
          if (mola > 0) { if ((mola -= ms) <= 0) yeni(); }
          else if ((yer += ms / sure()) >= 1) turBitti(false);
          isaret.style.left = koy(Math.min(1, yer));
          hud(m.miniIsabet(isabet, tur), m.saniye(Math.max(0, Math.ceil((TOPLAM - gecen) / 1000))), 1 - gecen / TOPLAM);
          return gecen < TOPLAM;
        },
        // Pay: dokunuşun ekrana ulaşması kısa bir an sürer
        bas() { if (mola <= 0) { zipla(dugme, 0.93); turBitti(Math.abs(yer - x) <= en / 2 + 14 / sure()); } },
        oran: () => isabet / Math.max(tur, EN_AZ),
        ozet: () => m.miniIsabet(isabet, tur)
      };
    },

    sepet() {
      const TOPLAM = 30000, ESYA = 36, BOMBA_SAYI = 12, TAM = 28;
      const sira = karistir(Array.from({length: ESYA + BOMBA_SAYI}, (_, i) => i < ESYA));
      const ara = (TOPLAM - 2300) / (sira.length - 1);
      alan.innerHTML = `<div class="sAlan">${KALE}<div class="sSepet">${SEPET}</div></div>`;
      const kutu = alan.firstChild, sepet = kutu.lastChild;
      let gecen = 0, sirada = 0, sonX = 0.5, x = 0.5, yon = 0, puan = 0, dusen = [];
      function arti(yer, n) {
        const e = document.createElement("b");
        e.className = "sArti" + (n < 0 ? " kotu" : "");
        e.textContent = n > 0 ? "+" + n : "−" + -n;
        e.style.left = yer * 100 + "%";
        kutu.appendChild(e);
        setTimeout(() => e.remove(), 600);
      }
      return {
        kare(ms) {
          gecen += ms;
          x = sinir(x + yon * ms * 0.0011, 0.1, 0.9);
          sepet.style.left = x * 100 + "%";
          while (sirada < sira.length && gecen >= 300 + sirada * ara) {
            // Art arda düşenler yetişilemeyecek kadar uzak olmaz
            sonX = sinir(sonX + rasgele(-0.5, 0.5), 0.08, 0.92);
            const e = document.createElement("div"), iyi = sira[sirada++], [i, t] = gorselZar();
            e.className = "sDusen";
            e.innerHTML = iyi ? Cizim.kucuk(i, t) : BOMBA;
            e.style.left = sonX * 100 + "%";
            kutu.appendChild(e);
            dusen.push({e, iyi, x: sonX, y: 0, sure: 2000 - 500 * gecen / TOPLAM});
          }
          const boy = kutu.clientHeight, en = sepet.offsetHeight || 40;
          // Sepetin ağzı ekran boyuna göre değişir: eşya tam ağızdan geçerken yakalanır
          const agiz = sinir((boy - 4 - en + 22) / (boy + 50), 0.6, 0.95);
          dusen = dusen.filter(d => {
            const once = d.y;
            d.y += ms / d.sure;
            d.e.style.transform = `translate(-50%,${(d.y * (boy + 50) - 50).toFixed(1)}px)`;
            if (once < agiz && d.y >= agiz && Math.abs(d.x - x) < (d.iyi ? 0.14 : 0.105)) {
              if (d.iyi) { puan++; bip(700 + puan * 12, 0.07, 0.05); arti(d.x, 1); }
              else { arti(d.x, -2); puan = Math.max(0, puan - 2); hataSesi(); parlat(kutu, false); }
              zipla(sepet.firstChild, 1.12);
              d.e.remove();
              return false;
            }
            if (d.y < 1) return true;
            d.e.remove();
            return false;
          });
          hud(m.miniPuan(puan), m.saniye(Math.max(0, Math.ceil((TOPLAM - gecen) / 1000))), 1 - gecen / TOPLAM);
          return gecen < TOPLAM;
        },
        tasi(e) {
          const k = kutu.getBoundingClientRect();
          yon = 0;
          x = sinir((e.clientX - k.left) / k.width, 0.1, 0.9);
        },
        tus(e, basili) {
          const y = e.key === "ArrowLeft" || e.key === "a" ? -1 : e.key === "ArrowRight" || e.key === "d" ? 1 : 0;
          if (!y) return;
          e.preventDefault();
          if (basili) yon = y; else if (yon === y) yon = 0;
        },
        oran: () => puan / TAM,
        ozet: () => m.miniPuan(puan)
      };
    },

    elma() {
      const ELMA_SAYI = 10, BOMBA_SAYI = 5, ACIK = 700, PAY = 130; // PAY: dokunuşun ekrana ulaşma payı
      const sira = karistir(Array.from({length: ELMA_SAYI + BOMBA_SAYI}, (_, i) => i < ELMA_SAYI));
      alan.innerHTML = `<div class="eAlan">${"<div><span></span></div>".repeat(16)}</div>`;
      const kareler = [...alan.firstChild.children];
      let n = 0, yer = -1, t = -rasgele(500, 1400), alindi = false, toplanan = 0, ceza = 0;
      return {
        kare(ms) {
          const once = t;
          t += ms;
          if (once < 0 && t >= 0) {
            t = 0;
            alindi = false;
            yer = (yer + 1 + Math.floor(Math.random() * 15)) % 16; // aynı kareye üst üste gelmez
            kareler[yer].firstChild.innerHTML = sira[n] ? ELMA : BOMBA;
            kareler[yer].classList.add("dolu");
          } else if (t >= 0) {
            if (t >= ACIK) kareler[yer].classList.remove("dolu");
            if (t >= ACIK + PAY) { n++; t = -rasgele(350, 1500); }
          }
          hud(`🍎 ${toplanan}/${ELMA_SAYI}`, m.miniPuan(Math.max(0, toplanan - ceza)), 1 - n / sira.length);
          return n < sira.length;
        },
        bas(e) {
          if (t < 0 || alindi || !e.target.closest || e.target.closest(".eAlan>div") !== kareler[yer]) return;
          alindi = true;
          kareler[yer].classList.remove("dolu");
          parlat(kareler[yer], sira[n]);
          if (sira[n]) { toplanan++; isabetSesi(); } else { ceza++; hataSesi(); }
        },
        oran: () => (toplanan - ceza) / ELMA_SAYI,
        ozet: () => `🍎 ${toplanan}/${ELMA_SAYI} · 💣 ${ceza}`
      };
    },

    halka() {
      const HEDEF = 20, KOTU = 0.2, IYI = 0.37, ORTA = 0.58;
      alan.innerHTML = `<svg class="hAlan" viewBox="-102 -102 204 204"><defs><radialGradient id="hDis"><stop offset=".55" stop-color="#17302a"/><stop offset="1" stop-color="#08110f"/></radialGradient><radialGradient id="hMavi"><stop offset=".6" stop-color="#2f6fb4"/><stop offset="1" stop-color="#5aa4ea"/></radialGradient><radialGradient id="hAltin"><stop offset=".5" stop-color="#d99a28"/><stop offset="1" stop-color="#ffe08a"/></radialGradient><radialGradient id="hKizil"><stop offset="0" stop-color="#ef6a52"/><stop offset="1" stop-color="#a82a20"/></radialGradient></defs><circle r="100" fill="url(#hDis)" stroke="#c9a45c" stroke-width="1.500"/><circle r="${ORTA * 100}" fill="url(#hMavi)"/><circle r="${IYI * 100}" fill="url(#hAltin)" stroke="#fff3b0" stroke-width="1"/><circle r="${KOTU * 100}" fill="url(#hKizil)"/><circle class="hHalka" fill="none" stroke="#fff" stroke-width="4"/></svg><div class="hPuan"></div>`;
      const halka = alan.querySelector(".hHalka"), yazi = alan.querySelector(".hPuan");
      let r = 1, sure = 1700, buSure = sure, mola = 0, puan = 0, can = 2;
      function vur(n) {
        puan = Math.min(HEDEF, puan + n);
        if (n) bip(n > 1 ? 1047 : 740, 0.14, 0.08); else { can--; hataSesi(); }
        halka.setAttribute("stroke", n > 1 ? "#fff3b0" : n ? "#bfe0ff" : "#ff6a55");
        yazi.textContent = "+" + n;
        yazi.style.color = n > 1 ? "#ffd95e" : n ? "#9fd0ff" : "#ff8a78";
        yazi.animate([{opacity: 1, transform: "translate(-50%,-50%) scale(.7)"}, {opacity: 1, transform: "translate(-50%,-50%) scale(1.2)", offset: 0.4}, {opacity: 0, transform: "translate(-50%,-90%) scale(1)"}], {duration: 520, fill: "both"});
        mola = 480;
      }
      return {
        kare(ms) {
          if (mola > 0) {
            if ((mola -= ms) <= 0) {
              if (!can || puan >= HEDEF) return false;
              r = 1;
              sure = Math.max(800, sure * 0.945);
              buSure = sure * rasgele(0.85, 1.15);
              halka.setAttribute("stroke", "#fff");
            }
          } else if ((r -= ms / buSure) <= 0) { r = 0; vur(0); }
          halka.setAttribute("r", Math.max(0, r * 100).toFixed(2));
          hud("❤️".repeat(can) + "🖤".repeat(2 - can), `${puan}/${HEDEF}`, puan / HEDEF);
          return true;
        },
        bas() { if (mola <= 0) vur(r > ORTA || r < KOTU ? 0 : r <= IYI ? 2 : 1); },
        oran: () => puan / HEDEF,
        ozet: () => m.miniPuan(puan)
      };
    },

    hafiza() {
      const TUR = 8, YANIK = 450, SONUK = 170, DUSUN = 6000;
      alan.innerHTML = `<div class="fDis"><div class="fAlan">${[8, 45, 190, 130, 280, 215, 325, 88, 25].map(h => `<button type="button" style="--h:${h}"></button>`).join("")}</div><p class="fYazi"></p></div>`;
      const dis = alan.firstChild, kareler = [...dis.firstChild.children], yazi = dis.lastChild;
      const NOTA = [392, 440, 494, 523, 587, 659, 698, 784, 880];
      const dizi = [], ekle = () => { let k; do k = Math.floor(Math.random() * 9); while (k === dizi[dizi.length - 1]); dizi.push(k); };
      let tamam = 0, izle = true, t = -700, adim = -1, basilan = 0, bitis = 0;
      const yak = k => kareler.forEach((e, i) => e.classList.toggle("fYanik", i === k));
      const yaz = (s, tur = "") => { if (yazi.textContent !== s) yazi.textContent = s; yazi.className = "fYazi " + tur; };
      function izlet() { izle = true; adim = -1; dis.classList.add("izle"); }
      ekle();
      izlet();
      return {
        kare(ms) {
          if (bitis) return (bitis -= ms) > 0;
          t += ms;
          if (izle) {
            const k = Math.floor(t / (YANIK + SONUK)), yanik = t >= 0 && t % (YANIK + SONUK) < YANIK;
            if (t >= 0 && k > adim && k < dizi.length) { adim = k; bip(NOTA[dizi[k]], 0.35, 0.07); }
            yak(yanik && k < dizi.length ? dizi[k] : -1);
            // Son kare söner sönmez sıra oyuncuda: hemen yapılan basış da sayılır
            if (t >= dizi.length * (YANIK + SONUK) - SONUK) { izle = false; t = 0; basilan = 0; yak(-1); dis.classList.remove("izle"); }
          } else if (t >= DUSUN) {
            yak(dizi[basilan]);
            yaz(m.miniKacti, "kotu");
            hataSesi();
            bitis = 1000;
            return true;
          }
          if (!izle || t >= -350 || !tamam) yaz(izle ? m.miniIzle : m.miniSira, izle ? "" : "iyi");
          hud(m.miniTur(tamam + 1, TUR), izle ? "👀" : `${basilan}/${dizi.length}`, izle ? 1 : 1 - t / DUSUN);
          return true;
        },
        bas(e) {
          const i = izle || bitis || !e.target.closest ? -1 : kareler.indexOf(e.target.closest("button"));
          if (i < 0) return;
          t = 0;
          if (i !== dizi[basilan]) {
            parlat(kareler[i], false);
            yak(dizi[basilan]); // doğrusu buydu
            yaz(m.miniYanlis, "kotu");
            hataSesi();
            bitis = 1000;
            return;
          }
          kareler[i].animate([{backgroundColor: `hsl(${kareler[i].style.getPropertyValue("--h")} 95% 66%)`, transform: "scale(.94)"}, {backgroundColor: `hsl(${kareler[i].style.getPropertyValue("--h")} 32% 26%)`, transform: "none"}], {duration: 280});
          bip(NOTA[i], 0.25, 0.07);
          if (++basilan < dizi.length) return;
          tamam++;
          yaz(m.miniDogru, "iyi");
          hud(m.miniTur(tamam, TUR), "✓", 1);
          if (tamam >= TUR) { bitis = 700; return; }
          ekle();
          izlet();
          t = -900;
        },
        oran: () => tamam / TUR,
        ozet: () => m.miniTur(tamam, TUR)
      };
    },

    renk() {
      const RENK = ["#d93a2b", "#2f6fe0", "#2b9a4a", "#e3ae12", "#8e44c9"];
      const SURE = [3000, 3000, 3000, 2000, 1000], DAKIKA = [1, 1, 2, 3, 4], TOPLAM = 11;
      alan.innerHTML = `<div class="rAlan"><ol>${"<li></li>".repeat(5)}</ol><strong></strong><div></div></div>`;
      const [noktalar, soru, kutu] = alan.firstChild.children;
      let n = -1, t = 0, mola = 1, hedef = 0, kazanc = 0, dogru = 0;
      function sor() {
        n++;
        t = 0;
        const yazilar = karistir([0, 1, 2, 3, 4]).slice(0, n < 2 ? 2 : 3);
        const renkler = karistir([...yazilar]); // butonun rengi yazısına uyabilir de uymayabilir de
        hedef = yazilar[Math.floor(Math.random() * yazilar.length)];
        soru.textContent = m.renkBas(hedef);
        soru.className = "";
        noktalar.children[n].className = "simdi";
        kutu.innerHTML = yazilar.map((y, i) => `<button type="button" data-renk="${y}" style="background-color:${RENK[renkler[i]]}">${m.renkler[y]}</button>`).join("");
      }
      function yanit(iyi, yazi) {
        mola = 750;
        if (iyi) { kazanc += DAKIKA[n]; dogru++; isabetSesi(); } else hataSesi();
        soru.textContent = yazi;
        soru.className = noktalar.children[n].className = iyi ? "iyi" : "kotu";
        kutu.querySelectorAll("button").forEach(b => b.classList.toggle("dogru", Number(b.dataset.renk) === hedef));
      }
      const sec = b => {
        if (!b || mola > 0) return;
        const iyi = Number(b.dataset.renk) === hedef;
        yanit(iyi, iyi ? m.miniDogru : m.miniYanlis);
      };
      return {
        kare(ms) {
          if (mola > 0) {
            if ((mola -= ms) <= 0) { if (n >= 4) return false; mola = 0; sor(); }
          } else if ((t += ms) >= SURE[n]) { t = SURE[n]; yanit(false, m.miniKacti); }
          hud(m.miniSoru(Math.max(1, n + 1), 5), "✓ " + dogru, 1 - t / SURE[Math.max(0, n)]);
          return true;
        },
        bas(e) { if (e.target.closest) sec(e.target.closest("[data-renk]")); },
        tus(e, basili) { if (basili && !e.repeat && e.key >= "1" && e.key <= "3") sec(kutu.children[e.key - 1]); },
        oran: () => kazanc / TOPLAM,
        ozet: () => `✓ ${dogru}/5`
      };
    },

    // 5 işlem; her biri öncekinden zor, doğrusu da öncekinden değerli
    hesap() {
      const SURE = [6000, 8000, 8000, 11000, 13000], DAKIKA = [0.5, 1, 1, 1.5, 2], TOPLAM = 6;
      const tam = (a, b) => Math.floor(rasgele(a, b + 1));
      const SORU = [
        () => { const a = tam(3, 9), b = tam(3, 9); return [`${a} + ${b}`, a + b]; },
        () => { const a = tam(31, 89), b = tam(12, 29); return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${a} − ${b}`, a - b]; },
        () => { const a = tam(4, 9), b = tam(4, 9); return [`${a} × ${b}`, a * b]; },
        () => { const a = tam(5, 9), b = tam(4, 9), c = tam(12, 39); return [`${a} × ${b} + ${c}`, a * b + c]; },
        () => { const a = tam(13, 19), b = tam(4, 9), c = tam(11, 39); return [`${a} × ${b} − ${c}`, a * b - c]; }];
      alan.innerHTML = `<div class="rAlan hesapAlan"><ol>${"<li></li>".repeat(5)}</ol><strong></strong><div></div></div>`;
      const [noktalar, soru, kutu] = alan.firstChild.children;
      let n = -1, t = 0, mola = 1, cevap = 0, kazanc = 0, dogru = 0;
      function sor() {
        n++;
        t = 0;
        const [yazi, c] = SORU[n]();
        cevap = c;
        // Yanlışlar doğruya yakındır; 10 fark olanı son basamağa bakıp bulmayı engeller
        const yanlis = karistir([c + 1, c - 1, c + 2, c - 2, c + 3]).filter(x => x > 0).slice(0, 2);
        const secenek = karistir([c, c > 12 && Math.random() < 0.5 ? c - 10 : c + 10, ...yanlis]);
        soru.textContent = yazi + " = ?";
        soru.className = "";
        noktalar.children[n].className = "simdi";
        kutu.innerHTML = secenek.map(s => `<button type="button" data-cevap="${s}">${s}</button>`).join("");
      }
      function yanit(iyi, yazi) {
        mola = iyi ? 650 : 1100;
        if (iyi) { kazanc += DAKIKA[n]; dogru++; isabetSesi(); } else hataSesi();
        soru.textContent = yazi;
        soru.className = noktalar.children[n].className = iyi ? "iyi" : "kotu";
        kutu.querySelectorAll("button").forEach(b => b.classList.toggle("dogru", Number(b.dataset.cevap) === cevap));
      }
      const sec = b => {
        if (!b || mola > 0) return;
        const iyi = Number(b.dataset.cevap) === cevap;
        yanit(iyi, iyi ? m.miniDogru : m.miniYanlis);
      };
      return {
        kare(ms) {
          if (mola > 0) {
            if ((mola -= ms) <= 0) { if (n >= 4) return false; mola = 0; sor(); }
          } else if ((t += ms) >= SURE[n]) { t = SURE[n]; yanit(false, m.miniKacti); }
          hud(m.miniSoru(Math.max(1, n + 1), 5), "✓ " + dogru, 1 - t / SURE[Math.max(0, n)]);
          return true;
        },
        bas(e) { if (e.target.closest) sec(e.target.closest("[data-cevap]")); },
        tus(e, basili) { if (basili && !e.repeat && e.key >= "1" && e.key <= "4") sec(kutu.children[e.key - 1]); },
        oran: () => kazanc / TOPLAM,
        ozet: () => `✓ ${dogru}/5`
      };
    },

    // Bul karayı al parayı: 3 el, her elde bir bardak fazla ve daha hızlı karışır
    bardak() {
      const SAYI = [2, 3, 4], KARMA = [6, 7, 9], HIZ = [430, 360, 300], DAKIKA = [1, 2, 3], TOPLAM = 6, DUSUN = 8000;
      alan.innerHTML = `<div class="bAlan"><p></p><div></div></div>`;
      const yazi = alan.firstChild.firstChild, masa = alan.firstChild.lastChild;
      // yer[b]: b bardağının masadaki sırası; para hep "dogru" bardağının altındadır
      let el = -1, faz = "", t = 0, yer = [], dogru = 0, kalan = 0, degisen = null, kazanc = 0, bilinen = 0, bitti = false;
      const bardaklar = () => [...masa.children];
      const gec = (f, y, tur = "") => { faz = f; t = 0; if (y !== undefined) { yazi.textContent = y; yazi.className = tur; } };
      function yeniEl() {
        el++;
        yer = Array.from({length: SAYI[el]}, (_, i) => i);
        dogru = Math.floor(Math.random() * SAYI[el]);
        kalan = KARMA[el];
        masa.style.setProperty("--n", SAYI[el]);
        masa.innerHTML = yer.map(i => `<button type="button" aria-label="${i + 1}"><i>${i === dogru ? RESIM_PARA : ""}</i>${BARDAK}</button>`).join("");
        yerlestir();
        bardaklar()[dogru].classList.add("kalkik");
        gec("goster", m.bardakBak);
      }
      const RESIM_PARA = '<svg class="ik"><use href="#ik-altin"/></svg>';
      function yerlestir(a, b, oran_) {
        const gen = 100 / SAYI[el];
        bardaklar().forEach((e, i) => {
          let x = yer[i] * gen, y = 0, z = 1;
          if (i === a || i === b) { // ikisi önden ve arkadan geçerek yer değiştirir
            const k = oran_ < 0.5 ? 2 * oran_ * oran_ : 1 - Math.pow(2 - 2 * oran_, 2) / 2, on = i === a ? 1 : -1;
            x += (yer[i === a ? b : a] - yer[i]) * gen * k;
            y = on * Math.sin(Math.PI * k) * 20;
            z = on > 0 ? 3 : 0;
          }
          e.style.transform = `translate(${(x / gen * 100).toFixed(2)}%,${y.toFixed(1)}%)`;
          e.style.zIndex = z;
        });
      }
      function karistirBas() {
        // Son elde ikide biri, paranın olduğu bardağı oynatır; aynı ikili üst üste değişmez
        const n = SAYI[el], once = degisen && degisen.slice().sort().join();
        let a, b, d = 0;
        do {
          a = Math.random() < 0.55 ? dogru : Math.floor(Math.random() * n);
          do b = Math.floor(Math.random() * n); while (b === a);
        } while (n > 2 && [a, b].sort().join() === once && d++ < 9);
        degisen = Math.random() < 0.5 ? [a, b] : [b, a];
      }
      function sec(i) {
        if (faz !== "sec" || i < 0) return;
        const iyi = i === dogru;
        if (iyi) { kazanc += DAKIKA[el]; bilinen++; isabetSesi(); } else hataSesi();
        bardaklar().forEach((e, j) => { e.classList.toggle("kalkik", j === i || j === dogru); e.classList.toggle("dogru", j === dogru); });
        gec("ac", iyi ? m.bardakBuldun : m.bardakBos, iyi ? "iyi" : "kotu");
      }
      yeniEl();
      return {
        kare(ms) {
          t += ms;
          if (faz === "goster" && t > 1300) { bardaklar()[dogru].classList.remove("kalkik"); gec("indir"); }
          else if (faz === "indir" && t > 380) { masa.classList.add("gizli"); karistirBas(); gec("karis", m.bardakIzle); }
          else if (faz === "karis") {
            const hiz = HIZ[el] * (0.8 + 0.4 * kalan / KARMA[el]), [a, b] = degisen;
            if (t >= hiz) {
              [yer[a], yer[b]] = [yer[b], yer[a]];
              bip(300 + kalan * 18, 0.05, 0.04);
              yerlestir();
              if (--kalan) { karistirBas(); t = 0; }
              else gec("sec", m.bardakSec, "iyi");
            } else yerlestir(a, b, t / hiz);
          }
          else if (faz === "sec" && t > DUSUN) { bardaklar()[dogru].classList.add("kalkik", "dogru"); hataSesi(); gec("ac", m.miniKacti, "kotu"); }
          if (faz !== "karis" && faz !== "indir") masa.classList.toggle("gizli", faz === "sec");
          if (faz === "ac" && t > 1500) { if (el >= 2) return false; yeniEl(); }
          hud(m.miniTur(el + 1, 3), "✓ " + bilinen, faz === "sec" ? 1 - t / DUSUN : 1);
          return true;
        },
        bas(e) { if (e.target.closest) sec(bardaklar().indexOf(e.target.closest(".bAlan button"))); },
        tus(e, basili) { if (basili && !e.repeat && e.key >= "1" && e.key <= "4") sec(yer.indexOf(e.key - 1)); },
        oran: () => kazanc / TOPLAM,
        ozet: () => `✓ ${bilinen}/3`
      };
    }
  };

  // ---------- Pencere ----------
  // hal: "tanit" (anlatım), "say" (3-2-1), "oyna", "bitti"
  let su = null, oyun = null, hal = "", kare = 0, saat = 0, kaydediyor = false, sonuc = null;
  const dk = sn => (sn / 60).toLocaleString(m.yerel, {maximumFractionDigits: 1});

  function halYaz(h) {
    hal = h;
    p.classList.toggle("oynuyor", h === "say" || h === "oyna");
  }
  const ayni = (a, b) => a && b && a.bas === b.bas && a.liste.join() === b.liste.join();
  function ac(g) {
    if (duruyor || !o || kaydediyor || p.open || !Kayit.hazir()) return;
    const d = Bulut.mini();
    if (!d || !d.liste.includes(g) || d.oynanan.includes(g)) return;
    const [ad, en, cok] = MINI[g];
    su = {d, g, ad};
    halYaz("tanit");
    sonuc = null;
    al("miniAd").textContent = m.miniAd[ad];
    al("miniHud").hidden = true;
    alan.className = "";
    alan.innerHTML = `<div class="miniTanit k-${ad}">${RESIM[ad]}<p>${m.miniAnlat[ad]}</p><b><svg class="ik"><use href="#ik-altin"/></svg> ${m.miniPay(en / 60, cok / 60)}</b></div>`;
    al("miniYazi").textContent = m.miniNot;
    al("miniDugme").hidden = false;
    al("miniDugme").textContent = m.miniBasla;
    pencereAc(p);
    al("miniDugme").focus();
  }
  function basla() {
    if (duruyor || !Kayit.hazir()) return;
    if (!ayni(Bulut.mini(), su.d)) { p.close(); return bildir(m.miniDegisti); }
    halYaz("say");
    alan.focus({preventScroll: true}); // yoksa boşluk ve ok tuşları pencereye ulaşmaz
    al("miniDugme").hidden = true;
    hud("", "", 1);
    al("miniHud").hidden = false;
    al("miniYazi").textContent = "";
    alan.className = "oyunda";
    let n = 3;
    const say = () => {
      if (hal !== "say") return;
      if (!n) return oyna();
      alan.innerHTML = `<div class="miniSay">${n--}</div>`;
      bip(520, 0.12, 0.07);
      saat = setTimeout(say, 650);
    };
    say();
  }
  function oyna() {
    halYaz("oyna");
    alan.className = "oyunda o-" + su.ad;
    oyun = OYUN[su.ad]();
    let once = 0;
    // Sekme arkadayken kare gelmez, oyun kendiliğinden durur
    const dongu = simdi => {
      if (hal !== "oyna") return;
      const ms = once && !al("uyari").open ? Math.min(100, simdi - once) : 0;
      once = simdi;
      if (oyun.kare(ms) === false) return bitir();
      kare = requestAnimationFrame(dongu);
    };
    kare = requestAnimationFrame(dongu);
  }
  async function bitir() {
    if (hal !== "oyna") return;
    halYaz("bitti");
    cancelAnimationFrame(kare);
    if (atildi || duruyor) return;
    const {d, g, ad} = su, [, en, cok] = MINI[g], oran = sinir(oyun.oran()), sn = Math.round(en + (cok - en) * oran);
    kaydediyor = true;
    al("miniHud").hidden = true;
    alan.className = "";
    alan.innerHTML = `<div class="miniTanit">${RESIM[ad]}${yildiz(oran)}<p>${oyun.ozet()}</p><strong>${sn ? m.miniDk(dk(sn)) : m.miniSifir}</strong></div>`;
    al("miniYazi").textContent = m.miniKayit;
    al("miniDugme").hidden = false;
    al("miniDugme").textContent = m.miniTamam;
    al("miniDugme").disabled = true; // son anda basılan parmak sonucu kapatmasın
    setTimeout(() => { al("miniDugme").disabled = false; }, 700);
    try {
      const k = await Bulut.miniAl(d, g, sn);
      sonuc = {ad, sn, k};
      al("miniYazi").textContent = sn ? kazancYaz(k) : "";
      guncelle();
      if (!p.open) goster();
    } catch (e) {
      if (!atildi) { al("miniYazi").textContent = m.kayitHata; bildir(m.kayitHata); }
    }
    kaydediyor = false;
    if (o) ciz();
  }
  // Pencere kapanınca altınlar para kutusuna uçar
  function goster() {
    const s = sonuc;
    sonuc = null;
    if (!s || atildi) return;
    if (!s.sn) return bildir(m.miniSifir);
    kutla({baslik: m.miniAd[s.ad] + " · " + m.miniDk(dk(s.sn)), alt: kazancYaz(s.k), resimler: [RESIM[s.ad], RESIM[s.ad], RESIM[s.ad]]});
  }
  p.addEventListener("close", () => {
    clearTimeout(saat);
    if (hal === "oyna") bitir(); // yarıda kapattı: o ana kadarki puanın ödülü yazılır
    else if (hal === "say") halYaz("");
    goster();
  });
  al("miniKapat").onclick = () => p.close();
  al("miniDugme").onclick = () => hal === "tanit" ? basla() : p.close();

  alan.addEventListener("pointerdown", e => {
    if (hal !== "oyna" || e.button) return;
    e.preventDefault();
    if (oyun.tasi) { try { alan.setPointerCapture(e.pointerId); } catch (h) {} oyun.tasi(e); }
    if (oyun.bas) oyun.bas(e);
  });
  // Parmak ya da fare oyun alanından taşsa da sepet onu izler
  addEventListener("pointermove", e => { if (hal === "oyna" && oyun.tasi) oyun.tasi(e); });
  alan.addEventListener("contextmenu", e => { if (hal === "oyna") e.preventDefault(); });
  const tus = basili => e => {
    if (hal !== "oyna") return;
    if (oyun.tus) oyun.tus(e, basili);
    if (e.key !== " " && e.key !== "Enter" || e.target === al("miniKapat")) return;
    e.preventDefault();
    if (basili && !e.repeat && oyun.bas) oyun.bas(e);
  };
  p.addEventListener("keydown", tus(true));
  p.addEventListener("keyup", tus(false));

  // ---------- Ana menüdeki bölme ----------
  let cizilen = [];
  al("miniler").onclick = e => {
    const d = e.target.closest("button");
    if (d) ac(Number(d.dataset.mini));
  };
  function ciz() {
    if (!window.Bulut || !Bulut.kisi() || !Kayit.hazir()) return;
    const d = Bulut.mini();
    if (!d) return;
    const {liste, oynanan} = d;
    yaziKoy(al("miniSayi"), `${oynanan.length}/3`);
    const kalan = sureYaz(Math.max(1, (d.bitis - Kayit.simdi()) / 1000 - 1));
    yaziKoy(al("miniSure"), !d.bas ? dar.matches ? "✨ " + m.miniHazirKisa : m.miniHazir : dar.matches ? "⏳ " + kalan : m.miniYeni(kalan));
    al("p-mini").classList.toggle("hazir", oynanan.length < 3);
    [...liste].sort((a, b) => a - b).forEach((g, i) => {
      const [ad, en, cok] = MINI[g], oynandi = oynanan.includes(g), bekliyor = kaydediyor && su.g === g;
      const anahtar = [dil, g, oynandi, bekliyor].join();
      if (cizilen[i] === anahtar) return;
      cizilen[i] = anahtar;
      const li = al("miniler").children[i];
      li.className = "k-" + ad + (oynandi ? " oynandi" : "");
      li.innerHTML = `<span class="madalya">${RESIM[ad]}</span><b>${m.miniAd[ad]}</b><small>${m.miniPay(en / 60, cok / 60)}</small>${oynandi ? `<em>✓ ${m.miniOynandi}</em>`
        : `<button type="button" data-mini="${g}"${bekliyor ? " disabled" : ""}>${bekliyor ? "…" : m.miniOyna}</button>`}`;
    });
  }
  return {ciz, ac};
})();
