// Bütün parçalar yüklendikten sonra oyunu başlatır.
"use strict";

dilYaz();
sekmeAc("dunya");
if (!atilmisMi()) beklemeEkrani(m.baglaniyor);
setInterval(kontrol, 500);
setInterval(Gunluk.tik, 500);
setInterval(Unvan.tik, 2000);
setInterval(resimTik, 2500);
setInterval(Sans.tik, 500);
setInterval(Saat.tik, 500);
// Tarayıcının geri tuşuyla hafızadan dönen sayfada eski değerler kalmasın
addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
