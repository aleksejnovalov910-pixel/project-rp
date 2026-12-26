import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), 'utf8');

const config = read('dotnet/resources/NeptuneEvo/Houses/RoomRent/RoomRentConfig.cs');
const repository = read('dotnet/resources/NeptuneEvo/Houses/RoomRent/RoomRentRepository.cs');
const production = read('dotnet/resources/NeptuneEvo/Houses/RoomRent/RoomRentProduction.cs');
const clientMain = read('src_client/main.js');

assert.match(config, /DefaultMaxPayDays = 7/);
assert.match(config, /Price = 100000,\s+Rent = 1000/);
assert.match(config, /RoomRentLocationConfig\[\] Locations/);
assert.match(repository, /elapsedDays = \(today - lastChargeAt\.Value\.Date\)\.Days/);
assert.match(repository, /nextLevel != record\.SlotUpgrades \+ 1/);
assert.match(repository, /hud\.oEnter", ColShapeEnums\.RoomRent\.ToString\(\)/);
assert.match(repository, /RemoteEvent\("server\.roomRent\.open"\)/);
assert.match(repository, /DistanceTo\(location\.Position\) > 3\.5f/);
assert.match(production, /Main\.rnd\.Next\(1, 4\)/);
assert.match(production, /state\.GhReadyJoints = 0/);
assert.match(clientMain, /isRoomRentEnter = global\.isEnter === 'RoomRent'/);
assert.match(clientMain, /!isHouseEnter && !isRoomRentEnter/);
const browser = read('src_client/house/roomRentBrowser.js');
assert.match(browser, /new global\.ActionColshape/);
assert.match(browser, /server\.roomRent\.open/);
assert.match(browser, /client\.roomRent\.syncBlips/);

console.log('room-rent smoke test: ok');
