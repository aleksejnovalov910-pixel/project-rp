# 5VITO — dastlabki uch sahifa

Paketdagi nom **5VITO**, telefon appId **`5vito`**. Foydalanuvchi yozgan “5video” shu ikonani anglatadi. Yangi boshqa appId yaratmang.
CyberLizard VPN yoqilganda launcher yorlig‘i va marketplace brendi **DARKVITO** ga o‘tadi; appId `5vito` saqlanadi. Jonli katalog server `dark:true` query orqali beradi.
CyberLizard VPN yoqilganda launcher yozuvi va marketplace brendi **DARKVITO** bo'ladi; appId `5vito` saqlanadi. Server `query.dark` orqali dark-katalog yuborishi mumkin.

## Tayyor sahifalar

- `home` — rasmdagi bosh sahifa, ikki ustunda e'lonlar.
- `history` — История сделок; История покупок va История продажи tablari.
- `houses` — Дома; rasmdagi uylar, olive rangli asosiy panel.

Preview: `market/index.html` yoki `phone/index.html` → **5VITO** ikonasi.
Menyu orqali История сделок / Дома tanlanadi; 5VITO logotipi bosh sahifaga qaytaradi.
Qidiruv, narx bo'yicha saralash, minimal/maksimal narx filtri, yurak tugmasi,
ro'yxat aylantirish va yopish ishlaydi. Esc yoki × → telefon bosh ekraniga qaytadi.
O'yindagi tashqi fon shaffof. Telefon o'rnida katta marketplace oynasi ochiladi.

Faqat yuborilgan uch sahifa qilindi. Yangi e'lon yaratish, e'lon tafsiloti,
xarid/sotuv, boshqa toifalar va checkout hali yo'q. Ushbu bo'limlar menyuda
rasmdagidek turadi, ammo o'chirilgan; mavjud bo'lmagan sahifalar o'ylab topilmadi.
Yuqoridagi ↗ bosilsa `market:listingSelected` hodisasi keladi; tafsilot sahifasi
keyingi ish uchun qoldirilgan. Sotuv tarixiga namuna yuborilmagani uchun
preview’dagi `sales` bo'sh. Uy va tovarlarning pastki kesilgan rasmlari faqat
skrinshotda ko'ringan qismni o'z ichiga oladi.

## Arxitektura

`phone/market-bridge.js` parent CEF ichida to'liq ekran iframe ochadi.
`phone.js` dagi `5vito` shu bridge’ga o'tadi; umumiy `phone:route` bilan
5VITO’ni ikkinchi marta ochmang. Qolgan 27 ikonaga eski route saqlanadi.
`phone-client.js` allaqachon `market:*` hodisalarini uzatadi. Alohida yangi
CEF browser yaratish yoki yana bir client require qo'shish shart emas.

Iframe faqat o'z parent oynasi xabarlarini, parent esa faqat o'z marketplace
iframe’idan kelgan xabarlarni qabul qiladi. Sababi `file:`/CEF package originlari
farqli bo'lishi mumkin; xabarda `channel` va `source` tekshiriladi.

## Haqiqiy server ma'lumotlari

Oddiy brauzer preview’sida `data.js` dagi rasmga mos misollar ishlatiladi.
**RAGE MP ichida misollar ko'rsatilmaydi:** e'lonlar va tarix serverdan keladi.
Har ochilganda game ma'lumotlari tozalanadi; boshqa egasining tarixi qolmasin.

Client’da mavjud server integratsiyasiga ulang:

```js
mp.events.add('market:load', payloadJSON => {
  const request = JSON.parse(payloadJSON); // {page:'home'|'houses'|'history', tab:'purchases'|'sales'}
  // Mavjud server RPC/remote orqali shu sessiyaning ma'lumotlarini so'rang.
});
// Server javobini clientga olganingizda:
mp.events.call('market:data', {
  home: [], houses: [], purchases: [], sales: []
});
```

Faqat yuborilgan massivlar yangilanadi, boshqalari saqlanadi.
Har e'lonning kontrakti:

```js
{
  id: 'server-owned-listing-id',
  title: 'Дом #224',
  price: 444444,
  description: '6 гм у моря торг минимальный',
  date: '12/09 01:11 (до 13/09 01:11)',
  views: 4,
  likes: 0,
  image: 'https://YOUR-SERVER/assets/house-224.jpg',
  unit: 'цена выкупа'
}
```

`id`, `title`, `price` majburiy; price chekli va manfiy bo'lmagan number.
Takroriy id va noto'g'ri e'lonlar tashlanadi. `image` CEF’dan ochiladigan URL.
`data.js` dagi `sprite` faqat preview uchun, game’da real `image` ishlating.
Tarixda `unit` ixtiyoriy va odatda bo'sh. Narx dollar ko'rinishida formatlanadi.

```js
mp.events.add('market:listingSelected', payloadJSON => {
  const {id} = JSON.parse(payloadJSON);
  // Kelajakdagi tafsilot controller'iga yo'naltiring. Xarid bajarilmaydi.
});
mp.events.add('market:favoriteChanged', payloadJSON => {
  const {id,value} = JSON.parse(payloadJSON);
  // Serverda shu foydalanuvchining sevimlilarini saqlashga ulang.
});
```

Yurak UI’da vaqtincha almashadi; bazaga saqlash va xatoda qaytarish mavjud
server controller’ining vazifasi. Bu bosish moliyaviy tranzaksiya emas.
Server page/tab allowlist, login va tarix egasini o'zi tekshirsin. Client
bergani asosida narx, egalik, xarid yoki o'zga foydalanuvchi tarixini tasdiqlamang.

## Dizayn va sinov

1176×640 CSS px kompozitsiya: 200px sidebar, ikki ustun 148px baland kartalar.
Matnlar native HTML; thumbnail’lar original screenshotlardan CSS sprite bilan
olinadi. F2 originalni solishtirish uchun, faqat preview’da. Fon/shriftlarda
kichik farq bo'lishi mumkin; mutlaq piksel tengligi tasdiqlanmagan.
Rangli yamalar yoki matn ortidagi boshqa to'rtburchaklarni qo'shmang.

Paket ildizida `node tests/market-smoke.cjs` — model va iframe bridge testi.
`node tests/phone-smoke.cjs` ham oldingi telefon mantiqini tekshiradi.
Haqiqiy browser renderi va RAGE MP testi bu muhitda bajarilmadi.
Qabul: telefon → 5VITO → 3 sahifa → qidiruv/sort/filter → ×/Esc → telefon;
iframe fokus/cursor qaytishi, e'lonlar skrolli, kirill shriftlar va game’dagi
real tarix/suratlarni alohida tekshiring.


## 2026-09-16 UI extension (takes precedence over the three-page scope above)

All sidebar categories now have routes. Additional screens: listing detail, new
listing inventory selection, publish form/confirmation, report, favorites and
recent views. The original home/history/houses layout is preserved.

Set data arrays using `home`, `houses`, `purchases`, `sales`, `mine`, `recent`,
`items`, `clothing`, `bags`, `transport`, `apartments`, `mansions`, `businesses`,
`services`, `dash`. Set `inventory` with server-owned `{id,name,category}` items,
`config.publicationPerDay` for display and `favoriteIds` for authoritative favorites.

The iframe sends `action` `{operation,...payload}`; host calls
`PhoneRuntime.request('market.action',payload)`. Operations currently emitted:
publish, buy, bid, cancel, report, favorite. The server must authenticate owner,
validate ownership, listing state, price, tax and quantity transactionally and
return `{ok,message,data:{market:{...}}}`. No database or checkout implementation
is included. `selected` may replace detail data after a server load.

Remaining: exact nested-screen visual matching, dark-market categories, detailed
analysis charts, multi-photo/edit management, full auction/rental workflows.
The original desktop preview test is not an in-game or pixel comparison test.
