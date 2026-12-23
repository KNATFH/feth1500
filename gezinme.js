// Geri tuşu ve telefonda parmakla kaydırarak pencere değiştirme.
"use strict";

// Açılan her pencere tarayıcı geçmişine bir basamak ekler; geri tuşu en son
// açılanı kapatır ya da bir önceki sekmeye döner.
const Gecmis = (() => {
  // H: geçmişte üstünde durduğumuz basamak. Düğmeyle kapatılan pencerelerin
  // basamağı geçmişte kalır, sonraki açılışta yeniden kullanılır.
  let H = (history.state && history.state.d) || 0, yigin = [];
  function ekle(g) {
    yigin.push(g);
    if (yigin.length > H) history.pushState({d: ++H}, "");
  }
  addEventListener("popstate", e => {
    const d = (e.state && e.state.d) || 0, n = H - d;
    H = d;
    if (n <= 0) return; // ileri tuşu
    if (!yigin.length) {
      // Kapatılacak bir şey yok: sıradaki geri tuşu siteden çıkar
      if (H) history.go(-H);
      bildir(m.cikmakIcin);
      return;
    }
    for (let i = 0; i < n && yigin.length; i++) {
      const g = yigin.pop();
      if (!g.kapat) sekmeAc(g.sekme, true);
      else if (g.kapat() === false) i--; // zaten kapanmış, sıradakine geç
    }
  });
  return {
    // Daha önce geçilen bir sekmeye gitmek o basamağa dönmek sayılır
    sekme(eski, yeni) {
      if (eski === yeni) return;
      const i = yigin.findIndex(g => g.sekme === yeni);
      if (i >= 0) yigin.length = i; else ekle({sekme: eski});
    },
    // Dönen işlev, pencere başka yoldan kapanınca çağrılır
    katman(kapat) {
      const g = {kapat};
      ekle(g);
      return () => { yigin = yigin.filter(x => x !== g); };
    },
    temizle() { yigin = yigin.filter(g => g.kapat); }
  };
})();

// ---------- Kaydırma ----------
(() => {
  const ana = document.querySelector("main");
  const sira = [...document.querySelectorAll("nav button")].map(b => b.dataset.ac);
  let p = null; // {id, x, y, t, kilit, dx}

  ana.addEventListener("pointerdown", e => {
    if (!dar.matches || e.pointerType === "mouse" || duruyor) return;
    if (!e.isPrimary) return birak(true);
    // Ekranın kenarı telefonun kendi geri hareketine ayrılır
    if (e.clientX < 18 || e.clientX > innerWidth - 18) return;
    p = {id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0};
  });
  addEventListener("pointermove", e => {
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.kilit) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { p = null; return; }
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      p.kilit = true;
      try { ana.setPointerCapture(p.id); } catch (h) {}
    }
    p.dx = dx;
    const i = sira.indexOf(document.body.dataset.sekme), var_ = sira[i - Math.sign(dx)];
    ana.style.transform = `translateX(${var_ ? dx : dx * 0.18}px)`;
    ana.style.opacity = var_ ? 1 - Math.min(0.5, Math.abs(dx) / innerWidth) : 1;
  });
  function birak(iptal, e) {
    if (!p) return;
    const {kilit, dx, t} = p;
    p = null;
    if (!kilit) return;
    ana.style.transform = ana.style.opacity = "";
    // Parmağı kaldırınca altındaki düğmeye basılmış sayılmasın
    const yut = c => { c.stopPropagation(); c.preventDefault(); };
    addEventListener("click", yut, {capture: true, once: true});
    setTimeout(() => removeEventListener("click", yut, true), 60);
    const hizli = e && Math.abs(dx) / Math.max(1, e.timeStamp - t) > 0.45 && Math.abs(dx) > 35;
    const hedef = sira[sira.indexOf(document.body.dataset.sekme) - Math.sign(dx)];
    if (!iptal && hedef && (hizli || Math.abs(dx) > innerWidth * 0.24)) sekmeAc(hedef);
    else if (!azHareket.matches) ana.animate([{transform: `translateX(${hedef ? dx : dx * 0.18}px)`}, {transform: "none"}], {duration: 160, easing: "ease-out"});
  }
  addEventListener("pointerup", e => { if (p && e.pointerId === p.id) birak(false, e); });
  addEventListener("pointercancel", e => { if (p && e.pointerId === p.id) birak(true); });
})();
