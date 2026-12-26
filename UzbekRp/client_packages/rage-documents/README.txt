RAGE MP — Uran Hard hujjatlari

1. Brauzerda ko'rish: index.html ni oching. 4 tugma hujjatni almashtiradi.
   Esc yopadi. F2 original rasm / tahrirlanadigan variantni solishtiradi.
   Original rejimida rasmdagi eski ism ko'rinishi tabiiy.
2. client_packages ichiga rage-documents papkasini joylang.
   client_packages/index.js ichiga qo'shing:
   require('./rage-documents/client');
3. Serverdagi mavjud hujjat ochish hodisasidan mijozga yuboring:
   player.call('documents:open', [JSON.stringify({
     name: 'Uran Hard', family: 'HARD', signature: 'U. Hard',
     id: '96001234', photo: 'https://YOUR-SERVER/portraits/uran-hard.jpg'
   }), 'passport']);
   Turlar: passport, licenses, medical, military.
4. Barcha o'zgaradigan maydonlar data.example.json ichida ko'rsatilgan.
   Bu fayl namuna; avtomatik yuklanmaydi. Brauzerdagi dastlabki ma'lumot
   index.html ichidagi document-data JSON blokida. Server yuborgan maydonlar
   shu qiymatlarni yangilaydi. Yangi personaj uchun to'liq ma'lumot yuboring.
5. Surat: kamera tizimingiz suratni saqlab, CEF ocha oladigan URL bergach:
   player.call('documents:photo', [savedPhotoUrl]);
   Yoki documents:open ma'lumotidagi photo maydonida yuboring.
   Base64 data:image/... ham ishlaydi. Noto'g'ri URL bo'lsa siluet qoladi.
   Bu paket kamera yaratmaydi, suratga olmaydi va serverga yuklamaydi.
   Serverdagi surat saqlash tizimiga ulash alohida kerak.
6. Brauzer JS API:
   documentsUI.setData({name:'Uran Hard', rank:'КАПРАЛ'});
   documentsUI.setPhoto('https://YOUR-SERVER/photo.jpg');
   documentsUI.open(null, 'medical');
   documentsUI.close();

Dizayn haqida:
516x330 o'lcham va joylashuv rasmlarga yaqin saqlandi. Matnlar endi HTML,
fon naqshlari SVG/CSS, muhrlar va kichik litsenziya ikonkalari original JPEG.
Shu sabab matnlar tiniq, ammo muhrlar sifati yuborilgan rasm bilan cheklangan.
Original shrift/fon yo'qligi sabab pikselma-piksel bir xillik kafolatlanmaydi.
Interfeys kichik ekranga mos kichrayadi. RAGE MP ichida fon shaffof.
client.js namunasi serverning mavjud UI/cursor boshqaruviga moslashtirilishi
mumkin. Haqiqiy RAGE MP va vizual brauzer sinovi bu muhitda bajarilmadi.

RAGE MP API manbalari:
https://wiki.rage.mp/index.php?title=Browser::execute
https://wiki.rage.mp/index.php?title=Browsers::new
https://wiki.rage.mp/index.php?title=Events::call
