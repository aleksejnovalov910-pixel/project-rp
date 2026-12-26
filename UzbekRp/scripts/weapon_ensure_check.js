// Self-check for src_client/player/weapon.js reload fixes.
// Run: node scripts/weapon_ensure_check.js  (exit 1 + message on failure)
// Verifies the two bugs reported by players stay fixed:
//  1. ensurePedWeapon must NOT re-give/re-equip the weapon the ped already
//     holds (GIVE_WEAPON_TO_PED with equipNow replays the draw animation —
//     the gun visibly left the hands on auto-reload).
//  2. applyWeaponClip must NOT force SET_CURRENT_PED_WEAPON when the weapon
//     is already selected (same draw-flicker at the end of a reload).
const assert = require('assert');

const natives = {
	GIVE_WEAPON_TO_PED: '0xBF0FD6E56C964FCB',
	SET_CURRENT_PED_WEAPON: '0xADF692B254977C0C',
	SET_PED_AMMO: '0x14E56BC5B5DB6A19',
	SET_AMMO_IN_CLIP: '0xDCD2A934D65CB497',
	GET_SELECTED_PED_WEAPON: '0x0A6DB4965674D243',
	IS_PED_RELOADING: '0x24B100C68C645951',
	REMOVE_ALL_PED_WEAPONS: '0xF25DF915FA38C5F3',
};

let selectedWeapon = 0;
const calls = [];
const invoke = (native, ...args) => {
	calls.push([native, ...args]);
	if (native === natives.GET_SELECTED_PED_WEAPON) return selectedWeapon;
	return 0;
};

global.getNative = (name) => natives[name];
global.pInt = (v) => parseInt(v) || 0;
global.weaponData = { weapon: 0, ammo: 0, itemId: 0, group: 0, isMelee: false };
global.weaponGroup = { Unarmed: 0, Melee: 1 };
global.binderFunctions = {};
global.loggedin = false;
global.gm = { events: { add: () => {} }, createTimeout: () => () => {} };
global.mp = {
	events: { add: () => {} },
	keys: { bind: () => {} },
	gui: { emmit: () => {} },
	game: {
		invoke,
		weapon: { getWeapontypeGroup: () => 0 },
		controls: { enableControlAction: () => {}, disableControlAction: () => {}, isDisabledControlJustPressed: () => false },
		cam: { shakeGameplayCam: () => {} },
		player: { setMeleeWeaponDefenseModifier: () => {}, setWeaponDefenseModifier: () => {} },
	},
	localplayer: { handle: 42, taskReloadWeapon: () => {} },
	players: { local: { handle: 42 } },
};
global.Keys = { VK_R: 0x52 };

require('../src_client/player/weapon.js');

const WEAPON = 453432689; // pistol
const count = (native) => calls.filter((c) => c[0] === native).length;

// Weapon already in hands: top up ammo without re-equipping.
selectedWeapon = WEAPON;
calls.length = 0;
global.ensurePedWeapon(42, WEAPON, 200, 0);
assert.strictEqual(count(natives.GIVE_WEAPON_TO_PED), 0, 'already equipped: GIVE_WEAPON_TO_PED must be skipped (re-draw flicker)');
assert.strictEqual(count(natives.SET_CURRENT_PED_WEAPON), 0, 'already equipped: SET_CURRENT_PED_WEAPON must be skipped');
assert.strictEqual(count(natives.SET_PED_AMMO), 1, 'already equipped: ammo must still be topped up');
assert.strictEqual(count(natives.SET_AMMO_IN_CLIP), 1, 'already equipped: clip must still be set');

// Weapon holstered/missing: must give and equip.
selectedWeapon = -1569615261; // unarmed
calls.length = 0;
global.ensurePedWeapon(42, WEAPON, 200, 0);
assert.strictEqual(count(natives.GIVE_WEAPON_TO_PED), 1, 'not equipped: weapon must be given');
assert.strictEqual(count(natives.SET_CURRENT_PED_WEAPON), 1, 'not equipped: weapon must be equipped');

console.log('weapon_ensure_check: OK');
