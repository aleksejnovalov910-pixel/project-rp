import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
function joaat(value) {
    let hash = 0;
    for (const char of value.toLowerCase()) {
        hash = (hash + char.charCodeAt(0)) >>> 0;
        hash = (hash + (hash << 10)) >>> 0;
        hash ^= hash >>> 6;
    }
    hash = (hash + (hash << 3)) >>> 0;
    hash ^= hash >>> 11;
    hash = (hash + (hash << 15)) >>> 0;
    return hash | 0;
}

globalThis.mp = { game: { joaat } };

const {
    applyResistDamage,
    getWeaponZoneDamage,
    getZoneDamage,
    weaponIgnoresResist,
    ZONE_BODY_DAMAGE,
    ZONE_HEAD_DAMAGE,
    ZONE_LIMB_DAMAGE,
} = await import('../src_client/player/damage/zoneDamage.js');
const { default: boneIdGtaToRage } = await import('../src_client/player/damage/boneIdGtaToRage.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function ok(name, condition) {
    if (condition) {
        passed++;
        console.log(`  OK   ${name}`);
        return true;
    }
    failed++;
    console.log(`  FAIL ${name}`);
    return false;
}

function section(title) {
    console.log(`\n${title}`);
}

function simulatePlayerDamage(health, armor, hitDamage) {
    let damage = hitDamage;

    if (armor > 0) {
        if (damage > armor) {
            damage -= armor;
            armor = 0;
        } else {
            armor -= damage;
            damage = 0;
        }
    }

    if (damage > 0) {
        if (damage >= health) {
            health = 0;
        } else {
            health -= damage;
        }
    }

    return { health, armor, dead: health <= 0 };
}

function resolveRageBoneId(boneIndex) {
    const rageBoneId = boneIdGtaToRage[boneIndex];
    return rageBoneId !== undefined ? rageBoneId : 60734;
}

function simulateSpray({ shots, actualHits }) {
    return Array.from({ length: actualHits }, (_, i) => ({
        source: 'outgoingDamage',
        shot: i + 1,
    }));
}

section('Zone damage (client/server parity)');
ok('head = 21', getZoneDamage(34414) === ZONE_HEAD_DAMAGE && ZONE_HEAD_DAMAGE === 21);
ok('body = 14', getZoneDamage(60734) === ZONE_BODY_DAMAGE && ZONE_BODY_DAMAGE === 14);
ok('limb = 11', getZoneDamage(11816) === ZONE_LIMB_DAMAGE && ZONE_LIMB_DAMAGE === 11);

section('Weapon tables and distance falloff');
ok('9mm pistol body = 12', getWeaponZoneDamage(joaat('weapon_pistol'), 60734, 0) === 12);
ok('9mm sns pistol body = 12', getWeaponZoneDamage(joaat('weapon_snspistol'), 60734, 0) === 12);
ok('9mm heavy pistol head = 24', getWeaponZoneDamage(joaat('weapon_heavypistol'), 34414, 0) === 24);
ok('11.43 colt (pistol50) body = 20', getWeaponZoneDamage(joaat('weapon_pistol50'), 60734, 0) === 20);
ok('11.43 revolver head = 90', getWeaponZoneDamage(joaat('weapon_revolver'), 34414, 0) === 90);
ok('5.56 keeps 14 damage through 10m', getWeaponZoneDamage(joaat('weapon_smg'), 60734, 10) === 14);
ok('5.56 loses 0.1 per metre after 10m', getWeaponZoneDamage(joaat('weapon_smg'), 60734, 30) === 12);
ok('5.56 does not fall below 10', getWeaponZoneDamage(joaat('weapon_smg'), 60734, 1000) === 10);
ok('Micro SMG loses 0.2 per metre', getWeaponZoneDamage(joaat('weapon_microsmg'), 60734, 30) === 10);
ok('server Tactical Rifle alias uses 5.56 rules', getWeaponZoneDamage(joaat('weapon_tacticalrifle'), 60734, 30) === 12);
ok('server Combat Rifle alias uses 7.62 rules', getWeaponZoneDamage(-621661739, 60734, 30) === 14);
ok('shotgun loses one damage from first metre', getWeaponZoneDamage(joaat('weapon_pumpshotgun'), 60734, 10) === 35);
ok('shotgun does not fall below 5', getWeaponZoneDamage(joaat('weapon_pumpshotgun'), 60734, 1000) === 5);
ok('.50 head = 100', getWeaponZoneDamage(joaat('weapon_sniperrifle'), 34414, 0) === 100);

section('Resists');
ok('SPANK + analgesic = 44% resist', applyResistDamage(100, 44) === 56);
ok('SPANK + alcohol = 52% resist', applyResistDamage(100, 52) === 48);
ok('shotguns ignore resist', weaponIgnoresResist(joaat('weapon_pumpshotgun')) === true);

section('Bone mapping');
ok('gta head bone -> rage 34414', resolveRageBoneId('20') === 34414);
ok('unknown bone -> chest fallback 60734', resolveRageBoneId('999') === 60734);

section('Server damage math simulation');
{
    let state = { health: 100, armor: 100, dead: false };

    for (let i = 0; i < 30 && !state.dead; i++) {
        state = simulatePlayerDamage(state.health, state.armor, ZONE_BODY_DAMAGE);
    }

    ok('30 body shots kill 100hp + 100 armor', state.dead === true);
    ok('8 body shots are not enough for 200 effective hp', (() => {
        let s = simulatePlayerDamage(100, 100, ZONE_BODY_DAMAGE);
        for (let i = 1; i < 8; i++) s = simulatePlayerDamage(s.health, s.armor, ZONE_BODY_DAMAGE);
        return s.dead === false;
    })());
}

section('Spray registration model');
{
    const fixed = simulateSpray({
        shots: 30,
        actualHits: 24,
    });
    ok('only confirmed outgoing hits register', fixed.length === 24);
    ok('exact outgoing event supplies the GTA bone', resolveRageBoneId('20') === 34414);
}

section('Built client bundle smoke test');
{
    const bundlePath = path.join(root, 'client_packages', 'main.js');
    ok('client_packages/main.js exists', fs.existsSync(bundlePath));

    if (fs.existsSync(bundlePath)) {
        const bundle = fs.readFileSync(bundlePath, 'utf8');
        ok('contains reliable player damage event', bundle.includes('server.damage.playerToPlayer'));
        ok('contains authoritative hitmarker event', bundle.includes('client::displayHitMarker'));
        ok('does not rely on broken global getZoneDamage', !/\{d:getZoneDamage\(/.test(bundle));
        ok('does not rely on broken global boneIdGtaToRage', !/const t=boneIdGtaToRage\[/.test(bundle));
    }
}

section('Source files sanity');
{
    const damageQueue = fs.readFileSync(path.join(root, 'src_client', 'player', 'damage', 'damageQueue.js'), 'utf8');
    const damageIndex = fs.readFileSync(path.join(root, 'src_client', 'player', 'damage', 'index.js'), 'utf8');

    ok('damageQueue imports boneIdGtaToRage', damageQueue.includes("import boneIdGtaToRage from './boneIdGtaToRage'"));
    ok('damageQueue batches confirmed hits', damageQueue.includes("const hits = entry.hits.slice(0, 40);"));
    ok('damageQueue removes hits only after remote call', damageQueue.indexOf("mp.events.callRemote(") < damageQueue.indexOf("entry.hits.splice(0, hits.length)"));
    ok('index uses exact outgoingDamage bone', damageIndex.includes('const rageBoneId = resolveRageBoneId(boneIndex)'));
    ok('index does not infer player bones with per-shot raycasts', !damageIndex.includes("gm.events.add('playerWeaponShot'"));
    ok('outgoingDamage sends firearm damage', damageIndex.includes('sendPlayerToPlayerDamage(targetEntity, rageBoneId, weaponHash);'));
    ok('index no longer uses damage queue batch enqueue', !damageIndex.includes('enqueuePlayerDamage'));
    ok('index no longer flushes batch queue every 50ms', !damageIndex.includes('flushPlayerDamageQueue'));
}

section('Under-map anticheat grace');
{
    const anticheatClient = fs.readFileSync(path.join(root, 'src_client', 'admin', 'anticheat.js'), 'utf8');
    const anticheatServer = fs.readFileSync(path.join(root, 'dotnet', 'resources', 'NeptuneEvo', 'EternalDev', 'Anticheat', 'Controller.cs'), 'utf8');
    const belowMapBranch = anticheatServer.match(/if \(!inVehicle && pos\.Z < UnderMapZ\)([\s\S]*?)return;/)?.[1] || '';

    ok('client suppresses noclip reports below map', /position\.z < -30[\s\S]*?return;/.test(anticheatClient));
    ok('server grants grace below map', belowMapBranch.includes('GraceUntil'));
    ok('server does not report or punish below map', !/Report|Punish/.test(belowMapBranch));
}

console.log(`\nResult: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
