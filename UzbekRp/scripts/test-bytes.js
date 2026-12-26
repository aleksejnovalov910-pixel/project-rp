const fs = require('fs');
const b = fs.readFileSync('C:/Users/sanak/Desktop/Liferp/dotnet/resources/NeptuneEvo/Fractions/Army.cs');
const needle = Buffer.from('Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "');
const idx = b.indexOf(needle);
console.log('idx', idx);
let i = idx + needle.length;
const bytes = [];
while (b[i] !== 0x22) { bytes.push(b[i]); i++; }
console.log('bytes hex', Buffer.from(bytes).toString('hex'));
console.log('as cp1251', Buffer.from(bytes).toString('cp1251'));
console.log('as utf8', Buffer.from(bytes).toString('utf8'));
