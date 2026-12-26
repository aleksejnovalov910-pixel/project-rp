const fs = require('fs');
const path = require('path');

const base = 'c:/Users/sanak/Desktop/LIFE UI/offices';
for (const dir of fs.readdirSync(base)) {
    const dirPath = path.join(base, dir);
    if (!fs.statSync(dirPath).isDirectory()) continue;

    console.log('\n=== ' + dir + ' ===');
    for (const file of ['01-info-zdaniya.html', '02-vybor-varianta.html', '03-podtverzhdenie.html']) {
        const f = path.join(dirPath, file);
        if (!fs.existsSync(f)) continue;
        const html = fs.readFileSync(f, 'utf8');
        const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
        const texts = [...body.matchAll(/>([^<]{2,120})</g)]
            .map((m) => m[1].replace(/\s+/g, ' ').trim())
            .filter((t) => t && !t.startsWith('http') && !/^[A-Za-z0-9+/=]{20,}$/.test(t));
        console.log('\n-- ' + file + ' --');
        console.log([...new Set(texts)].join('\n'));
    }
}
