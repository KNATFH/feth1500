// Titles: kazanılan unvanlar, kilitlilerin ilerlemesi ve profilde görünen unvan.
// Neyin kazanıldığına firestore.rules karar verir; burası yalnız haber verir.
"use strict";

const Unvan = (() => {
  // Her türün basamakları; sırası kayıttaki "ut" listesiyle ve kurallarla aynıdır
  const TURLER = [
    {ad: n => m.devlet[n - 1], sinir: devletler, simge: n => Devlet.cizim(n - 1), sayi: k => k.yuzde},
    {ad: n => ["Beginner Finder", "Case Finder", "Professional Finder", "Experienced Finder", "Master Finder", "Empire of Case", "God's Finder"][n - 1],
      sinir: [10, 100, 250, 500, 1000, 5000, 10000], simge: () => ik("canta"), sayi: k => k.acilan + (k.ga || 0)},
    {ad: n => ["Starting Army", "Advanced Army", "Royal Army", "Imperial Army"][n - 1],
      sinir: [25, 100, 250, 500], simge: () => ik("guc"), sayi: k => Math.max(...k.ordu, ...(k.el || []))},
    {ad: n => n > 4 ? "Insanely Outgoing" : "Outgoing " + n, sinir: [1, 5, 10, 25, 99], simge: () => ik("sosyal"), sayi: () => Sosyal.dostSayisi()},
    {ad: n => ["Second Age", "Third Age", "Fourth Age"][n - 1], sinir: [1, 2, 3], simge: () => ik("dunya"), sayi: k => cagi(k) - 1},
    {ad: () => "THE ULTRA", sinir: [1], simge: () => Cizim.ultra(), sayi: k => k.ultra ? 1 : 0}];
  const BOS = TURLER.map(() => 0);
  const ik = ad => `<svg class="ik"><use href="#ik-${ad}"/></svg>`;
  const ac = no => [Math.floor(no / 100), no % 100];
  const alinan = k => k.ut || BOS;
  // Sunucudaki kayda göre ulaşılan basamaklar; kazanılan hiç geri gitmez
  const ulasilan = k => TURLER.map((t, i) => Math.max(alinan(k)[i],
    i === 0 && cagi(k) > 1 ? t.sinir.length : t.sinir.filter(s => t.sayi(k) >= s).length));

  // Bir oyuncunun kullandığı unvanın adı; yoksa boş
  function ad(d) {
    if (!d || !d.un) return "";
    const [t, n] = ac(d.un);
    return TURLER[t] && n >= 1 && n <= TURLER[t].sinir.length ? TURLER[t].ad(n) : "";
  }
  const etiket = d => ad(d) ? `<span class="unvanEtiket t${ac(d.un)[0]}">${kacis(ad(d))}</span>` : "";

  // ---------- Kazanma ----------
  let yaziliyor = false, bekleyecek = 0;
  async function al_() {
    const k = Bulut.kisi();
    if (!k || duruyor || atildi || yaziliyor || Date.now() < bekleyecek) return;
    const eski = alinan(k), ut = ulasilan(k);
    if (ut.every((n, i) => n === eski[i])) return;
    yaziliyor = true;
    try {
      await Bulut.unvanYaz(ut, k.un || 0);
      const yeni = ut.flatMap((n, i) => Array.from({length: n - eski[i]}, (_, j) => TURLER[i].ad(eski[i] + j + 1)));
      bildir(yeni.length === 1 ? m.unvanYeni(yeni[0]) : m.unvanCok(yeni.length));
      ciz(true);
    } catch (e) {
      console.warn("Unvan yazılamadı:", e);
      bekleyecek = Date.now() + 600000; // sunucu kabul etmediyse oyunu yormasın
    }
    yaziliyor = false;
  }
  async function sec(no) {
    const k = Bulut.kisi();
    if (!k || duruyor || yaziliyor || no === (k.un || 0)) return;
    yaziliyor = true;
    al("unvanlar").querySelectorAll("button").forEach(b => { b.disabled = true; });
    try { await Bulut.unvanYaz(alinan(k), no); }
    catch (e) { console.warn("Unvan seçilemedi:", e); if (!atildi) bildir(m.kayitHata); }
    yaziliyor = false;
    ciz(true);
    profilDegisti();
    liderBellek = {}; // sıralamada da yeni unvan görünsün
  }

  // ---------- Pencere ----------
  let cizilen = "";
  const sayiYaz = (t, n) => t === 0 ? oran(Math.floor(n * 1000 + 1e-6) / 1000) : yaz(n);
  function ciz(zorla) {
    const k = Bulut.kisi();
    if (!k || !o || al("p-unvan").offsetParent === null) return;
    const canli = Object.assign({}, k, {yuzde: o.yuzde, acilan: o.acilan, ordu: o.ordu, el: o.el, ultra: o.ultra, cag: o.cag});
    const sayilar = TURLER.map(t => t.sayi(canli));
    const iz = JSON.stringify([dil, k.ut, k.un, sayilar.map((n, i) => sayiYaz(i, n))]);
    if (!zorla && iz === cizilen) return;
    cizilen = iz;
    const acik = [], kilitli = [], secili = k.un || 0;
    TURLER.forEach((t, i) => t.sinir.forEach((s, j) => {
      const no = i * 100 + j + 1, var_ = j < alinan(k)[i];
      const ic = `<span class="unvanSimge">${t.simge(j + 1)}</span><span class="unvanAd"><b>${kacis(t.ad(j + 1))}</b><small>${m.unvanNot[i](i ? yaz(s) : oran(s))}</small>`;
      if (var_) acik.push(`<li class="t${i}">${ic}</span>${no === secili ? `<em>${m.unvanSecili}</em>` : `<button type="button" class="ikincil" data-unvan="${no}">${m.unvanKullan}</button>`}</li>`);
      else {
        const n = Math.min(sayilar[i], s);
        kilitli.push(`<li class="kilitli">${ic}${i < 4 ? `<span class="bar"><span style="width:${n / s * 100}%"></span></span>` : ""}</span>${i < 4 ? `<em>${sayiYaz(i, n)} / ${sayiYaz(i, s)}</em>` : ""}</li>`);
      }
    }));
    const [st, sn] = ac(secili);
    al("unvanlar").innerHTML = `<div class="unvanKart${secili ? ` t${st}` : ""}">${secili ? `<span class="unvanSimge">${TURLER[st].simge(sn)}</span>` : ""}
        <span class="unvanAd"><small>${m.unvanKullanilan}</small><b>${secili ? kacis(ad(k)) : m.unvanYok}</b></span>
        ${secili ? `<button type="button" class="ikincil" data-unvan="0">${m.unvanKaldir}</button>` : ""}</div>
      <h3>${m.unvanAcik} <small>${acik.length}/${acik.length + kilitli.length}</small></h3>
      ${acik.length ? `<ul>${acik.join("")}</ul>` : `<p class="bosYazi">${m.unvanBos}</p>`}
      ${kilitli.length ? `<h3>${m.unvanKilitli} <small>${kilitli.length}</small></h3><ul>${kilitli.join("")}</ul>` : ""}`;
  }
  al("unvanlar").onclick = e => {
    const b = e.target.closest("[data-unvan]");
    if (b) sec(Number(b.dataset.unvan));
  };
  return {ad, etiket, ciz, kazan: al_, tik() { if (window.Bulut && o && !document.hidden) { al_(); ciz(); } }};
})();
