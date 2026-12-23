// Oyundaki bütün yazılar. Varsayılan dil İngilizce.
"use strict";

const DILLER = {
  en: {
    yerel: "en-US", diger: "Türkçe", yuzde: s => s + "%",
    nadir: ["Broken", "Old", "Common", "Silver", "Golden", "Ancient", "Shadow",
      "Legendary", "Mythic", "Infinite"],
    tur: ["Sword", "Shield", "Bow", "Axe", "Spear", "Helmet", "Boots", "Gloves",
      "Ring", "Necklace", "Crown", "Cloak", "Dagger", "Hammer", "Banner", "Horn",
      "Drum", "Compass", "Scroll", "Potion", "Key", "Lantern"],
    birlik: ["Infantry", "Archer", "Cavalry", "Cannon", "Knight", "War Elephant", "Navy", "Dragon",
      "Janissary", "Great Bombard", "Phoenix", "World Titan"],
    unvan: ["Small Principality", "Principality", "Kingdom", "Great Kingdom", "Empire", "World Conqueror"],
    altin: "Gold", guc: "Power", fetih: "Conquest", ordu: "Army", envanter: "Inventory",
    canta: "Bag", tumEsyalar: "All items", esyalar: "Items", kasalar: "Cases", dunyaSekme: "World",
    ayarlar: "Settings", dilYazi: "Language", sesYazi: "Sound", ac: "Open window", kapatPencere: "Close window",
    grupHepsi: "Open or close all groups", kasaAc: "Open case", hepsiniAc: "Open all",
    bastan: "Start over", haritaYazi: "World map that turns red as you conquer",
    dunya: y => `You own <b>${y}</b> of the world`,
    durdu: "Production stopped", gelir: n => `+${n} / sec`,
    bonus: y => `+${y} from items`, bonusKisa: y => `Items +${y}`, tamam: "Complete", araniyor: "Troops are hunting for cases",
    saatte: "per hour", sonraki: n => `Next case: ${n}s`, kasaSayi: n => n,
    bekle: "Waiting for a case...", bos: "Your bag is empty. Open your first case!",
    sans: y => `${y} chance`, yeni: "NEW!", ekAltin: n => `+${n} gold`,
    senin: "Yours!", topla: n => `Collect all ${n} items`, dusmez: "Never drops from cases",
    ultra: n => `You collected all ${n} items. This one is yours!`,
    tekrar: n => `Open another (${n})`, gec: "Skip animation", kapat: "Close",
    acildi: n => `Cases opened: ${n}`, yeniEsya: n => `New items: ${n}`,
    fethedildi: "👑 The world is yours! Gold production has stopped, and a case now arrives every 10 seconds.",
    etki: (g, a) => `+${g}\u00a0power +${a}\u00a0gold`, kasa: "Cases",
    raporBaslik: "Welcome back!", raporTamam: "Collect",
    raporSure: (s, d) => `You were away for ${s ? s + "h " : ""}${d}m. Your army earned:`,
    raporNot: "Gold is 10x slower and cases are 15x slower while the game is in the background, up to 8 hours.",
    iade: n => `Items were reworked. Cases you got for removed items: ${n}`,
    misafir: "Playing as guest", giris: "Sign in with Google", cikis: "Sign out",
    baglaniyor: "Connecting...", kayitli: "☁️ Saved", cevrimdisi: "Offline, saved on this device",
    aktarildi: "Your guest progress was added to your account.",
    baglanamadi: "Couldn't reach your account. Your progress is safe on this device; we'll keep trying.",
    girisHata: "Sign-in failed. Please try again.",
    kaydedilemedi: "Your latest progress couldn't be saved to the cloud. Sign out anyway?",
    devirYazi: "Your game was opened somewhere else, so it was closed here.", devirDugme: "Enter again", devirBekle: n => `Enter again (${n}s)`,
    silinsin: "Delete all progress?", sesKapat: "Mute sound", sesAc: "Turn sound on"
  },
  tr: {
    yerel: "tr-TR", diger: "English", yuzde: s => "%" + s,
    nadir: nadir.map(n => n[0]), tur: turler.map(t => t[1]),
    birlik: birlikler.map(b => b[0]),
    unvan: unvanlar.map(u => u[1]),
    altin: "Altın", guc: "Güç", fetih: "Fetih", ordu: "Ordu", envanter: "Envanter",
    canta: "Çanta", tumEsyalar: "Tüm eşyalar", esyalar: "Eşyalar", kasalar: "Kasalar", dunyaSekme: "Dünya",
    ayarlar: "Ayarlar", dilYazi: "Dil", sesYazi: "Ses", ac: "Pencereyi aç", kapatPencere: "Pencereyi kapat",
    grupHepsi: "Bütün grupları aç ya da kapat", kasaAc: "Kasa aç", hepsiniAc: "Hepsini aç",
    bastan: "Baştan başla", haritaYazi: "Fethettikçe kırmızıya dönen dünya haritası",
    dunya: y => `Dünyanın <b>${y}</b> kadarı senin`,
    durdu: "Üretim durdu", gelir: n => `+${n} / sn`,
    bonus: y => `Eşyalardan +${y}`, bonusKisa: y => `Eşya +${y}`, tamam: "Tamamlandı", araniyor: "Askerler kasa arıyor",
    saatte: "saatte", sonraki: n => `Sonraki kasa: ${n} sn`, kasaSayi: n => n,
    bekle: "Kasa bekleniyor...", bos: "Çantan boş. İlk kasanı aç!",
    sans: y => `${y} şans`, yeni: "YENİ!", ekAltin: n => `+${n} altın`,
    senin: "Senin!", topla: n => `${n} eşyanın hepsini topla`, dusmez: "Kasadan düşmez",
    ultra: n => `${n} eşyanın hepsini topladın. Bu eşya artık senin!`,
    tekrar: n => `Bir daha aç (${n})`, gec: "Animasyonu geç", kapat: "Kapat",
    acildi: n => `${n} kasa açıldı`, yeniEsya: n => `${n} yeni eşya`,
    fethedildi: "👑 Dünya senin! Altın üretimi durdu, artık 10 saniyede bir kasa geliyor.",
    etki: (g, a) => `+${g}\u00a0güç +${a}\u00a0altın`, kasa: "Kasa",
    raporBaslik: "Tekrar hoş geldin!", raporTamam: "Topla",
    raporSure: (s, d) => `${s ? s + " sa " : ""}${d} dk yoktun. Ordunun kazandıkları:`,
    raporNot: "Oyun arka plandayken altın 10 kat, kasalar 15 kat yavaş gelir (en fazla 8 saat).",
    iade: n => `Eşyalar yenilendi. Kaldırılan eşyaların yerine ${n} kasa aldın.`,
    misafir: "Misafir olarak oynuyorsun", giris: "Google ile giriş yap", cikis: "Çıkış yap",
    baglaniyor: "Bağlanıyor...", kayitli: "☁️ Kaydedildi", cevrimdisi: "Çevrimdışı, bu cihazda kayıtlı",
    aktarildi: "Misafir ilerlemen hesabına eklendi.",
    baglanamadi: "Hesabına ulaşılamadı. İlerlemen bu cihazda güvende, denemeye devam edeceğiz.",
    girisHata: "Giriş yapılamadı. Tekrar dene.",
    kaydedilemedi: "Son ilerlemen buluta kaydedilemedi. Yine de çıkılsın mı?",
    devirYazi: "Oyununa başka bir yerden girildi, burası kapatıldı.", devirDugme: "Tekrar gir", devirBekle: n => `Tekrar gir (${n} sn)`,
    silinsin: "Her şey silinsin mi?", sesKapat: "Sesi kapat", sesAc: "Sesi aç"
  }
};

let dil = "en";
try { if (localStorage.getItem("fetihDil") === "tr") dil = "tr"; } catch (e) {}
let m = DILLER[dil];
function dilSec(yeni) {
  dil = yeni;
  m = DILLER[yeni];
  try { localStorage.setItem("fetihDil", yeni); } catch (e) {}
}
