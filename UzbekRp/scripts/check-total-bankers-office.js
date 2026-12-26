const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let failed = 0;
const ok = (name, cond) => {
  if (!cond) { console.error('FAIL:', name); failed += 1; }
  else console.log('OK:', name);
};

const cfg = read('dotnet/resources/NeptuneEvo/Organizations/OfficeBuy/OfficeBuyConfig.cs');
ok('enum TotalBankersBc', /TotalBankersBc\s*=\s*5/.test(cfg));
ok('key total-bankers-bc', cfg.includes('total-bankers-bc'));
ok('entrance coords', cfg.includes('-589.42f') && cfg.includes('-707.57f') && cfg.includes('36.28f'));
ok('blip config', /BlipName = "Total Bankers BC"[\s\S]*?BlipSprite = 826[\s\S]*?BlipColor = 1/.test(cfg)
  || /BlipSprite = 826[\s\S]*?BlipName = "Total Bankers BC"[\s\S]*?BlipColor = 1/.test(cfg));

const repo = read('dotnet/resources/NeptuneEvo/Organizations/OfficeBuy/OfficeBuyRepository.cs');
ok('server CreateBlip', repo.includes('Main.CreateBlip') && repo.includes('OrgOfficeBuilding.TotalBankersBc'));

const blips = read('src_client/organizations/officeBlips.js');
ok('no client duplicate', !blips.includes("name: 'Total Bankers BC'"));

const main = read('client_packages/main.js');
ok('no main.js duplicate', !main.includes('Total Bankers BC'));

if (failed) process.exit(1);
console.log('all checks passed');