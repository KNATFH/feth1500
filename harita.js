// Dünya haritası: kaba kıta çizgilerinden nokta haritası üretir ve
// fethi İstanbul'dan dışarı doğru boyar: Age 1'de kırmızı, Age 2'de sarı, Age 3'te yeşil.
"use strict";

const Harita = (() => {
  // [boylam, enlem] çiftleri
  const KARALAR = [
    // Kuzey ve Orta Amerika
    [-168,66,-162,70,-156,71,-141,70,-128,70,-115,68,-108,68,-95,68,-94,72,-85,70,-81,68,-87,64,-94,61,-94,58,-88,56.5,-82,55,-82,52,-79,51.5,-79,55,-77,57,-78,62,-73,62,-69,59,-65,60,-61,56,-56,52,-60,50,-66,50,-65,48,-61,46,-66,44,-70,43.5,-70,41.5,-74,40,-76,37,-76,35,-81,31.5,-80,26,-81.5,25.5,-83,29,-85,30,-90,29,-94,29.5,-97.5,27,-97.5,22,-95,18.5,-91,18.7,-90,21,-87,21.3,-88,16,-83.5,15,-83.5,11,-81,9,-77.5,8.7,-78,7.3,-81,7.5,-85.5,10,-88,13,-94,16,-97,15.8,-105,20,-106,23,-109.5,26,-113,31,-114.7,31.5,-109.6,23,-112,25,-115,29,-117.2,32.5,-120.6,34.5,-124,39,-124,46.5,-123,49,-128,51,-131,55,-135,58.5,-140,59.8,-147,61,-152,59.5,-158,56.5,-164,54.7,-158,58.5,-162,59,-166,61.5,-161,64.3,-168,65.5],
    // Grönland
    [-73,78,-66,81,-50,82.5,-32,83.5,-20,81.5,-19,76,-22,71,-32,68,-40,65,-43,60,-48,61,-53,66,-54,70,-59,75.5,-68,76],
    // Kanada Arktik adaları
    [-90,76,-80,76,-63,82,-75,83,-90,81.5], [-80,73.5,-73,71.5,-62,66.5,-65,62.5,-72,64.5,-73,68,-88,70.5,-90,73],
    [-117,72.5,-105,73,-102,69,-115,69], [-125,74,-116,72.5,-121,71.2,-125,72], [-97,76.5,-83,76.5,-81,74.5,-95,74.7],
    [-118,76.5,-106,77,-105,75,-117,75],
    // Newfoundland, Küba, Hispanyola, Vancouver
    [-59,48,-56,51.5,-53,48,-54,46.7], [-85,22,-81,23.3,-74,20.2,-78,20,-82,22.2], [-74.5,18.4,-73,20,-68.4,18.8,-71.5,17.8],
    // Güney Amerika
    [-77.5,8,-72,12,-68,11,-62,10.6,-57,6,-51.5,4.5,-50,0,-44,-2.5,-38,-4,-35,-7,-37,-12,-39,-17,-41,-22,-47,-24.5,-49,-28.5,-53,-33.5,-58,-34.5,-57,-38,-62,-39,-65,-43,-67,-46,-66,-49,-69,-52,-66,-55,-71,-54.5,-75,-50,-75,-45,-73,-40,-73.5,-37,-71.5,-31,-70.3,-20,-76,-14,-81,-6,-80,-2,-79,2,-77,4],
    // Afrika
    [-6,35.8,3,37,10.5,37.2,11,34,19,30.3,21,32.8,29,31,33,31,35,28,37,22,39,16,43,12,44.5,10.5,51,11.8,48,4.5,42,-1.5,39,-6,40.5,-12,40,-16,35,-20,35,-25,32.5,-27,30,-31,25,-34,18.5,-34.3,17,-30,14.5,-22.5,12,-17,13.5,-11,12,-5.5,9,-1,9.7,4,6,4.4,1.5,6.2,-4,5.2,-8,4.4,-13,8.5,-17,14.5,-16.5,20,-13,27.5,-10,30.5],
    [44,-20,46,-16,49.5,-12.2,50.2,-16,47,-25,44,-24.5],
    // Avrupa ve Asya
    [-9,43,-1.5,43.4,-1,46,-4.6,48.3,-1.5,49,2,51,5,53.2,8.5,54,8.2,57,10.5,57.6,10.5,54.3,14,54,19,54.5,21,56,22,57.5,24,57.5,23.5,59.2,29,59.8,24,60,21.5,61,21.5,63,25.4,65,22,65.7,17.5,62,17.5,60.5,19,59.8,16.5,57,14.3,55.5,12.8,55.6,11,59,8,58,5.2,59,5,62,10.5,64,14,67.5,19,70,26,71,31,70.3,41,67.5,40.5,66.3,34.5,66.7,38,64.2,44,66,44,68.4,54,68.4,60,69.7,67,68.7,67,72,73,72.5,80,73.5,87,75,98,76.3,104,77.7,113,75.8,113,73.8,127,73.5,130,71,140,72.5,160,69.7,170,70,180,69,180,65,177.5,64.5,179,62.4,170,60,163.5,59.7,162,56,157,51,155.7,56,163,61.5,155,59.3,143,59.3,135.5,54.7,141,53,140.5,48,135,43.5,131,42.8,127.5,39.7,129.4,36.5,129,35.2,126.4,34.5,126.5,37.5,125,39.5,121.5,39,121.5,40.8,118,39,119,37.2,122.5,37,119.3,35,121.8,31.5,121.5,28.5,118,24.5,114,22.4,110,20.5,108,21.5,105.8,19,109.2,13,109,11.3,105,8.7,104.8,10.5,102.5,12,100.8,13.4,99.3,10.5,100.4,7,103.4,4.5,104.2,1.4,101.3,2.8,98.5,8,98.7,12,97.6,16.5,95.3,15.8,94.2,18.5,91.8,22.5,87,21.3,82.3,16.6,80.2,15,79.8,10.3,77.6,8,76,10.5,73.5,16,72.7,21,70.4,20.8,69,22.3,66.6,25.2,57.3,25.7,56.5,27,51.5,27.8,49,30.2,48,29.5,50.2,26.5,51.5,25.8,52,24.2,54,24.2,56.3,26.2,56.7,24.2,59.8,22.5,57.8,19,55,17,48,14,43.4,12.7,42.7,16.5,39,21.5,35,28,34.3,31.3,35.7,34,36,36.6,30.5,36.4,27.5,37,26.5,39.3,29,41.2,27.8,42.5,28.7,44,31,46.6,33.5,46,33.5,44.5,36.4,45.2,38,47,37.5,45,41.5,42.3,41.3,41.2,36,41.7,31.5,41.2,28.8,41,26,40.8,23,40.4,24,38,22.8,36.6,19.4,41.7,13.7,45.5,12.4,44.5,18.4,40.2,16.8,38.8,16,38,15.5,40,10.2,44,6.5,43.2,3.1,43,3,41.8,-0.3,39.2,-2,36.8,-5.6,36.1,-9,37,-9.3,39],
    // Britanya, İrlanda, İzlanda, Svalbard, Novaya Zemlya
    [-5.5,50,1.4,51.3,1.6,52.8,-1.5,55,-2,57.6,-5,58.6,-5.8,56.5,-3,54,-4.8,52], [-10,52,-6.3,52.2,-6,54.6,-8.5,55.2,-10,54],
    [-24,65.5,-16,66.4,-13.6,65,-19,63.4,-22.5,64], [11,79,20,80.2,27,80,17,76.7], [52,71,56,74.5,67,77,60,75,57,71],
    // Akdeniz adaları
    [12.4,38,15.6,38.2,15,36.7], [8.3,41,9.7,41,9.5,39.1,8.5,39], [8.6,42.6,9.5,42.8,9.3,41.5], [23.5,35.6,26.3,35.3,24.8,34.9], [32.3,35,34.5,35.6,33.5,34.6],
    // Japonya, Sahalin, Tayvan, Hainan, Sri Lanka
    [130,33.5,132,34.3,136,35.8,139.5,38.5,140,41.3,142,39.5,140.8,35.7,137,34.6,131.3,31.2,130,31.5], [140,41.6,141.8,45.4,145.3,43.3,143,42],
    [142,46,142.3,54.2,143.5,52,143.5,47], [120.2,23,121.6,25.2,121,22], [108.7,19.2,111,20,110,18.3], [79.8,8,80.2,9.7,81.8,7.5,80.5,6],
    // Güneydoğu Asya
    [95.3,5.6,98,4,104,-2,106,-5.8,102.3,-4], [105.2,-6.8,110.8,-6.5,114.5,-8.2,109,-7.8], [109,1.5,111.5,2.7,116.8,7,119,5,117.6,1,116,-4,110.3,-3],
    [119.5,0.5,125,1.6,120.6,0.4,123.3,-1,122.5,-5,120.4,-5.5,119.3,-3], [120.3,16,120.8,18.5,122.3,18.3,121.6,14.2,124,13,120.7,13.8], [122,7,125.5,9.7,126.4,7,125.4,5.7],
    [131,-1,134.2,-0.9,138,-1.6,144.5,-3.9,147.8,-6.3,150.5,-10.5,144,-7.8,139,-8.1,138,-5.5,133,-4],
    // Avustralya, Tazmanya, Yeni Zelanda
    [114,-22,117,-20.7,122,-18,126,-14,129.5,-15,131,-12,136.8,-12.2,135.5,-15,139.5,-17.5,141.6,-13,142.5,-10.8,145.3,-15,149,-20.5,153.2,-25.5,152.5,-32.5,150,-37.4,146.5,-39,143.5,-38.7,140,-37.5,138,-35.5,137.8,-33,135.5,-34.8,131,-31.5,124,-33.2,118,-35,115,-34.2,115.7,-31.5,113.5,-26],
    [144.7,-41,148.3,-41,147,-43.6], [173,-35,175.7,-36.8,178.4,-37.8,175.3,-41.5,174,-39.3], [172.8,-40.6,174.2,-41.7,170.7,-45.8,168.4,-46.6,166.6,-45.9]];
  // Karaların içindeki büyük sular
  const SULAR = [[47,45,51,47,53,45,51,43,53.5,40,53.8,37,50,37.3,48.8,39,49.5,41], [-92,47,-85,48.5,-82,45.5,-80,45,-82.5,43,-84,46,-88,46.5],
    [-88,42,-87.8,44.5,-86,45.5,-86.2,42.5]];

  const ADIM = 1.5, UST = 84, ALT = -57;
  const SUTUN = 360 / ADIM, SATIR = Math.round((UST - ALT) / ADIM);
  const BASKENT = [29, 41];

  const icinde = (p, x, y) => {
    let ic = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if (p[i + 1] > y !== p[j + 1] > y
        && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i])
        ic = !ic;
    }
    return ic;
  };

  const rad = Math.PI / 180;
  const uzaklik = (x, y) => Math.acos(Math.min(1,
    Math.sin(y * rad) * Math.sin(BASKENT[1] * rad) + Math.cos(y * rad)
    * Math.cos(BASKENT[1] * rad) * Math.cos((x - BASKENT[0]) * rad))) / rad;

  // Fetih sırasına göre dizilmiş kara noktaları: [sütun, satır]
  const noktalar = [];
  for (let s = 0; s < SATIR; s++) for (let k = 0; k < SUTUN; k++) {
    const x = -180 + (k + 0.5) * ADIM, y = UST - (s + 0.5) * ADIM;
    if (!KARALAR.some(p => icinde(p, x, y)) || SULAR.some(p => icinde(p, x, y)))
      continue;
    const u = uzaklik(x, y);
    // Sınır dümdüz bir daire olmasın diye hafif dalga
    const dalga = Math.min(u, 14) * 0.5
      * (Math.sin(x * 0.21 + y * 0.13) + Math.sin(y * 0.33 - x * 0.09));
    noktalar.push([k, s, u + dalga]);
  }
  noktalar.sort((a, b) => a[2] - b[2]);

  // [yeni alınan sınır, bizim, kara, kara (dama), başkent halkası]
  const RENK = [["#ff6a3d", "#e02a24", "#b39a62", "#a58c56", "#ffe27a"],
    ["#fff29a", "#ffc814", "#6f7d5c", "#667353", "#ff5a3d"],
    ["#c4ffa0", "#1fc24a", "#a08a72", "#947e68", "#ffe27a"],
    ["#b9ecff", "#2b7bff", "#b39a62", "#a58c56", "#ffe27a"]];
  const gorunumler = [];
  let sonYuzde = 0, sonCag = 1;

  function gorunumCiz(v) {
    const {el, c} = v, en = el.clientWidth, boy = v.buyuk ? el.clientHeight : en * SATIR / SUTUN;
    if (!en || !boy) return;
    const [YENI, BIZIM, KARA, KARA2, HALKA] = RENK[Math.min(sonCag, RENK.length) - 1];
    const yuzde = sonYuzde, oran = Math.min(window.devicePixelRatio || 1, 2);
    const tam = yuzde / 100 * noktalar.length;
    // En az bir nokta bizim; son nokta ancak %100'de kızarır
    const kirmizi = yuzde >= 100 ? noktalar.length
      : Math.min(noktalar.length - 1, Math.max(1, Math.floor(tam)));
    const kismi = kirmizi === 1 ? Math.min(1, tam) : tam - kirmizi;
    if (v.buyuk) sinirla(v, en, boy);
    const anahtar = [en, boy, oran, kirmizi, kismi.toFixed(1), sonCag, v.z, v.x, v.y].join();
    if (anahtar === v.anahtar) return;
    v.anahtar = anahtar;

    el.width = Math.round(en * oran);
    el.height = Math.round(boy * oran);
    const b = v.buyuk ? v.z * oran : el.width / SUTUN, ox = v.buyuk ? v.x * oran : 0, oy = v.buyuk ? v.y * oran : 0;
    const d = b * 0.86, sinir = yuzde >= 100 ? 0 : Math.ceil(Math.sqrt(kirmizi) * 1.5);
    noktalar.forEach(([k, s], i) => {
      const x = ox + k * b, y = oy + s * b;
      if (x < -b || y < -b || x > el.width || y > el.height) return;
      c.fillStyle = i < kirmizi - sinir ? BIZIM : i < kirmizi ? YENI : (k + s) % 2 ? KARA : KARA2;
      c.fillRect(x, y, d, d);
      if (i === kirmizi && kismi > 0) {
        c.globalAlpha = Math.min(1, kismi);
        c.fillStyle = YENI;
        c.fillRect(x, y, d, d);
        c.globalAlpha = 1;
      }
    });
    if (!v.buyuk) return;
    // Başkent
    const [bx, by] = baskentHucre;
    c.lineWidth = 2.5 * oran;
    c.strokeStyle = HALKA;
    c.beginPath();
    c.arc(ox + bx * b, oy + by * b, Math.max(6 * oran, b * 0.9), 0, 7);
    c.stroke();
  }
  const baskentHucre = [(BASKENT[0] + 180) / ADIM, (UST - BASKENT[1]) / ADIM];

  // z: bir noktanın kaç piksel olduğu, x/y: haritanın sol üst köşesi
  const enKucuk = (en, boy) => Math.min(en / SUTUN, boy / SATIR);
  function sinirla(v, en, boy) {
    const az = enKucuk(en, boy);
    if (!v.z) { // açılış: telefonda da rahat görünsün diye başkentin çevresi
      v.z = Math.max(az, Math.min(boy * 0.75 / SATIR, az * 3));
      v.x = en / 2 - baskentHucre[0] * v.z;
      v.y = boy / 2 - baskentHucre[1] * v.z;
    }
    v.z = Math.max(az, Math.min(az * 14, v.z));
    const kenar = (yer, ekran, uzun) => uzun <= ekran ? (ekran - uzun) / 2 : Math.max(ekran - uzun, Math.min(0, yer));
    v.x = kenar(v.x, en, SUTUN * v.z);
    v.y = kenar(v.y, boy, SATIR * v.z);
  }

  function ciz(yuzde, cag) {
    sonYuzde = yuzde;
    sonCag = cag;
    gorunumler.forEach(gorunumCiz);
  }
  function kur(el, buyuk) {
    const v = {el, c: el.getContext("2d"), buyuk, z: 0, x: 0, y: 0, anahtar: ""};
    gorunumler.push(v);
    if (!buyuk) el.style.aspectRatio = SUTUN + " / " + SATIR;
    new ResizeObserver(() => gorunumCiz(v)).observe(el);
    if (!buyuk) return;

    let bekliyor = false;
    const yenile = () => {
      if (bekliyor) return;
      bekliyor = true;
      requestAnimationFrame(() => { bekliyor = false; gorunumCiz(v); });
    };
    // (px, py) noktası yerinde kalarak yakınlaşır
    const yakinlas = (kat, px = el.clientWidth / 2, py = el.clientHeight / 2) => {
      const az = enKucuk(el.clientWidth, el.clientHeight), z = Math.max(az, Math.min(az * 14, v.z * kat));
      v.x = px - (px - v.x) * z / v.z;
      v.y = py - (py - v.y) * z / v.z;
      v.z = z;
      yenile();
    };
    const parmak = new Map();
    const yer = e => { const k = el.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; };
    el.addEventListener("pointerdown", e => { try { el.setPointerCapture(e.pointerId); } catch (h) {} parmak.set(e.pointerId, yer(e)); });
    el.addEventListener("pointermove", e => {
      const once = parmak.get(e.pointerId);
      if (!once) return;
      const simdi = yer(e), oteki = [...parmak].find(([id]) => id !== e.pointerId);
      parmak.set(e.pointerId, simdi);
      if (oteki) {
        const [qx, qy] = oteki[1], u = ([a, b]) => Math.max(1, Math.hypot(a - qx, b - qy));
        yakinlas(u(simdi) / u(once), qx, qy);
      } else {
        v.x += simdi[0] - once[0];
        v.y += simdi[1] - once[1];
        yenile();
      }
    });
    for (const ad of ["pointerup", "pointercancel"]) el.addEventListener(ad, e => parmak.delete(e.pointerId));
    el.addEventListener("wheel", e => { e.preventDefault(); yakinlas(Math.exp(-e.deltaY * 0.0015), ...yer(e)); }, {passive: false});
    return {yakinlas, tumu() { v.z = 0.001; yenile(); }, basa() { v.z = 0; parmak.clear(); yenile(); }};
  }

  return {kur, ciz, noktaSayisi: noktalar.length,
    baskent: [(BASKENT[0] + 180) / 360 * 100,
      (UST - BASKENT[1]) / (UST - ALT) * 100]};
})();
