import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const loader = read('client_packages/interface/lifehud/loader.js');
const bridge = read('client_packages/interface/lifehud/RPBrowser/rp-browser-bridge.js');
const gmenu = read('src_client/lifehud/gmenuActions.js');
const tablet = read('src_client/lifehud/policeDispatcher.js');

assert.match(loader, /PlayerDialog\/style\.css/);
assert.match(loader, /PlayerDialog\/dialog\.js/);
assert.match(bridge, /lifehud-rpbrowser-page/);
assert.match(bridge, /lifehud-rpbrowser-host/);
assert.match(gmenu, /server_playerDoc_reqestTo:\s*'passport'/);
assert.match(gmenu, /server_vehicle_showPassTo:\s*'vehiclePassport'/);
assert.match(gmenu, /server_faction_police_sendDocRequest:\s*'certificate'/);
assert.match(tablet, /restorePoliceDispatcherHud\(\);/);

console.log('LifeHUD integration smoke test: OK');
