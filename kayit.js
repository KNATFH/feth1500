// Oyuncunun yaptıklarını sunucunun kabul edeceği adımlara çevirir.
// uc: sunucuya gönderilmiş son durum. bekle: henüz gönderilmemiş hamleler.
// Ekranda görünen durum her an bu ikisinden yeniden hesaplanır.
"use strict";

const Kayit = (() => {
  let uc = null, tohum = null, bekle, aktif = 0, altin = 0, fark = -Infinity, sonTik = 0;
  const bosBekle = () => ({acik: [], alim: birlikler.map(() => 0), el: elmaslar.map(() => 0)});
  const alimVar = () => bekle.alim.some(n => n), elVar = () => bekle.el.some(n => n);

  // Sunucunun saati; cihazın saati yanlış olsa da oyun etkilenmez
  const simdi = () => Math.floor(performance.now() + fark);
  function sure() {
    const dt = Math.max(0, simdi() - uc.son), a = Math.min(Math.floor(aktif), AKTIF_MS, dt), son = uc.son + dt;
    // h: açık sürenin Altın Saat'e düşen kısmı
    return {a, b: Math.min(dt - a, EN_FAZLA_MS), son, h: Math.min(Math.floor(altin), a, altinPay(uc.son, son))};
  }
  function canli() {
    const {a, b, son, h} = sure(), y = ilerlet(uc, a, b, bekle.acik, son, h);
    const z = alimVar() ? askerAl(y, bekle.alim) : y;
    return elVar() ? elmasAl(z, bekle.el) : z;
  }
  // Age 4'te %10'a varınca fetih hızı değişir; sunucu iki hızı tek kayıtta hesaplamaz.
  // Arada bu sınır geçildiyse oraya kadarki süre ayrı bir kayıt olur
  function gecis() {
    const {a, b, son, h} = sure(), t = gecisMs(uc, a + b);
    if (!t) return [];
    const ilk = Math.min(a, t), an = son - a - b + t, pay = Math.min(h, ilk, altinPay(uc.son, an));
    uc = Object.assign(ilerlet(uc, ilk, t - ilk, [], an, pay), {yuzde: ELMAS_PAY}, pay ? {acik: [pay]} : {});
    aktif = Math.max(0, aktif - ilk);
    altin = Math.max(0, altin - pay);
    return [{tur: pay ? "z" : "k", alan: uc}];
  }
  // Altın Saat'te geçen süre ayrı bir kayıttır (z); ardından gelen hamlelere süre kalmaz
  function altinSaat() {
    const {a, b, son, h} = sure();
    if (!h) return [];
    uc = Object.assign(ilerlet(uc, a, b, [], son, h), {acik: [h]});
    aktif = Math.max(0, aktif - a);
    altin = 0;
    return [{tur: "z", alan: uc}];
  }

  return {
    canli, simdi,
    hazir: () => !!uc,
    bekleyen: () => bekle.acik.length > 0 || alimVar() || elVar(),
    // Sunucudan okunan kayıt yeni temel olur
    kur(durum, tohumMs) {
      uc = durum;
      tohum = Math.floor(tohumMs); // Firestore saati milisaniyenin kesirlerini de verir
      bekle = bosBekle();
      aktif = altin = 0;
      sonTik = performance.now();
    },
    saat(sunucuMs) { fark = Math.max(fark, sunucuMs - performance.now()); },
    tohumGeldi(ms) { tohum = Math.floor(ms); },
    // Ekran açıkken geçen süre tam hızda sayılır
    tik(gorunur) {
      const t = performance.now(), gecen = t - sonTik;
      sonTik = t;
      if (!gorunur || gecen >= 30000) return;
      aktif += gecen;
      if (uc) altin += altinPay(simdi() - gecen, simdi());
    },
    askerAl(i, n = 1) {
      if (n < 1 || !alinir(canli(), i, n)) return false;
      bekle.alim[i] += n;
      return true;
    },
    elmasAl(i, n = 1) {
      if (n < 1 || !elmasAlinir(canli(), i, n)) return false;
      bekle.el[i] += n;
      return true;
    },
    // null: kasa yok, "bekle": sunucudan yeni tohum bekleniyor
    kasaAc() {
      const c = canli();
      if (c.kasa < 1) return null;
      if (tohum === null || uc.acilan % TOHUM_KASA + bekle.acik.length >= TOHUM_KASA) return "bekle";
      const [i, t] = cikan(tohum, uc.acilan + bekle.acik.length), k = i + "-" + t;
      const vardi = !!c.kol[k];
      bekle.acik.push(k);
      const y = canli();
      return {i, t, n: y.kol[k], altin: vardi ? Math.floor(gelir(uc) * nadir[i][6]) : 0,
        elmas: vardi ? elmasGelir(uc) * nadir[i][6] : 0, ultra: y.ultra && !c.ultra};
    },
    tohumBitti: () => uc.acilan % TOHUM_KASA + bekle.acik.length >= TOHUM_KASA,
    // Envanter dolu: açılan kasa hemen bildirilir ki yenisi düşebilsin
    dolu: () => canli().kasa + bekle.acik.length >= EN_COK_KASA,
    // Bekleyen hamleleri kayıtlara çevirir: önce süre ve kasalar, sonra askerler, en son
    // Diamond birlikleri (b). Özel birliği ya da Diamond'ı olan ordunun her kaydında yalnız bir sekizli değişebilir (firestore.rules ozelAdimi)
    paketle() {
      const adimlar = gecis(), altinAdim = altinSaat();
      adimlar.push(...altinAdim);
      const {a, b, son} = sure(), {acik, alim, el} = bekle, asker = alimVar(), elmasli = elVar();
      let y = ilerlet(uc, a, b, acik, son);
      const yenile = acik.length > 0 && y.acilan % TOHUM_KASA === 0;
      if (acik.length || !asker && !elmasli && !altinAdim.length) adimlar.push({tur: "k", alan: y, yenile});
      let zaman = acik.length > 0; // geçen süre bir kayda yazıldı mı
      if (asker) {
        const ozel = uc.ev > 0 || [y.ordu, alim].some(l => l.slice(OZEL_ILK).some(n => n));
        const parcalar = !ozel ? [alim] : [0, 8, 16].map(b => alim.map((n, i) => i >= b && i < b + 8 ? n : 0)).filter(p => p.some(n => n));
        for (const p of parcalar) {
          if (zaman) y = ilerlet(y, 0, 0);
          y = askerAl(y, p);
          adimlar.push({tur: "a", alan: y});
          zaman = true;
        }
      }
      if (elmasli) {
        if (zaman) y = ilerlet(y, 0, 0);
        y = elmasAl(y, el);
        adimlar.push({tur: "b", alan: y});
      }
      if (yenile) tohum = null;
      if (!acik.length && !asker && !elmasli && altinAdim.length) return adimlar; // yalnız süre yazıldı
      uc = y;
      bekle = bosBekle();
      aktif = Math.max(0, aktif - a);
      return adimlar;
    },
    // Dönüştürme (c), görev ödülü (h) ve günlük ödül (d) kendi başına bir kayıttır: önce bekleyen
    // hamleler gönderilir, sonra f yeni durumu değiştirir ve kayda eklenecekleri verir
    ozel(tur, f) {
      const adimlar = this.bekleyen() || sure().h ? this.paketle() : gecis(), {a, b, son} = sure();
      const y = ilerlet(uc, a, b, [], son), once = y.para, elmas = y.et, ek = f(y, uc);
      y.maxPara = Math.max(y.maxPara, y.para);
      uc = y;
      aktif = Math.max(0, aktif - a);
      adimlar.push({tur, alan: Object.assign({}, y, ek)});
      return {adimlar, kazanc: {altin: y.para - once, elmas: y.et - elmas}};
    },
    // Gönderilmemiş Altın Saat kazancı var mı (arka plana geçerken hemen yazılır)
    altinVar: () => !!uc && sure().h > 0,
    // Sayfa aniden kapanırsa gönderilmemiş hamleler kaybolmasın
    yedek: () => ({acik: bekle.acik, alim: bekle.alim, el: bekle.el, aktif: Math.min(aktif, AKTIF_MS),
      altin, saat: Math.floor(simdi() / SAAT_MS)}),
    yedektenAl(y) {
      aktif = Math.min(Number(y.aktif) || 0, AKTIF_MS);
      if (y.saat === Math.floor(simdi() / SAAT_MS)) altin = Math.min(Number(y.altin) || 0, aktif);
      for (let n = 0; n < y.acik.length; n++) if (!this.kasaAc()) break;
      y.alim.forEach((n, i) => { while (n-- > 0 && this.askerAl(i)); });
      (y.el || []).forEach((n, i) => { while (n-- > 0 && this.elmasAl(i)); });
    }
  };
})();
