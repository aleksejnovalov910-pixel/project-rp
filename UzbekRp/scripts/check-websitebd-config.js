const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const bootstrap = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Database/LinqDbBootstrap.cs'), 'utf8');
const mainDb = JSON.parse(fs.readFileSync(path.join(root, 'settings/mainDB.json'), 'utf8'));
const expect = (c, m) => { if (!c) throw new Error(m); };
expect(/new ConnectionInfo\("WebSiteBD"/.test(bootstrap), 'LinqDbBootstrap must register WebSiteBD');
expect(mainDb.OtherList.some(x => x.Name === 'WebSiteBD'), 'mainDB.json OtherList must include WebSiteBD for live DLL');
console.log('websitebd config check passed');