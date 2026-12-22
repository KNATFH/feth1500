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
    birlik: ["Infantry", "Archer", "Cavalry", "Cannon", "Knight", "War Elephant", "Navy", "Dragon"],
    unvan: ["Small Principality", "Principality", "Kingdom", "Great Kingdom", "Empire", "World Conqueror"],
    altin: "Gold", guc: "Power", fetih: "Conquest", ordu: "Army", envanter: "Inventory",
    canta: "Bag", tumEsyalar: "All items", kasaAc: "Open case", hepsiniAc: "Open all",
    bastan: "Start over", haritaYazi: "World map that turns red as you conquer",
    dunya: y => `You own <b>${y}</b> of the world`,
    durdu: "Production stopped", gelir: n => `+${n} / sec`,
    bonus: y => `+${y} from items`, tamam: "Complete", araniyor: "Troops are hunting for cases",
    saatte: "per hour", sonraki: n => `Next case: ${n}s`, kasaSayi: n => `Cases: ${n}`,
    bekle: "Waiting for a case...", bos: "Your bag is empty. Open your first case!",
    sans: y => `${y} chance`, yeni: "NEW!", ekAltin: n => `+${n} gold`,
    senin: "Yours!", topla: n => `Collect all ${n} items`, dusmez: "Never drops from cases",
    ultra: n => `You collected all ${n} items. This one is yours!`,
    tekrar: n => `Open another (${n})`, gec: "Skip animation", kapat: "Close",
    acildi: n => `Cases opened: ${n}`, yeniEsya: n => `New items: ${n}`,
    fethedildi: "👑 The world is yours! Gold production has stopped, and a case now arrives every 10 seconds.",
    yokken: n => `Cases your army collected while you were away: ${n}`,
    iade: n => `Items were reworked. Cases you got for removed items: ${n}`,
    silinsin: "Delete all progress?", sesKapat: "Mute sound", sesAc: "Turn sound on"
  },
  tr: {
    yerel: "tr-TR", diger: "English", yuzde: s => "%" + s,
    nadir: nadir.map(n => n[0]), tur: turler.map(t => t[1]),
    birlik: birlikler.map(b => b[0].split(" ").slice(1).join(" ")),
    unvan: unvanlar.map(u => u[1]),
    altin: "Altın", guc: "Güç", fetih: "Fetih", ordu: "Ordu", envanter: "Envanter",
    canta: "Çanta", tumEsyalar: "Tüm eşyalar", kasaAc: "Kasa aç", hepsiniAc: "Hepsini aç",
    bastan: "Baştan başla", haritaYazi: "Fethettikçe kırmızıya dönen dünya haritası",
    dunya: y => `Dünyanın <b>${y}</b> kadarı senin`,
    durdu: "Üretim durdu", gelir: n => `+${n} / sn`,
    bonus: y => `Eşyalardan +${y}`, tamam: "Tamamlandı", araniyor: "Askerler kasa arıyor",
    saatte: "saatte", sonraki: n => `Sonraki kasa: ${n} sn`, kasaSayi: n => `${n} kasa`,
    bekle: "Kasa bekleniyor...", bos: "Çantan boş. İlk kasanı aç!",
    sans: y => `${y} şans`, yeni: "YENİ!", ekAltin: n => `+${n} altın`,
    senin: "Senin!", topla: n => `${n} eşyanın hepsini topla`, dusmez: "Kasadan düşmez",
    ultra: n => `${n} eşyanın hepsini topladın. Bu eşya artık senin!`,
    tekrar: n => `Bir daha aç (${n})`, gec: "Animasyonu geç", kapat: "Kapat",
    acildi: n => `${n} kasa açıldı`, yeniEsya: n => `${n} yeni eşya`,
    fethedildi: "👑 Dünya senin! Altın üretimi durdu, artık 10 saniyede bir kasa geliyor.",
    yokken: n => `Sen yokken ordun ${n} kasa topladı.`,
    iade: n => `Eşyalar yenilendi. Kaldırılan eşyaların yerine ${n} kasa aldın.`,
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
