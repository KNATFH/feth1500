// Oyunun kuralları ve verileri. Ekranla ilgili hiçbir şey burada değil.
// DİKKAT: Aynı hesabı sunucuda firestore.rules yapar. Burada bir sayı değişirse
// orada da değişmeli, yoksa sunucu oyuncuların kaydını reddeder.
"use strict";

const KASA_SN = 20;            // kaç saniyede bir kasa düşer
const KASA_SN_FETIH = 10;      // dünya %100 olduktan sonra
const EN_FAZLA_MS = 8 * 3600000; // oyun kapalıyken en fazla 8 saat işler
const AKTIF_MS = 300000;       // tek kayıtta en fazla bu kadar açık süre sayılır
const ARKA_KASA = 2;           // oyun arka plandayken/kapalıyken kasalar 2 kat yavaş
const EN_COK_KASA = 99;        // envanterde açılmadan durabilen kasa
const BIRLESTIR = 7;          // kaç kasa 1 Golden Case olur
const EN_COK_ALTIN_KASA = 99;  // envanterde durabilen Golden Case
const ARKA_ALTIN = 10;         // altın ise 10 kat yavaş gelir
const TOHUM_KASA = 3;          // sunucu her 3 kasada bir yeni şans tohumu verir
const FETIH_HIZI = 0.000008;  // harita kızarma hızı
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
  ["Zümrüdü\u00ADanka", 900000000, 77000000], ["Cihan Titanı", 16000000000, 1400000000],
  ["Buz Devi", 3500000000, 300000000], ["Güneş Hükümdarı", 200000000000, 18000000000],
  ["Fırtına Tanrısı", 1e13, 9.2e11], ["Ay Kraliçesi", 2e14, 1.92e13],
  ["Yıldız Muhafızı", 4e15, 4e14], ["Evren İmparatoru", 8e16, 8.32e15],
  ["Kozmos Kâhini", 1.8e16, 1.85e15], ["Zaman Efendisi", 8e17, 8.8e16],
  // Buradan sonrası yalnız Age 3'te alınır (OZEL_ILK)
  ["Çelik Tank", 1e19, 1.15e18], ["Çelik Helikopter", 1.2e20, 1.42e19],
  ["Çelik Jet", 1.2e21, 1.47e20], ["Çelik Füze", 1.2e22, 1.5e21]];
const OZEL_ILK = 20, OZEL_CAG = 3; // kayıttaki ordu listesi, özel birlik yoksa 20 uzunluktadır
const BIRLIK_SIRASI = birlikler.map((_, i) => i)
  .sort((a, b) => birlikler[a][1] - birlikler[b][1]);

// Çağlar (Age). Güç ve dünya şartı tamamlanınca oyuncu isterse bir sonrakine
// geçer: ordu, para ve fetih sıfırlanır, eşyalar ve kasalar kalır. Yeni çağda
// altın çok daha hızlı gelir ama aynı güçle dünya daha yavaş fethedilir.
const CAG_SON = 4;
const CAG_GUC = 8e12; // yalnız Age 2'ye geçerken istenir; sonrakiler için dünyanın %100'ü yeter
const CAG_GELIR = [1, 20, 100, 500], CAG_FETIH = [1, 0.3, 0.11, 0.06];
const cagi = o => o.cag || 1;
const birlikAcik = (o, i) => i < OZEL_ILK || cagi(o) >= OZEL_CAG;

// Diamond birlikleri, yalnız Age 4'te: ad, fiyat, saniyede ürettiği Diamond. İlki altınla ve
// bir kez alınır, Diamond'ı o başlatır; ötekilerin fiyatı Diamond'dır. Güçleri üretimleriyle
// orantılıdır. Kayıttaki alanlar: el birlik sayıları, ev toplam üretim (bonussuz), et bugüne
// kadar kazanılan, es harcanan Diamond. Dördü de ilk birlik alınana kadar kayıtta yoktur.
const ELMAS_CAG = 4, ELMAS_GUC = 2e21;
const elmaslar = [
  ["Elmas Öncü", 1.5e22, 1], ["Kristal Muhafız", 250, 2], ["Safir Süvari", 20000, 15],
  ["Prizma Golem", 700000, 110], ["Elmas Ejder", 1.5e7, 800], ["Elmas İmparator", 2e8, 5000]];
// Age 4'te dünyanın bu yüzdesinden sonra yalnız Diamond birlikleri fetheder
const ELMAS_PAY = 10, ELMAS_FETIH = 0.00015, ELMAS_USSU = 0.16;
const elmasVar = o => o.ev > 0;
const elmasi = o => elmasVar(o) ? Math.max(0, o.et - o.es) : 0;
const elmasGelir = o => elmasVar(o) ? o.ev * (1 + o.ab / 100) : 0;
const elmasUretim = el => elmaslar.reduce((t, b, i) => t + b[2] * el[i], 0);
// i. Diamond birliğinden n tane: toplam fiyatı ve paranın yetip yetmediği
const elmasFiyat = (o, i, n) => elmaslar[i][1] * Math.pow(1.07, i ? o.el[i] : 0) * (Math.pow(1.07, n) - 1) / 0.07;
const elmasAlinir = (o, i, n) => cagi(o) >= ELMAS_CAG && (i ? elmasVar(o)
  && elmasFiyat(o, i, n) * (1 + 1e-9) + 0.001 <= elmasi(o) : n === 1 && !elmasVar(o) && elmaslar[0][1] <= o.para);
function elmasEnCok(o, i) {
  if (!i || !elmasVar(o)) return elmasAlinir(o, i, 1) ? 1 : 0;
  let n = Math.max(0, Math.floor(Math.log1p(elmasi(o) * 0.07 / elmasFiyat(o, i, 1)) / Math.log(1.07)));
  while (n > 0 && !elmasAlinir(o, i, n)) n--;
  return n;
}

// Devlet boyutları: dünyanın yüzde kaçında başlar (adları dil.js, çizimleri devlet.js)
const devletler = [0.001, 0.1, 1, 3, 8, 13, 20, 30, 40, 50, 70, 85, 100];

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
// Bir nadirliğin her eşyasından 2 ya da daha çok olunca her birinden 1 tanesi
// gider, karşılığında kaç dakikalık altın kazancı gelir
const CEVIR = [3, 5, 7, 11, 14, 18, 24, 48, 120, 300];
// Age 2'den sonra süre 20'ye bölünür, yoksa önceki Age'den kalan eşyalar yeni
// Age'in başında aşırı para verirdi
const cevirSn = (o, i) => CEVIR[i] * 60 / (cagi(o) > 1 ? 20 : 1);
// Görevler 3 saatte bir yenilenir. Ödül: kasa sayısı ve kaç saniyelik altın
const GOREV_MS = 3 * 3600000;
const ODUL_KASA = 10, ODUL_SN = 600;
// Mini oyunlar: her oyuncuya 3 tanesi gelir, her biri bir kez oynanır. İlk oyun oynanınca 30
// dakika başlar, dolunca öncekinden tamamen farklı bir üçlü gelir.
// ad, en az ve en çok kaç saniyelik altın kazancı
const MINI_MS = 1800000;
const MINI = [["zaman", 120, 360], ["sepet", 60, 420], ["elma", 60, 420],
  ["halka", 0, 600], ["hafiza", 60, 420], ["renk", 0, 660], ["hesap", 60, 420], ["bardak", 0, 360]];
const MINI_GRUP = [[0, 1, 2], [0, 3, 4], [0, 1, 5], [0, 2, 3], [0, 4, 5], [0, 1, 3], [0, 2, 4], [0, 3, 5], [0, 1, 4], [0, 2, 5]];
const MINI_HARF = "_ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const miniTers = l => [0, 1, 2, 3, 4, 5].filter(g => !l.includes(g));
const harfNo = uid => MINI_HARF.split(uid[0])[0].length;
// Hiç oynamamış oyuncunun üçlüsü kimliğinden, sonrakiler önceki üçlünün başladığı andan çıkar
const miniIlk = uid => {
  const n = harfNo(uid), l = MINI_GRUP[n % 10];
  return n % 20 < 10 ? l : miniTers(l);
};
// Yeni üçlü, öncekinde olmayan 5 oyundan 2'si çıkarılınca kalandır: aynı oyun üst üste gelmez
const miniSonraki = (ms, onceki) => {
  const l = MINI.map((_, g) => g).filter(g => !onceki.includes(g)), n = ms % 10;
  return l.filter((_, i) => i !== [0, 0, 0, 0, 1, 1, 1, 2, 2, 3][n] && i !== [1, 2, 3, 4, 2, 3, 4, 3, 4, 4][n]);
};
// Günlük ödül: alındıktan 24 saat sonra sıradaki gelir, 15. günden sonra başa döner.
// sn: saniyelik kazanç, kasa, altin: Golden Case, mitik ve sonsuz: rasgele eşya
const GUNLUK_MS = 24 * 3600000;
const GUNLUK = [["sn", 60], ["kasa", 5], ["sn", 180], ["kasa", 15], ["sn", 300], ["kasa", 30], ["mitik", 3],
  ["altin", 5], ["sn", 420], ["altin", 7], ["sn", 480], ["altin", 8], ["sn", 600], ["altin", 10], ["sonsuz", 1]];
// Çıkacak eşyayı bir önceki ödülün sunucudaki alınma anı (ms) belirler, oyuncu seçemez.
// Mitik gününde 4 Mitik eşyanın 3 farklısı gelir.
function gunlukEsya(sira, ms) {
  const x = ms % 99991, tur = GUNLUK[sira][0];
  return tur === "sonsuz" ? ["9-" + x % 3]
    : tur === "mitik" ? [0, 1, 2, 3].filter(t => t !== x % 4).map(t => "8-" + t) : [];
}
// Şans çarkı: 4 saatte bir bedava çevrilir. Dilimler: ödül, miktarı, 1000'de kaç çıktığı.
// Hangi dilimin geleceğini bir önceki çevirmenin sunucudaki anı belirler (ilkinde oyuncunun kimliği)
const CARK_ARA = 4 * 3600000;
const CARK = [["sn", 300, 260], ["kasa", 5, 220], ["sn", 600, 180], ["kasa", 10, 130],
  ["altin", 1, 110], ["sn", 1200, 60], ["altin", 3, 30], ["mitik", 1, 10]];
const carkSayi = ms => ms % 99991 * 16807 % 1000003;
function carkDilim(ms) {
  let n = carkSayi(ms) % 1000;
  return CARK.findIndex(d => (n -= d[2]) < 0);
}
const carkEsya = ms => "8-" + Math.floor(carkSayi(ms) / 1000) % 4;
// Uçan sandık: yakalanınca bir sonraki en erken 2 dakika sonra ödül verir. 4'te 1 ihtimalle büyük
// ödül; bunu da önceki yakalamanın anı belirler
const SANDIK_MS = 120000;
const sandikSn = ms => ms % 4 === 3 ? 300 : 60;
// Altın Saat: her tam saatin ilk 10 dakikasında altın ve Diamond 3 kat gelir. Yalnız oyun
// ekranda açıkken geçen süre sayılır. Saati sunucunun saati belirler
const SAAT_MS = 3600000, ALTIN_SAAT_MS = 600000, ALTIN_SAAT_KAT = 3;
const altinSaatMi = ms => ms % SAAT_MS < ALTIN_SAAT_MS;
// bas ile son arasının, son anın saatindeki Altın Saat'e düşen kısmı (ms)
function altinPay(bas, son) {
  const e = son % SAAT_MS;
  return Math.max(0, Math.min(e, ALTIN_SAAT_MS) - Math.max(0, e - (son - bas)));
}
// Golden Case'ten tekrar çıkan eşya, normal kasadakinin 10 katı altın verir
const ALTIN_KASA_KAT = 10;
// Profil çerçevesi: her Age'in kendi çerçevesi vardır. 9: hangi Age'deyse onunki (hiç
// seçmeyende de böyledir), 0: çerçevesiz, 1-4: o Age'in çerçevesi
const CERCEVE_OTO = 9;
const cercevesi = d => d.ce === undefined || d.ce === CERCEVE_OTO ? cagi(d) : d.ce;
// Profil resmi: birlikten bu kadar olunca resmi açılır ve hep açık kalır. Elmas Öncü bir
// kez alınabildiği için 1 tanesi yeter. Resim numarası, birliğin sırasının bir fazlasıdır
const RESIM_SAYI = 100;
const resimGerek = n => n === birlikler.length + 1 ? 1 : RESIM_SAYI;
const resimSayi = (d, n) => (n > birlikler.length ? (d.el || [])[n - 1 - birlikler.length] : d.ordu[n - 1]) || 0;
const resimAcilan = d => Array.from({length: birlikler.length + elmaslar.length}, (_, i) => i + 1)
  .filter(n => resimSayi(d, n) >= resimGerek(n) && !(d.rk || []).includes(n));
const ULTRA_GUC = 100, ULTRA_ALTIN = 30;

// ---------- Oyunun durumu ----------
// Sunucudaki kaydın aynısı. ham: bonussuz güç, harc: orduya verilen toplam altın,
// gb/ab: eşyaların güç/altın bonusu, sayac: kasa sayacı (ARKA_KASA birim = 1 ms),
// gk: açılmamış Golden Case
const bedel = (i, n) => birlikler[i][1] * (Math.pow(1.07, n) - 1) / 0.07;
const hamGuc = ordu => birlikler.reduce((t, b, i) => t + b[2] * ordu[i], 0);
const toplamBedel = ordu => ordu.reduce((t, n, i) => t + bedel(i, n), 0);

function yeniOyun(son) {
  const ordu = birlikler.map((_, i) => i ? 0 : 10);
  return {para: 100, maxPara: 100, ordu, ham: 10, harc: toplamBedel(ordu), guc: 10,
    kol: {}, gb: 0, ab: 0, esya: 0, ultra: false, yuzde: 0.001,
    kasa: 0, gk: 0, sayac: 0, acilan: 0, son, a: 0, b: 0, acik: [], cag: 1,
    el: elmaslar.map(() => 0), et: 0, es: 0, ev: 0};
}

// Yeni çağa geçiş: yalnız ordu, para, güç ve fetih başa döner
const cagHazir = o => cagi(o) < CAG_SON && fethedildi(o) && (cagi(o) > 1 || o.guc >= CAG_GUC);
function cagAtla(o) {
  const {para, ordu, ham, harc, yuzde} = yeniOyun(0);
  return {para, ordu, ham, harc, yuzde, guc: ham * (1 + o.gb / 100), cag: cagi(o) + 1};
}

// Hile koruması gelmeden önceki bulut kaydını yeni biçime çevirir
function eskiKayit(k, simdi) {
  const ordu = birlikler.map((_, i) => k.ordu[i] || 0), esyalar = Object.keys(k.kol);
  const ultra = esyalar.length === TOPLAM_ESYA;
  const topla = s => esyalar.reduce((t, a) => t + nadir[parseInt(a)][s], 0);
  const gb = topla(4) + (ultra ? ULTRA_GUC : 0), ham = hamGuc(ordu);
  return Object.assign(yeniOyun(Math.min(simdi, Math.ceil(k.son))), {
    para: k.para, maxPara: k.para, ordu, ham, harc: toplamBedel(ordu), guc: ham * (1 + gb / 100),
    kol: Object.assign({}, k.kol), gb, ab: topla(5) + (ultra ? ULTRA_ALTIN : 0),
    esya: esyalar.length + (ultra ? 1 : 0), ultra, yuzde: k.yuzde, kasa: k.kasa});
}

// Yeni birlikler gelmeden önceki kaydın ordusu tamamlanır. Fiyatı ve gücü
// değişen birlikler yeni değeriyle sayılır, oyuncudan fark alınmaz.
function birlikEkle(o) {
  const y = ilerlet(o, 0, 0, [], o.son);
  y.ordu = birlikler.map((_, i) => o.ordu[i] || 0);
  y.ham = hamGuc(y.ordu);
  y.harc = toplamBedel(y.ordu);
  y.guc = y.ham * (1 + y.gb / 100);
  return y;
}

// ---------- Hesaplar ----------
const fiyat = (o, i) => birlikler[i][1] * Math.pow(1.07, o.ordu[i]);
// n tanesinin toplam fiyatı ve paranın en çok kaç tanesine yettiği
const topluFiyat = (o, i, n) => fiyat(o, i) * (Math.pow(1.07, n) - 1) / 0.07;
const alinir = (o, i, n) => birlikAcik(o, i) && topluFiyat(o, i, n) * (1 + 1e-9) + 0.01 <= o.para;
function enCok(o, i) {
  if (!birlikAcik(o, i)) return 0;
  let n = Math.max(0, Math.floor(Math.log1p(o.para * 0.07 / fiyat(o, i)) / Math.log(1.07)));
  while (n > 0 && !alinir(o, i, n)) n--;
  return n;
}
const esyaAdlari = i => Array.from({length: turSayisi(i)}, (_, t) => i + "-" + t);
// Kaç eşyadan en az 2 tane var; hepsi tamamsa nadirlik paraya dönüşebilir
const cevirSayisi = (o, i) => esyaAdlari(i).filter(k => o.kol[k] >= 2).length;
const cevrilir = (o, i) => cevirSayisi(o, i) === turSayisi(i);
// Art arda kaç kez dönüştürülebilir (her eşyadan 1 tane hep kalır)
const cevirHakki = (o, i) => Math.min(...esyaAdlari(i).map(k => o.kol[k] || 0)) - 1;
const gorevNo = ms => Math.floor(ms / GOREV_MS); // kaçıncı 3 saatlik dönem
const fethedildi = o => o.yuzde >= 100;
// Dünya fethedilince ve Age 2'den itibaren kasalar daha hızlı düşer
const kasaSuresi = o => fethedildi(o) || cagi(o) > 1 ? KASA_SN_FETIH : KASA_SN;
const kasaBoyu = o => kasaSuresi(o) * 1000 * ARKA_KASA;
// Eşiklerden sonra kazanç daha dik artar, yoksa pahalı birliklere para yetişmiyor
// (ikinci eşik Age 2'nin son birlikleri içindir)
const GELIR_ESIK = 1e8, GELIR_USSU = 0.69, GELIR_ESIK_SON = 1e15, GELIR_USSU_SON = 0.8;
const ortaGelir = g => 7.2 * Math.pow(GELIR_ESIK, 0.6) * Math.pow(g / GELIR_ESIK, GELIR_USSU);
const gucGeliri = g => g <= GELIR_ESIK ? 7.2 * Math.pow(g, 0.6) : g <= GELIR_ESIK_SON ? ortaGelir(g)
  : ortaGelir(GELIR_ESIK_SON) * Math.pow(g / GELIR_ESIK_SON, GELIR_USSU_SON);
const gelir = o => (120 + gucGeliri(o.guc)) * (1 + o.ab / 100) * CAG_GELIR[cagi(o) - 1];
const fetihGucu = g => g <= FETIH_ESIK ? Math.pow(g, FETIH_USSU)
  : Math.pow(FETIH_ESIK, FETIH_USSU) * Math.pow(g / FETIH_ESIK, FETIH_USSU_SON);
const elmasFethi = o => cagi(o) >= ELMAS_CAG && o.yuzde >= ELMAS_PAY; // yalnız Diamond birlikleri mi fethediyor
const fetihHizi = o => fethedildi(o) ? 0 : (1 - o.yuzde / 200) * (elmasFethi(o)
  ? ELMAS_FETIH * Math.pow((o.ev || 0) * (1 + o.gb / 100), ELMAS_USSU)
  : FETIH_HIZI * fetihGucu(o.guc) * CAG_FETIH[cagi(o) - 1]);
// Age 4'te normal birliklerin duracağı yüzdeye kaç ms kaldı; bu süre içinde varılmıyorsa 0
function gecisMs(o, ms) {
  if (cagi(o) < ELMAS_CAG || o.yuzde >= ELMAS_PAY) return 0;
  const t = Math.ceil((ELMAS_PAY - o.yuzde) / fetihHizi(o) * 1000);
  return t <= ms ? t : 0;
}
function fetihSonu(o, ms) {
  const t = gecisMs(o, ms);
  if (t) return fetihSonu(Object.assign({}, o, {yuzde: ELMAS_PAY}), ms - t);
  const y = o.yuzde + fetihHizi(o) * ms / 1000;
  return Math.min(100, elmasFethi(o) || cagi(o) < ELMAS_CAG ? y : Math.min(y, ELMAS_PAY));
}

// Kasadan çıkacak eşya: sunucunun önceden yazdığı tohum (ms) ve kasanın sırası
// belirler. Math.random yok, çünkü sonucu sunucu da aynı hesapla denetler.
const ESIK = [30000, 55000, 75000, 85000, 92000, 96000, 98500, 99500, 99900, 100000];
// Golden Case: Kırık ve Eski hiç çıkmaz, payları ötekilere dağıldı; Sonsuz %1, Mitik %4.
// Aynı eşikler firestore.rules altinAdimi içinde.
const ESIK_ALTIN = [0, 0, 24000, 46000, 64000, 78000, 88000, 95000, 99000, 100000];
const sansi = (i, altinMi) => {
  const e = altinMi ? ESIK_ALTIN : ESIK;
  return (e[i] - (i ? e[i - 1] : 0)) / 1000;
};
function cikan(ms, sira, esik = ESIK) {
  const M = 2147483647n, n = BigInt(sira);
  const x = (BigInt(ms) % M + n * 16807n) % M, y = (x * x + n) % M, z = (y * y + x) % M;
  const p = Number(z % 100000n), i = esik.findIndex(e => p < e);
  return [i, Number(z / 100000n) % turSayisi(i)];
}

// Golden Case sonucu yalnız kendi tohumuna bağlıdır. Tohum her açılışta yenilenir;
// başka kasa açmak ya da birleştirmek sonucu değiştirmez.
const altinCikan = ms => cikan(ms, 7, ESIK_ALTIN);

// Çıkan eşyaları duruma işler, tekrar gelenlerin kaç saniyelik altın verdiğini döndürür
function esyaEkle(y, acik) {
  let ek = 0;
  y.kol = Object.assign({}, y.kol);
  for (const k of acik) {
    const i = parseInt(k);
    if (y.kol[k]) { y.kol[k]++; ek += nadir[i][6]; }
    else { y.kol[k] = 1; y.gb += nadir[i][4]; y.ab += nadir[i][5]; y.esya++; }
  }
  if (!y.ultra && y.esya === TOPLAM_ESYA) {
    y.ultra = true;
    y.esya++;
    y.gb += ULTRA_GUC;
    y.ab += ULTRA_ALTIN;
  }
  y.guc = y.ham * (1 + y.gb / 100);
  return ek;
}

// sn saniyelik kazancı verir: altın ve varsa Diamond. Hız, hiz durumundan alınır
function kazandir(y, sn, hiz = y) {
  const altin = gelir(hiz) * sn, elmas = elmasGelir(hiz) * sn;
  y.para += altin;
  if (elmasVar(y)) y.et += elmas;
  return {altin, elmas};
}

// Durumu ilerletir: a ms açık, b ms kapalı süre, ardından acik eşyalarının
// çıktığı kasalar. Açık sürenin h ms'si Altın Saat'tedir. Sonuç yeni bir durumdur, eskisi değişmez.
function ilerlet(o, a, b, acik = [], son = o.son + a + b, h = 0) {
  const y = Object.assign({}, o, {a, b, acik, son});
  let ek = 0;
  if (acik.length) {
    ek = esyaEkle(y, acik);
    y.acilan += acik.length;
  }
  kazandir(y, (a + h * (ALTIN_SAAT_KAT - 1) + b / ARKA_ALTIN) / 1000 + ek, o);
  y.maxPara = Math.max(o.maxPara, y.para);
  y.yuzde = fetihSonu(o, a + b);
  const sayac = o.sayac + a * ARKA_KASA + b, boy = kasaBoyu(o);
  // Envanter doluysa yeni kasa düşmez (eskiden kalan fazlalar durur)
  const toplam = o.kasa + Math.floor(sayac / boy), tavan = Math.max(EN_COK_KASA, o.kasa);
  y.kasa = Math.min(toplam, tavan) - acik.length;
  y.sayac = toplam >= tavan ? 0 : sayac % boy;
  return y;
}

// alim: her birlikten kaç tane alındı
function askerAl(o, alim) {
  const y = Object.assign({}, o, {ordu: o.ordu.map((n, i) => n + alim[i])});
  y.ham = hamGuc(y.ordu) + (o.ev || 0) * ELMAS_GUC;
  y.harc = toplamBedel(y.ordu);
  y.guc = y.ham * (1 + y.gb / 100);
  y.para = Math.max(0, o.para - (y.harc - o.harc)); // çok büyük sayıların yuvarlaması eksiye düşürmesin
  return y;
}
// alim: her Diamond birliğinden kaç tane alındı; ilki altınla, ötekiler Diamond'la ödenir
function elmasAl(o, alim) {
  const y = Object.assign({}, o, {el: o.el.map((n, i) => n + alim[i])});
  y.ev = elmasUretim(y.el);
  y.ham = o.ham + (y.ev - o.ev) * ELMAS_GUC;
  y.guc = y.ham * (1 + y.gb / 100);
  if (alim[0]) y.para = o.para - elmaslar[0][1];
  y.es = Math.min(o.et, o.es + alim.reduce((t, n, i) => i ? t + elmasFiyat(o, i, n) : t, 0));
  return y;
}

// Ekranda paradan üç, güçten iki sıfır atılır. Yalnızca gösterimdir: kayıtlar,
// fiyatlar ve kurallar eski sayılarla hesaplanır, bu yüzden hiçbir oran değişmez.
// Herkese ve her Age'e aynı uygulanır ki iki oyuncu birbirini aynı sayıyla görsün.
const PARA_BOLEN = 1000, GUC_BOLEN = 100;

// Klanlar: kişi sınırı, katılma ve kurma için gereken Age (firestore.rules ile aynı)
const KLAN_KISI = 15, KLAN_KATIL = 2, KLAN_KUR = 3;
