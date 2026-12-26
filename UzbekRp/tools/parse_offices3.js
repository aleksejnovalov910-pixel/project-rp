const fs = require('fs');
const path = require('path');

const base = 'c:/Users/sanak/Desktop/LIFE UI/offices';
for (const dir of fs.readdirSync(base)) {
    const dirPath = path.join(base, dir);
    if (!fs.statSync(dirPath).isDirectory()) continue;
    console.log('\n=== ' + dir + ' ===');
    for (const file of fs.readdirSync(dirPath).filter(f => f.endsWith('.html'))) {
        const html = fs.readFileSync(path.join(dirPath, file), 'utf8');
        const scripts = html.match(/<script>([\s\S]*?)<\/script>/gi) || [];
        console.log('\n-- ' + file + ' --');
        scripts.forEach((s, i) => {
            const body = s.replace(/<\/?script>/gi, '').trim();
            if (body.length > 20) console.log(body);
        });
    }
}
