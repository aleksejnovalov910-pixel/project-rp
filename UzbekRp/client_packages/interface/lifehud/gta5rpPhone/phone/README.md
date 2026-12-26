# RAGE MP telefon — UI va integratsiya

`phone/index.html` — telefonni ko'rish. `phone/references.html` — HTML va GTA5RP
Wiki skrinshotini yonma-yon solishtirish. Paketda 22 ta ilova kirishi mavjud:
18 grid + 4 dock. Ikkinchi sahifa yo'q.

Bu **CEF interfeysi va serverga ulash kontrakti**. Ishlayotgan serverning bazasi,
bank, qo'ng'iroq, ovozli kanal, kamera/upload, mulk, ish va o'yin mexanikalari
bu papkada amalga oshirilmagan. Jonli serverga o'rnatilmadi. Barcha ichki ekranlar
va yangi ikonalar piksel darajasida 1:1 deb tasdiqlanmagan; ba'zi chuqur sahifalar
soddalashtirilgan. `STATUS.md`dagi aniq cheklovlarni o'qing.

## Ko'rib chiqish

Arxivni to'liq chiqaring. `phone/index.html` ni oddiy brauzerda oching.
Chapdagi tanlovdan istalgan ilovani ochish mumkin. Preview tanlovi o'yinda yo'q.
`?app=bank` kabi URL ilovani darhol ochadi. `?compare=1&app=bank` preview tanlovini
berkitadi. Esc ilovadan bosh ekranga, bosh ekrandan yopishga qaytadi. Pastdagi oq
chiziq ham bosh ekranga qaytaradi. F2 faqat bosh ekran originalini solishtiradi.

Uran Hard, balanslar, mulklar va boshqa demo yozuvlari faqat brauzer preview'si.
`mp.trigger` mavjud bo'lsa ular yuklanmaydi. Ularni bazaga ko'chirmang.

## Ilovalar va sahifalar

| ID | UI sahifalari / boshqaruvlar |
| --- | --- |
| calls | Kontaktlar, qidiruv, yangi kontakt, kontakt kartasi, yaqindagi, raqam terish, qo'ng'iroq |
| messages | Suhbatlar, suhbat, yangi SMS; 124 belgilik limit |
| camera | Shaffof kamera boshqaruvi; surat olish, selfi, filtr hodisalari |
| brawl | Kanalga kirish, yaratish, a'zolar, sozlamalar, chiqish |
| news | Weazel e'lonlari, yangi e'lon formasi |
| government_news | Davlat yangiliklari |
| sim | Raqam, balans, tariflar, to'ldirish va tasdiq |
| bank | Balans, o'tkazma, uy/kvartira/telefon/biznes to'lovi, tasdiq |
| gps | Qidiruv, kategoriyalar, joylar, joriy joyni saqlash |
| vehicles | Transport, kartasi, topish, evakuatsiya, parking tanlovi |
| compass | HUD kompasini yoqish hodisasi |
| radio | Muqova, trek, ijro, ovoz balandligi |
| lottery | Jekpot, muddat, bilet olish va tasdiq |
| snake | Lokal o'ynaladigan zmeyka, hisob, qayta boshlash |
| calculator | Lokal arifmetika, foiz, ishora, tozalash |
| cyberlizard | VPN yoqish/o'chirish; 5000 $ / 7 kun; yoqilganda 5VITO → DARKVITO |
| settings | Profil, ovoz, yorqinlik, bosh ekran va oboy sozlamalari |
| arena | Lobbilar, yaratish, muharrirga so'rov, mening arenalarim |
| contracts | Mavjud, aktiv, tarix, kontrakt tafsiloti va boshlash |
| casino | Mavjud server kazino controller'ini ochish hodisasi |
| browser | Safari, Forbes, qonunlar, Database.gov qidiruvi, DASH saytlar/CRM/domen/auksion |
| 5vito | Alohida sibling iframe; VPN yoqilsa DARKVITO |

## Fayllar va yuklanish tartibi

1. `apps.js`: launcher ikonkalari va koordinatalari.
2. `runtime.js`: game/preview ajratish, ma'lumotlar, so'rov va javoblar.
3. `phone.js`: asosiy launcher, lifecycle, rendererni ro'yxatdan o'tkazish.
4. `market-bridge.js`: bitta 5VITO iframe, source/channel tekshiruvi.
5. `native.js`: native sahifalar va DOM yordamchilari.
6. `wide.js`: keng ekranli brauzer va faoliyat sahifalari.
7. `polish.js`: skrinshot bo'yicha o'lchangan bank, SIM, radio, lotereya
   va CyberLizard rendererlari; shu ID'larning bazaviy rendererini almashtiradi.
8. `boot.js`: mavjud ilovalarni cheklash, preview, oxirida `phone:ready`.

CSS: `phone.css` original launcher; `native.css` yangi sahifalar va oxiridagi
ilovaga xos qoidalar. Live matnlar `textContent` bilan yoziladi. Ism yoki narx
ustiga rangli maska qo'yilmaydi. `assets/wiki/*.webp` — o'zgartirilmagan manbalar;
artwork ayrim joylarda CSS sprite sifatida ishlatiladi. Shrift hozir Arial.

## RAGE MP ulash — AI agent uchun

Avval haqiqiy repository'dagi client/server entry, JS yoki C# backend, identity,
UI/cursor manager, bank va mavjud telefon controller'larini toping. Hech qanday
framework, bazadagi jadval yoki numeric faction ID'ni taxmin qilmang.
Ushbu paket FiveM resource emas.

Client fayllar `client_packages/rage-documents/` ichida bo'lsin. Mavjud entry'ga
bir marta qo'shing:

```js
require('./rage-documents/phone-client');
```

Mavjud telefon tugmasi quyidagilarni chaqiradi; yangi global hotkey qo'shilmagan:

```js
mp.events.call('phone:open', {time:'14:32', battery:87});
mp.events.call('phone:update', {time:'14:33', battery:86});
mp.events.call('phone:close');
```

`phone-client.js`dagi cursor chaqiruvlarini mavjud UI manager'ga ulang. Bitta
CEF saqlanadi, `phone:ready` kelmaguncha state navbatda turadi. Har ochilish/yopilish
session raqamini yangilaydi; eski session javoblari qabul qilinmaydi.
`phone:route`ga eski qo'shimcha handler orqali yangi native ilovani ikkinchi marta
ochmang. Faqat shu client ko'prigi UI'ni boshqarsin.

Server uchun `server-example/phone-gateway.js` namunasi bor. Uni clientga require
qilmang. JS backend'da mavjud package ichidan bir marta:

```js
const installPhone = require('./phone-gateway');
installPhone(mp, {
  identity: async player => { /* haqiqiy joriy character ID yoki null */ },
  authorize: async (player, owner, action, payload) => { /* boolean */ },
  load: async (player, owner, app, query) => { /* {data, market?} */ },
  perform: async (player, owner, action, payload, requestId) => {
    /* tranzaksiya va qayta tekshiruvdan keyin {ok, message, data?} */
  },
  log: error => { /* server logger */ }
});
```

Bu blok **to'ldirilmagan kontrakt**, ishlab turgan adapter emas. C# backend bo'lsa
shu hodisalar va tekshiruvlarni haqiqiy C# arxitekturaga ko'chiring.

`identity()` obyekt emas, barqaror string yoki safe integer character ID qaytarsin.
`authorize()` appga kirish, fraksiya/rank, mulk, balans, item, ish va boshqa amaldagi
huquqlarni tekshirsin. Clientdagi `availableApps` faqat ko'rinish, ruxsat emas.
`perform()` ichida joriy personajni async ishlardan keyin yana tekshiring, transaction,
balans limiti, komissiya, narx, ownership va durable idempotency'ni bajaring.
Clientdan kelgan rank, qiymat yoki holatni tasdiqlangan deb qabul qilmang.
UI narxlari moliyaviy haqiqat emas; yakuniy quote va debit serverniki.

Gateway action allowlist, hajm limiti, player mavjudligi, 12 so'rov/soniya,
60 soniya ichida takror request ID'ni rad etish va identity qayta tekshiruvini beradi.
Bu DB tranzaksiyasi va o'yin qoidalari o'rnini bosmaydi.

## Ma'lumot kontrakti

`load('profile')`dan quyidagidek tuzilma yuboring. Qiymatlar haqiqiy serverniki:

```js
return {data: {
  profile: {name: character.fullName, number: character.phoneNumber},
  availableApps: allowedApplicationIds,
  bank: {balance: realBankBalance},
  sim: {number: realNumber, balance: realPhoneBalance,
        smsPrice: realSmsPrice, callPrice: realCallPrice, internetPrice: realInternetPrice}
}};
```

Har ilova o'z ID nomli obyektni o'qiydi. Load javobi shu bo'limni to'liq almashtiradi.
API:

```js
PhoneRuntime.setData({vehicles:{items:[{id:'real-id',name:'Model',plate:'PLATE'}]}});
PhoneRuntime.setData({calls:{contacts:[],recent:[],services:[]}});
PhoneRuntime.setData({messages:{threads:[]}});
PhoneRuntime.setData({availableApps:['calls','messages','bank','sim','5vito']});
```

`items[].id`, transport/kontrakt/auksion ID'lari preview stringlaridan olinmasin.

`phone:serverLoad` `{session,app,query?}` oladi; `phone:data` orqali
`{session,data,market?}` qaytaradi. `phone:serverRequest`
`{session,id,action,payload}` oladi; `phone:response` orqali
`{session,id,ok,message,data?}` qaytaradi. Javob `id` va `session`ni saqlasin.
Javobsiz so'rov 12 soniyadan keyin xato ko'rsatadi, muvaffaqiyat deb hisoblanmaydi.

5VITO yangilanishlari `data.market` yoki load'dagi `market` bilan uzatiladi.
Server `favoriteIds`ni qaytarmaguncha live UI favorite'ni tasdiqlamaydi.
SMS matn limiti, qonuniy URL'lar, barcha numeric chegaralar serverda ham tekshirilsin.

## Kamera, radio, xarita

`camera.open/action/close`ni haqiqiy kamera va upload tizimiga ulang. CEF o'zi
GTA kamerasi suratini ololmaydi. Saqlangan portrait URL keyin hujjat adapteriga
beriladi. Radio so'rovlari mavjud audio controller'iga ulanadi; sahifani yopish
radio ijrosini avtomatik to'xtatmasligi kerak. GPS/kompas uchun ham
server/client'dagi amaldagi mexanika zarur.

## Test va tekshiruv

Paket ildizida:

```sh
npm install
npm test
```

Production CEF uchun npm yoki jsdom kerak emas; bu faqat developer testlari.
Testlar: 22 ilova ochilishi, ichki marshrutlar, tozalash,
kalkulyator, SMS limiti, preview hisobiga debit bo'lmasligi, server ack, session,
permission va takror request tekshiruvi, 5VITO formasi.

Brauzer rendering/piksel diff va haqiqiy RAGE MP multiplayer sinovi bajarilmagan.
Agent 1366×768 va 1920×1080'da reference bilan solishtirsin; har action'ni serverda
ruxsatli va ruxsatsiz personajlar bilan, personaj almashishi va telefon yopilishi
paytida kechikkan javob bilan tekshirsin. Tashqi CEF fon shaffof qolsin.
