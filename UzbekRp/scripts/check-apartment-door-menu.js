const fs = require('fs');
const m = fs.readFileSync('C:/Users/Admin/Desktop/Life5RP-repo/client_packages/main.js', 'utf8');
const fail = (msg) => { console.error('FAIL:', msg); process.exit(1); };
if (!m.includes('package://apartmentsDoorMenu/index.html')) fail('missing door menu browser url');
if (!m.includes('bootApartmentDoorDialog')) fail('missing bootApartmentDoorDialog');
if ((m.match(/client\.apartments\.doorMenu\.open/g) || []).length < 1) fail('missing doorMenu.open handler');
console.log('OK apartment door menu wired to dedicated CEF browser');
