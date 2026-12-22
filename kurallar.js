// Oyunun kuralları ve verileri. Ekranla ilgili hiçbir şey burada değil.
"use strict";

const KASA_SN = 20;            // kaç saniyede bir kasa düşer
const KASA_SN_FETIH = 10;      // dünya %100 olduktan sonra
const EN_FAZLA_SN = 8 * 3600;  // oyun kapalıyken en fazla 8 saat işler
const BASLANGIC_YUZDE = 0.001;
const FETIH_HIZI = 0.0000013;  // aktif oyuncu için %100 yaklaşık 2-4 hafta
const FETIH_USSU = 0.2;

// ad, ilk fiyat, güç
const birlikler = [
  ["🗡️ Piyade", 20, 1], ["🏹 Okçu", 120, 7],
  ["🐎 Süvari", 900, 60], ["💣 Top", 8000, 600],
  ["🛡️ Şövalye", 75000, 6000], ["🐘 Savaş Fili", 700000, 60000],
  ["🚢 Donanma", 7000000, 620000], ["🐉 Ejderha", 75000000, 6500000]];

const unvanlar = [[0, "Küçük Beylik"], [0.01, "Beylik"], [0.1, "Krallık"],
  [1, "Büyük Krallık"], [10, "İmparatorluk"], [100, "Dünya Fatihi"]];

// ad, yüzde, renk (toplam tam %100)
const nadir = [
  ["Kırık", 18, "#8b8b8b"], ["Eski", 14, "#a8a29e"],
  ["Sıradan", 13, "#d6d3d1"], ["Sağlam", 12.5, "#86efac"],
  ["Keskin", 10.5, "#4ade80"], ["Çelik", 8, "#22c55e"],
  ["Gümüş", 7, "#7dd3fc"], ["Altın", 5, "#38bdf8"],
  ["Usta İşi", 4, "#3b82f6"], ["Soylu", 3, "#818cf8"],
  ["Kraliyet", 2, "#a78bfa"], ["Büyülü", 1, "#a855f7"],
  ["Kadim", 0.75, "#d946ef"], ["Ejder", 0.55, "#f472b6"],
  ["Fırtına", 0.35, "#fb7185"], ["Gölge", 0.2, "#ef4444"],
  ["Efsanevi", 0.1, "#f97316"], ["Mitik", 0.03, "#f59e0b"],
  ["Göksel", 0.01, "#fde047"], ["Ölümsüz", 0.005, "#5eead4"],
  ["Kozmik", 0.004, "#22d3ee"], ["Sonsuz", 0.001, "#ffffff"]];
const turler = [["🗡️", "Kılıç"], ["🛡️", "Kalkan"], ["🏹", "Yay"],
  ["🪓", "Balta"], ["🔱", "Mızrak"], ["⛑️", "Miğfer"],
  ["🥾", "Çizme"], ["🧤", "Eldiven"], ["💍", "Yüzük"],
  ["📿", "Kolye"], ["👑", "Taç"], ["🧣", "Pelerin"]];

// İlk 8 nadirlikte 12, kalan 14 nadirlikte 11 tür var: toplam 250
const turSayisi = i => i < 8 ? 12 : 11;
const TOPLAM_ESYA = nadir.reduce((t, _, i) => t + turSayisi(i), 0);
const ULTRA_BONUS = nadir.length + 1;

const yeniOyun = () => ({para: 100, yuzde: BASLANGIC_YUZDE,
  ordu: birlikler.map((_, i) => i ? 0 : 10),
  kol: {}, ultra: false, kasa: 0, sayac: 0, son: Date.now()});

const bonus = o => Object.keys(o.kol)
  .reduce((t, k) => t + parseInt(k) + 1, 0) + (o.ultra ? ULTRA_BONUS : 0);
const guc = o => birlikler
  .reduce((t, b, i) => t + b[2] * o.ordu[i], 0) * (1 + bonus(o) / 100);
const fiyat = (o, i) => Math.ceil(birlikler[i][1] * Math.pow(1.08, o.ordu[i]));
const fethedildi = o => o.yuzde >= 100;
const kasaSuresi = o => fethedildi(o) ? KASA_SN_FETIH : KASA_SN;
const gelir = (o, g) => fethedildi(o) ? 0 : 10 + 0.6 * Math.pow(g, 0.6);
const fetihHizi = (o, g) => fethedildi(o) ? 0
  : FETIH_HIZI * Math.pow(g, FETIH_USSU) * (1 - 0.5 * o.yuzde / 100);

// Oyunu sn saniye ilerletir: altın, fetih ve kasalar
function ilerle(o, sn) {
  const g = guc(o);
  while (sn > 0) {
    const adim = Math.min(sn, Math.max(0, kasaSuresi(o) - o.sayac));
    o.para += gelir(o, g) * adim;
    o.yuzde = Math.min(100, o.yuzde + fetihHizi(o, g) * adim);
    o.sayac += adim;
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

// Bir kasa açar. Tekrar gelen eşya altın verir (dünya fethedilene kadar).
function kasaAc(o) {
  if (o.kasa < 1) return null;
  o.kasa--;
  const [i, t] = zarAt(), k = i + "-" + t;
  o.kol[k] = (o.kol[k] || 0) + 1;
  const altin = o.kol[k] > 1 && !fethedildi(o) ? (i + 1) * 10 : 0;
  o.para += altin;
  const ultra = !o.ultra && Object.keys(o.kol).length >= TOPLAM_ESYA;
  if (ultra) o.ultra = true;
  return {i, t, n: o.kol[k], altin, ultra};
}
