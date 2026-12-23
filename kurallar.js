// Oyunun kuralları ve verileri. Ekranla ilgili hiçbir şey burada değil.
"use strict";

const KASA_SN = 20;            // kaç saniyede bir kasa düşer
const KASA_SN_FETIH = 10;      // dünya %100 olduktan sonra
const EN_FAZLA_SN = 8 * 3600;  // oyun kapalıyken en fazla 8 saat işler
const ARKA_KASA = 15;          // oyun arka plandayken/kapalıyken kasalar 15 kat yavaş
const ARKA_ALTIN = 10;         // ve altın 10 kat yavaş gelir
const BASLANGIC_YUZDE = 0.001;
const FETIH_HIZI = 0.000002;  // harita kızarma hızı
const FETIH_USSU = 0.2;
// Bu güçten sonra ordu büyüdükçe fetih daha az hızlanır; asker almak
// kolaylaşsa da dünya çabucak bitmesin
const FETIH_ESIK = 1e8, FETIH_USSU_SON = 0.1;

// ad, ilk fiyat, güç. Kayıtlar bu sırayı kullanır: yeni birlik hep sona
// eklenir, ekrandaki yeri fiyatına göre BIRLIK_SIRASI ile belirlenir.
const birlikler = [
  ["Piyade", 20, 1], ["Okçu", 120, 7], ["Süvari", 900, 60], ["Top", 8000, 600],
  ["Şövalye", 75000, 6000], ["Savaş Fili", 700000, 60000],
  ["Donanma", 7000000, 620000], ["Ejderha", 75000000, 6500000],
  ["Yeniçeri", 25000, 1950], ["Şahi Topu", 2300000, 200000],
  ["Zümrüdüanka", 900000000, 77000000], ["Cihan Titanı", 12000000000, 1000000000]];
const BIRLIK_SIRASI = birlikler.map((_, i) => i)
  .sort((a, b) => birlikler[a][1] - birlikler[b][1]);

const unvanlar = [[0, "Küçük Beylik"], [0.01, "Beylik"], [0.1, "Krallık"],
  [1, "Büyük Krallık"], [10, "İmparatorluk"], [100, "Dünya Fatihi"]];

// ad, yüzde, renk, eşya sayısı (yüzdeler toplam %100, eşyalar toplam 100),
// her eşyanın güç bonusu %, altın bonusu %, tekrar gelince kaç saniyelik altın verdiği
const nadir = [
  ["Kırık", 30, "#8b8b8b", 22, 1, 0.5, 2], ["Eski", 25, "#b08d6a", 18, 2, 0.5, 3],
  ["Sıradan", 20, "#86efac", 15, 3, 1, 4], ["Gümüş", 10, "#7dd3fc", 11, 5, 1.5, 5],
  ["Altın", 7, "#fbbf24", 9, 7, 2, 6], ["Kadim", 4, "#d946ef", 7, 10, 3, 8],
  ["Gölge", 2.5, "#8b5cf6", 6, 14, 4, 12], ["Efsanevi", 1, "#f97316", 5, 20, 6, 20],
  ["Mitik", 0.4, "#ef4444", 4, 30, 9, 40], ["Sonsuz", 0.1, "#ffffff", 3, 50, 15, 100]];
// Her nadirlik bu listenin başından kendi eşya sayısı kadarını kullanır
const turler = [["🗡️", "Kılıç"], ["🛡️", "Kalkan"], ["🏹", "Yay"],
  ["🪓", "Balta"], ["🔱", "Mızrak"], ["⛑️", "Miğfer"],
  ["🥾", "Çizme"], ["🧤", "Eldiven"], ["💍", "Yüzük"],
  ["📿", "Kolye"], ["👑", "Taç"], ["🧣", "Pelerin"],
  ["🔪", "Hançer"], ["🔨", "Çekiç"], ["🚩", "Sancak"],
  ["📯", "Boru"], ["🥁", "Davul"], ["🧭", "Pusula"],
  ["📜", "Ferman"], ["🧪", "İksir"], ["🗝️", "Anahtar"], ["🏮", "Fener"]];

const turSayisi = i => nadir[i][3];
const TOPLAM_ESYA = nadir.reduce((t, _, i) => t + turSayisi(i), 0);
const ULTRA_GUC = 100, ULTRA_ALTIN = 30;

const yeniOyun = () => ({para: 100, yuzde: BASLANGIC_YUZDE,
  ordu: birlikler.map((_, i) => i ? 0 : 10),
  kol: {}, ultra: false, kasa: 0, sayac: 0, son: Date.now()});

// Kayıttan oyun kurar; eski kayıtlarda olmayan birlikler 0 olur
function kayittan(k) {
  const o = Object.assign(yeniOyun(), k);
  o.ordu = birlikler.map((_, i) => Number(o.ordu[i]) || 0);
  return o;
}

const bonus = (o, s, ultra) => Object.keys(o.kol)
  .reduce((t, k) => t + nadir[parseInt(k)][s], 0) + (o.ultra ? ultra : 0);
const gucBonusu = o => bonus(o, 4, ULTRA_GUC);
const altinBonusu = o => bonus(o, 5, ULTRA_ALTIN);
const guc = o => birlikler
  .reduce((t, b, i) => t + b[2] * o.ordu[i], 0) * (1 + gucBonusu(o) / 100);
const fiyat = (o, i) => Math.ceil(birlikler[i][1] * Math.pow(1.07, o.ordu[i]));
const fethedildi = o => o.yuzde >= 100;
const kasaSuresi = o => fethedildi(o) ? KASA_SN_FETIH : KASA_SN;
const gelir = (o, g) => fethedildi(o) ? 0
  : (30 + 1.8 * Math.pow(g, 0.6)) * (1 + altinBonusu(o) / 100);
const fetihGucu = g => Math.pow(Math.min(g, FETIH_ESIK), FETIH_USSU)
  * Math.pow(Math.max(1, g / FETIH_ESIK), FETIH_USSU_SON);
const fetihHizi = (o, g) => fethedildi(o) ? 0
  : FETIH_HIZI * fetihGucu(g) * (1 - 0.5 * o.yuzde / 100);

// Oyunu sn saniye ilerletir: altın, fetih ve kasalar
function ilerle(o, sn, arka = false) {
  const g = guc(o), kasaHizi = arka ? 1 / ARKA_KASA : 1, altinHizi = arka ? 1 / ARKA_ALTIN : 1;
  while (sn > 0) {
    const adim = Math.min(sn, Math.max(0, kasaSuresi(o) - o.sayac) / kasaHizi);
    o.para += gelir(o, g) * altinHizi * adim;
    o.yuzde = Math.min(100, o.yuzde + fetihHizi(o, g) * adim);
    o.sayac += adim * kasaHizi;
    sn -= adim;
    while (o.sayac >= kasaSuresi(o) - 1e-6) {
      o.sayac = Math.max(0, o.sayac - kasaSuresi(o));
      o.kasa++;
    }
  }
}

function zarAt() {
  let zar = Math.random() * 100, i = 0;
  while (i < nadir.length - 1 && zar >= nadir[i][1]) {
    zar -= nadir[i][1];
    i++;
  }
  return [i, Math.floor(Math.random() * turSayisi(i))];
}

// 250 eşyalı eski sürümün nadirlik sırasından yenisine
const ESKI_NADIR = {0: 0, 1: 1, 2: 2, 6: 3, 7: 4, 12: 5, 15: 6, 16: 7, 17: 8, 21: 9};
// Eski çantayı çevirir; artık olmayan her eşya yerine bir kasa verir
function cantaCevir(o, eskiKol) {
  let iade = 0;
  o.kol = {};
  for (const k in eskiKol) {
    const [e, t] = k.split("-").map(Number), i = ESKI_NADIR[e];
    if (i !== undefined && t < turSayisi(i)) o.kol[i + "-" + t] = eskiKol[k];
    else iade += eskiKol[k];
  }
  o.kasa += iade;
  return iade;
}

// Bir kasa açar. Tekrar gelen eşya altın verir (dünya fethedilene kadar).
function kasaAc(o) {
  if (o.kasa < 1) return null;
  o.kasa--;
  const [i, t] = zarAt(), k = i + "-" + t;
  o.kol[k] = (o.kol[k] || 0) + 1;
  const altin = o.kol[k] > 1 && !fethedildi(o)
    ? Math.floor(Math.max((i + 1) * 10, gelir(o, guc(o)) * nadir[i][6])) : 0;
  o.para += altin;
  const ultra = !o.ultra && Object.keys(o.kol).length >= TOPLAM_ESYA;
  if (ultra) o.ultra = true;
  return {i, t, n: o.kol[k], altin, ultra};
}

// Kaydı şu ana getirir (kapalı geçen süre, en fazla 8 saat)
function guncelle(o) {
  const simdi = Date.now(), sn = Math.max(0, (simdi - o.son) / 1000);
  ilerle(o, Math.min(EN_FAZLA_SN, sn), sn > 30);
  o.son = simdi;
}

// Misafirin kazandıklarını hesaba ekler. Herkese verilen başlangıç
// altını ve askerleri sayılmaz, yoksa her girişte bedava gelirdi.
function birlestir(hesap, misafir) {
  const a = kayittan(JSON.parse(JSON.stringify(hesap)));
  const b = kayittan(JSON.parse(JSON.stringify(misafir))), bas = yeniOyun();
  guncelle(a);
  guncelle(b);
  a.para += Math.max(0, b.para - bas.para);
  a.yuzde = Math.min(100, a.yuzde + Math.max(0, b.yuzde - bas.yuzde));
  a.ordu = a.ordu.map((n, i) => n + Math.max(0, b.ordu[i] - bas.ordu[i]));
  for (const k in b.kol) a.kol[k] = (a.kol[k] || 0) + b.kol[k];
  a.kasa += b.kasa;
  a.ultra = a.ultra || b.ultra;
  return a;
}
const misafirIlerledi = o => o.kasa > 0 || Object.keys(o.kol).length > 0
  || o.ordu.some((n, i) => n > (i ? 0 : 10));
