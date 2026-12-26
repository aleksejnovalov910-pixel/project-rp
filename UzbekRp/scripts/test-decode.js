const fs = require('fs');
const s = fs.readFileSync('C:/Users/sanak/Desktop/Liferp/dotnet/resources/NeptuneEvo/Fractions/Army.cs', 'utf8');
const line = s.split('\n').find((l) => l.includes('LoadMatsTimer') && l.includes('Notify.Send'));
console.log('line549 area:', s.split('\n')[548]);
const lines = s.split('\n');
const badLine = lines[548];
console.log('549:', badLine);
const m = badLine.match(/"([^"]+)"/);
if (m) {
    const t = m[1];
    console.log('raw:', t);
    console.log('codes:', [...t].slice(0, 10).map((c) => c.charCodeAt(0)));
    console.log('latin1->utf8:', Buffer.from(t, 'latin1').toString('utf8'));
}
