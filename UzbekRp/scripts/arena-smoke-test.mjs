import fs from 'fs';

const ui = fs.readFileSync('client_packages/interface/lifehud/mazeBankArena/mazeBankArena.js', 'utf8');
const bridge = fs.readFileSync('src_client/lifehud/arenaBridge.js', 'utf8');
const phone = fs.readFileSync('client_packages/interface/lifehud/Smartphone2/cef-bridge.js', 'utf8');
const server = fs.readFileSync('dotnet/resources/NeptuneEvo/Arena/MazeBankArena.cs', 'utf8');
const main = fs.readFileSync('client_packages/main.js', 'utf8');

const fragment = fs.readFileSync('client_packages/interface/lifehud/mazeBankArena/mazeBankArena.fragment.html', 'utf8');
const css = fs.readFileSync('client_packages/interface/lifehud/mazeBankArena/mazeBankArena.css', 'utf8');

const checks = {
    'UI uses trigger-first arena path': ui.includes('arenaGetAsyncViaTrigger') && ui.includes('arenaCall(') && ui.includes("createNewGame()"),
    'create button uses stop.prevent': fragment.includes('@click.stop.prevent="createNewGame()"'),
    'phone does not steal arena getAsync': phone.includes('isArenaServerEvent') && !/SMARTPHONE_SERVER_PREFIXES\s*=\s*\[[^\]]*'server_mazeBankArena'/s.test(phone),
    'arena dual-bind helper (source)': bridge.includes('function addArenaClientEvent') && bridge.includes("addArenaClientEvent('client.lifehud.arena.request'"),
    'main.js arena request on mp+gm': main.includes('client.lifehud.arena.request') && main.includes('mp.events.add') && main.includes('gm.events.add'),
    'server routes lobby creation': server.includes('case "server_mazeBankArena_create":'),
    'server returns created lobby data': server.includes('return BuildGameData(game, player);'),
    'server routes start/leave/invite': ['startGame', 'leave', 'sendRequest'].every((k) => server.includes(`case "server_mazeBankArena_${k}":`)),
    'lobby buttons are clickable': fragment.includes('mba-lobby-buttons') && css.includes('.mba-lobby-buttons') && !fragment.includes('z-index: -1'),
    'current GTA5RP modes are available': ['"dm"', '"dm_random"', '"gun_race"'].every((mode) => server.includes(`UId = ${mode}`)),
};

for (const [name, passed] of Object.entries(checks)) {
    console.log(`${passed ? 'OK' : 'FAIL'} ${name}`);
}

if (Object.values(checks).some((passed) => !passed)) process.exit(1);
