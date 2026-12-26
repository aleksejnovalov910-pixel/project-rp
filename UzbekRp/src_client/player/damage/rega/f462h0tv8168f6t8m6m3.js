'use strict';
const { recordPlayerDamageReceived } = require('../death/postDamageUtil');

global.GOD_MODE_PLAYERS = global.GOD_MODE_PLAYERS || new Set();
const GOD_MODE_PLAYERS = global.GOD_MODE_PLAYERS;

const HEAD_BODY_PART = 6;
const UNARMED_HASH = mp.joaat('weapon_unarmed');

const WEAPON_NAMES = {
    [mp.joaat('weapon_pistol')]:              'Пистолет',
    [mp.joaat('weapon_pistol_mk2')]:          'Пистолет Mk II',
    [mp.joaat('weapon_combatpistol')]:        'Боевой пистолет',
    [mp.joaat('weapon_appistol')]:            'AP Пистолет',
    [mp.joaat('weapon_stungun')]:             'Электрошокер',
    [mp.joaat('weapon_heavypistol')]:         'Тяжёлый пистолет',
    [mp.joaat('weapon_vintagepistol')]:       'Винтажный пистолет',
    [mp.joaat('weapon_marksmanpistol')]:      'Снайперский пистолет',
    [mp.joaat('weapon_revolver')]:            'Револьвер',
    [mp.joaat('weapon_revolver_mk2')]:        'Револьвер Mk II',
    [mp.joaat('weapon_doubleaction')]:        'Двуствольный',
    [mp.joaat('weapon_microsmg')]:            'Micro SMG',
    [mp.joaat('weapon_smg')]:                 'SMG',
    [mp.joaat('weapon_smg_mk2')]:             'SMG Mk II',
    [mp.joaat('weapon_assaultsmg')]:          'Штурмовой SMG',
    [mp.joaat('weapon_combatpdw')]:           'Combat PDW',
    [mp.joaat('weapon_machinepistol')]:       'Пистолет-пулемёт',
    [mp.joaat('weapon_minismg')]:             'Mini SMG',
    [mp.joaat('weapon_assaultrifle')]:        'Штурмовая винтовка',
    [mp.joaat('weapon_assaultrifle_mk2')]:    'Штурмовая винтовка Mk II',
    [mp.joaat('weapon_carbinerifle')]:        'Карабин',
    [mp.joaat('weapon_carbinerifle_mk2')]:    'Карабин Mk II',
    [mp.joaat('weapon_advancedrifle')]:       'Продвинутая винтовка',
    [mp.joaat('weapon_specialcarbine')]:      'Специальный карабин',
    [mp.joaat('weapon_specialcarbine_mk2')]:  'Специальный карабин Mk II',
    [mp.joaat('weapon_bullpuprifle')]:        'Bullpup Rifle',
    [mp.joaat('weapon_bullpuprifle_mk2')]:    'Bullpup Rifle Mk II',
    [mp.joaat('weapon_compactrifle')]:        'Компактная винтовка',
    [mp.joaat('weapon_mg')]:                  'Пулемёт',
    [mp.joaat('weapon_combatmg')]:            'Боевой пулемёт',
    [mp.joaat('weapon_combatmg_mk2')]:        'Боевой пулемёт Mk II',
    [mp.joaat('weapon_gusenberg')]:           'Gusenberg Sweeper',
    [mp.joaat('weapon_heavysniper')]:         'Тяжёлая снайперка',
    [mp.joaat('weapon_heavysniper_mk2')]:     'Тяжёлая снайперка Mk II',
    [mp.joaat('weapon_marksmanrifle')]:       'Снайперская винтовка',
    [mp.joaat('weapon_marksmanrifle_mk2')]:   'Снайперская винтовка Mk II',
    [mp.joaat('weapon_sniperrifle')]:         'Снайперская винтовка',
    [mp.joaat('weapon_pumpshotgun')]:         'Помповый дробовик',
    [mp.joaat('weapon_pumpshotgun_mk2')]:     'Помповый дробовик Mk II',
    [mp.joaat('weapon_sawnoffshotgun')]:      'Обрез',
    [mp.joaat('weapon_assaultshotgun')]:      'Штурмовой дробовик',
    [mp.joaat('weapon_bullpupshotgun')]:      'Bullpup Shotgun',
    [mp.joaat('weapon_musket')]:              'Мушкет',
    [mp.joaat('weapon_heavyshotgun')]:        'Тяжёлый дробовик',
    [mp.joaat('weapon_dbshotgun')]:           'Двуствольный дробовик',
    [mp.joaat('weapon_autoshotgun')]:         'Автоматический дробовик',
    [mp.joaat('weapon_combatshotgun')]:       'Боевой дробовик',
    [mp.joaat('weapon_rpg')]:                 'РПГ',
    [mp.joaat('weapon_grenadelauncher')]:     'Гранатомёт',
    [mp.joaat('weapon_minigun')]:             'Миниган',
    [mp.joaat('weapon_hominglauncher')]:      'Самонаводящийся ракетомёт',
    [mp.joaat('weapon_compactlauncher')]:     'Компактный гранатомёт',
    [mp.joaat('weapon_grenade')]:             'Граната',
    [mp.joaat('weapon_bzgas')]:               'BZ Gas',
    [mp.joaat('weapon_smokegrenade')]:        'Дымовая граната',
    [mp.joaat('weapon_molotov')]:             'Молотов',
    [mp.joaat('weapon_stickybomb')]:          'Липкая бомба',
    [mp.joaat('weapon_proxmine')]:            'Мина-сюрприз',
    [mp.joaat('weapon_pipebomb')]:            'Труба-бомба',
    [mp.joaat('weapon_knife')]:               'Нож',
    [mp.joaat('weapon_knifefight')]:          'Нож',
    [mp.joaat('weapon_nightstick')]:          'Дубинка',
    [mp.joaat('weapon_hammer')]:              'Молоток',
    [mp.joaat('weapon_bat')]:                 'Бита',
    [mp.joaat('weapon_golfclub')]:            'Клюшка для гольфа',
    [mp.joaat('weapon_crowbar')]:             'Монтировка',
    [mp.joaat('weapon_bottle')]:              'Бутылка',
    [mp.joaat('weapon_dagger')]:              'Кинжал',
    [mp.joaat('weapon_hatchet')]:             'Топор',
    [mp.joaat('weapon_knuckle')]:             'Кастет',
    [mp.joaat('weapon_machete')]:             'Мачете',
    [mp.joaat('weapon_switchblade')]:         'Нож-бабочка',
    [mp.joaat('weapon_poolcue')]:             'Кий',
    [mp.joaat('weapon_flashlight')]:          'Фонарик',
    [mp.joaat('weapon_wrench')]:              'Гаечный ключ',
};

function getWeaponName(hash) {
    return WEAPON_NAMES[hash] || `Оружие #${hash}`;
}

const isPlayerInGreenZone = (entity) => {
    if (!entity || !entity.handle) return false;
    if (entity.getVariable('isGreenZone') === true) return true;
    if (!Array.isArray(global.greenZones) || !global.greenZones.length) return false;
    const pos = entity.position;
    if (!pos) return false;
    for (let i = 0; i < global.greenZones.length; i += 1) {
        const z = global.greenZones[i];
        if (!z) continue;
        const dx = Number(pos.x) - Number(z.x);
        const dy = Number(pos.y) - Number(z.y);
        const dz = Number(pos.z) - Number(z.z || pos.z);
        const distSq = dx * dx + dy * dy + dz * dz;
        const r = Number(z.radius) || 0;
        if (distSq <= r * r) return true;
    }
    return false;
};

function isPlayerDamageImmune(player) {
    if (!player || !mp.players.exists(player)) return false;
    if (GOD_MODE_PLAYERS.has(player.id)) return true;
    if (player.getVariable('isFlying') === true) return true;
    if (isPlayerInGreenZone(player)) return true;
    if (player.getVariable('spawnProtection') === true) return true;
    if (player.getVariable('Invincibility') === true) return true;
    return false;
}

function getConsumableResistFraction(player) {
    const hasMead = player.meadActive === true || player.getVariable('meadActive') === true;
    const hasSpank = player.spankActive === true || player.getVariable('spankActive') === true;
    if (hasMead && hasSpank) return 0.52;
    if (hasMead) return 0.4;
    if (hasSpank) return 0.2;
    return 0;
}

const MAX_MELEE_HIT_DAMAGE = 5;
const MAX_CLOSE_BUTTSTOCK_DAMAGE = 35;
const MELEE_WEAPON_HASHES = new Set([
    mp.joaat('weapon_unarmed'),
    mp.joaat('weapon_nightstick'),
    mp.joaat('weapon_bat'),
    mp.joaat('weapon_hammer'),
    mp.joaat('weapon_crowbar'),
    mp.joaat('weapon_golfclub'),
    mp.joaat('weapon_bottle'),
    mp.joaat('weapon_dagger'),
    mp.joaat('weapon_hatchet'),
    mp.joaat('weapon_knuckle'),
    mp.joaat('weapon_machete'),
    mp.joaat('weapon_flashlight'),
    mp.joaat('weapon_switchblade'),
    mp.joaat('weapon_poolcue'),
    mp.joaat('weapon_wrench'),
    mp.joaat('weapon_battleaxe'),
    mp.joaat('weapon_stone_hatchet')
]);

function getPlayerByRemoteId(remoteId) {
    if (remoteId == null || remoteId === '') return null;
    const id = typeof remoteId === 'number' ? remoteId : parseInt(remoteId, 10);
    if (Number.isNaN(id)) return null;
    let found = null;
    if (typeof mp.players.atRemoteId === 'function') {
        try {
            found = mp.players.atRemoteId(id);
        } catch (_e) {}
        if (found && found.call && Number(found.remoteId) === id) return found;
    }
    try {
        found = mp.players.at(id);
    } catch (_e) {}
    if (found && found.call && (Number(found.remoteId) === id || Number(found.id) === id)) return found;
    found = null;
    mp.players.forEach((p) => {
        if (p && p.call && Number(p.remoteId) === id) found = p;
    });
    return found;
}

mp.events.add('damage:customRegIncoming', (player) => {
    if (!player || !mp.players.exists(player)) return;
    player._customRegIncomingAt = Date.now();
});

mp.events.add('hitmarker:notify', (victim, shooterRemoteId, damage, isHead) => {
    try {
        if (!victim || !mp.players.exists(victim)) return;
        if (isPlayerDamageImmune(victim)) return;
        const shooterId = parseInt(shooterRemoteId, 10);
        if (!Number.isFinite(shooterId) || shooterId < 0) return;
        const shooter = getPlayerByRemoteId(shooterId);
        if (!shooter || !mp.players.exists(shooter) || shooter === victim) return;
        const dmg = Math.max(1, Math.round(Number(damage) || 0));
        victim._lastHitAttackerFromHitmarkerId = shooter.id;
        victim._lastHitAttackerFromHitmarkerAt = Date.now();
        victim.lastDamageBy = shooter;
        victim.lastDamageAt = Date.now();
        try { victim.setVariable('lastAttackerRemoteId', shooter.remoteId); } catch (_e) {}
        if (!global.lastDamageByVictim) global.lastDamageByVictim = new Map();
        global.lastDamageByVictim.set(victim.id, {
            attackerRemoteId: shooter.remoteId,
            at: Date.now()
        });
        if (dmg > 0) {
            recordPlayerDamageReceived(victim);
            victim.lastDamageTime = Date.now();
            // Статистика каптов: урон применяется на клиенте, и hitmarker:notify —
            // единственный серверный сигнал о попадании (server::PlayerDamage клиент
            // не вызывает), поэтому урон капта записываем именно здесь.
            mp.events.call('zacaptureRecordDamage', shooter, victim, dmg);
            mp.events.call('familyCaptRecordDamage', shooter, victim, dmg);
        }
        const markerTarget = victim.getVariable('static');
        if (markerTarget != null) {
            shooter.call('client::displayHitMarker', [markerTarget, !!isHead, dmg, false]);
        }
    } catch (e) {
        console.log('[DAMAGE] hitmarker:notify error:', e && e.message ? e.message : e);
    }
});

const playerKillHistory = new Map();

function trackKillForHeadshotAC(killer, isHeadshot) {
    if (!killer || !killer.handle) return;
    if (!playerKillHistory.has(killer.id)) playerKillHistory.set(killer.id, []);
    const history = playerKillHistory.get(killer.id);
    history.push({ isHeadshot, time: Date.now() });
    if (history.length > 10) history.shift();
    if (history.length >= 10 && history.every(k => k.isHeadshot)) {
        const suspectStatic = Number(killer.getVariable('static') || 0);
        mp.players.forEach(admin => {
            if (Number(admin.getVariable('adminLevel') || admin.data?.adminLevel || 0) >= 1) {
                admin.call('chat:push', [`!{#ff0000}ПОДОЗРИТЕЛЬНАЯ СТРЕЛЬБА ИГРОКА #${suspectStatic || killer.id}`]);
            }
        });
        history.length = 0;
    }
}

mp.events.add('playerDamage', (player, healthLoss, armorLoss, attacker, weaponHash) => {
    try {
        if (!player || !mp.players.exists(player)) return;
        if (player.health <= 0) return;

        if (attacker && mp.players.exists(attacker) && attacker.getVariable('spawnProtection') === true) {
            return;
        }

        if (isPlayerDamageImmune(player)) {
            const hl = Number(healthLoss) || 0;
            const al = Number(armorLoss) || 0;
            if (hl > 0 || al > 0) {
                setTimeout(() => {
                    try {
                        if (!player || !mp.players.exists(player) || player.health <= 0) return;
                        if (!isPlayerDamageImmune(player)) return;
                        if (hl > 0) player.health = Math.min(100, player.health + hl);
                        if (al > 0) player.armour = Math.min(100, (Number(player.armour) || 0) + al);
                    } catch (_e) {}
                }, 0);
            }
            return;
        }

        const hl = Number(healthLoss) || 0;
        const al = Number(armorLoss) || 0;

        if (hl > MAX_MELEE_HIT_DAMAGE && MELEE_WEAPON_HASHES.has(Number(weaponHash))) {
            const restoreHp = hl - MAX_MELEE_HIT_DAMAGE;
            setTimeout(() => {
                if (player && player.health > 0) {
                    player.health = Math.min(100, player.health + restoreHp);
                }
            }, 25);
        }

        if (
            attacker &&
            mp.players.exists(attacker) &&
            hl > MAX_CLOSE_BUTTSTOCK_DAMAGE &&
            hl >= 50 &&
            !MELEE_WEAPON_HASHES.has(Number(weaponHash))
        ) {
            const dist = attacker.dist(player.position);
            if (dist <= 2.8) {
                const restoreHp = hl - MAX_CLOSE_BUTTSTOCK_DAMAGE;
                setTimeout(() => {
                    if (player && player.health > 0) {
                        player.health = Math.min(100, player.health + restoreHp);
                    }
                }, 25);
            }
        }

        const customRegHandled =
            player._customRegIncomingAt &&
            Date.now() - player._customRegIncomingAt < 350;
        const resistFrac = getConsumableResistFraction(player);
        if (resistFrac > 0 && hl > 0 && !customRegHandled) {
            const restored = Math.max(1, Math.round(hl * resistFrac));
            setTimeout(() => {
                if (player && player.health > 0) {
                    player.health = Math.min(100, player.health + restored);
                }
            }, 50);
        }

        if (hl > 0 || al > 0) {
            player.lastDamageTime = Date.now();
            recordPlayerDamageReceived(player);
        }

        if (player.health <= 0 && !player.getVariable('isDead') && !isPlayerDamageImmune(player)) {
            setTimeout(() => {
                try {
                    if (!player || !mp.players.exists(player)) return;
                    if (player.getVariable('isDead')) return;
                    if (isPlayerDamageImmune(player)) return;
                    if (player.health > 0) return;
                    player.health = 0;
                    player.armour = 0;
                } catch (_e) {}
            }, 0);
        }
    } catch (e) {
        console.log('[DAMAGE] playerDamage error:', e && e.message ? e.message : e);
    }
});
mp.events.add('playerDeath', (player, reason, killer) => {
    if (!player || !mp.players.exists(player)) return;
    if (GOD_MODE_PLAYERS.has(player.id)) {
        const _pos = player.position;
        setTimeout(() => {
            try {
                if (!player || !mp.players.exists(player)) return;
                player.spawn(_pos || new mp.Vector3(0, 0, 72));
                player.health = 200;
            } catch (e) {}
        }, 0);
        return;
    }
    const weaponHash = player.weapon;
    if (weaponHash && weaponHash !== UNARMED_HASH && weaponHash !== 0) {
        const weaponName = getWeaponName(weaponHash);
        setTimeout(() => {
            if (player && player.handle) {
                player.call('notify:show', ['info', 'Оружие', `С вас выпало оружие ${weaponName}`]);
            }
        }, 300);
    }
    if (killer && killer.handle && killer.id !== player.id) {
        trackKillForHeadshotAC(killer, (player.lastHitBodyPart === HEAD_BODY_PART));
    }
});
global.isInCombat = (player) => {
    if (!player.lastDamageTime) return false;
    return (Date.now() - player.lastDamageTime) < 3000;
};

mp.events.add('playerQuit', (player) => {
    GOD_MODE_PLAYERS.delete(player.id);
    playerKillHistory.delete(player.id);
});
