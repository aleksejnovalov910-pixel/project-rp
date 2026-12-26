const fs = require('fs');
const path = require('path');

const base = 'c:/Users/sanak/Desktop/LIFE UI/offices';
for (const dir of fs.readdirSync(base)) {
    const f = path.join(base, dir, '02-vybor-varianta.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf8');
    console.log('\n=== ' + dir + ' ===');
    const onclick = [...html.matchAll(/onclick\s*=\s*"([^"]{0,300})"/g)].map((m) => m[1]);
    console.log('onclick:', onclick.slice(0, 15));
    const dataAttrs = [...html.matchAll(/\b(data-[a-z-]+)\s*=\s*"([^"]*)"/g)].map((m) => `${m[1]}=${m[2]}`);
    console.log('data:', [...new Set(dataAttrs)].slice(0, 30));
    const coords = [...html.matchAll(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/g)].map((m) => m[0]);
    console.log('coords:', [...new Set(coords)].slice(0, 20));
    const scripts = html.match(/<script[\s\S]*?<\/script>/gi) || [];
    for (const s of scripts) {
        const clean = s.replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '').trim();
        if (clean.length < 5000) console.log('script:', clean.slice(0, 2000));
    }
}
