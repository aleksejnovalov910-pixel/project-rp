const fs = require('fs');
const [file, ...needles] = process.argv.slice(2);
const s = fs.readFileSync(file, 'utf8');
for (const k of needles) {
	let i = -1, c = 0;
	while ((i = s.indexOf(k, i + 1)) !== -1 && c < 6) {
		console.log('=====', JSON.stringify(k), 'at', i);
		console.log(s.slice(Math.max(0, i - 400), i + 600).replace(/\n/g, ' '));
		c++;
	}
	if (!c) console.log('=====', JSON.stringify(k), 'NOT FOUND');
}
