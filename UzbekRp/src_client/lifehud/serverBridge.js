const lifeHudBridgeContext = {

    isOrg: false,

    membersByName: {},

};

const lifeHudCodeToAccessId = {
    invite: 8,
    uninvite: 9,
    changeRank: 7,
    warehouse: 6,
    news: 40,
};



function setBridgeOrgMode(isOrg) {

    lifeHudBridgeContext.isOrg = !!isOrg;

}



function serverPrefix() {

    return lifeHudBridgeContext.isOrg ? 'server.org.main.' : 'server.frac.main.';

}



function clientPrefix() {

    return lifeHudBridgeContext.isOrg ? 'client.org.main.' : 'client.frac.main.';

}



function refreshMembersCache() {

    lifeHudBridgeContext.membersByName = {};

    if (!global.lifeHudTableState || !global.lifeHudTableState.members) return;

    global.lifeHudTableState.members.forEach((m) => {

        const key = String(m.name || '').replace(/ /g, '_').toLowerCase();

        lifeHudBridgeContext.membersByName[key] = m;

    });

}



function findMemberUuid(name) {

    refreshMembersCache();

    const key = String(name || '').replace(/ /g, '_').toLowerCase();

    const member = lifeHudBridgeContext.membersByName[key];

    return member ? member.uuid : null;

}



function parseAtmWithdrawAmount(raw) {
    if (typeof raw === 'number' && !Number.isNaN(raw)) {
        return Math.floor(Math.abs(raw));
    }
    if (typeof raw === 'string') {
        const str = raw.replace(/\s/g, '').replace(/[^\d]/g, '');
        return Math.floor(Math.abs(Number(str) || 0));
    }
    if (Array.isArray(raw)) {
        return parseAtmWithdrawAmount(raw[0]);
    }
    if (raw && typeof raw === 'object') {
        if (raw.amount != null) return parseAtmWithdrawAmount(raw.amount);
        if (raw.value != null) return parseAtmWithdrawAmount(raw.value);
    }
    return 0;
}

function handleLifeHudServerBridge(event, args) {

    const a = Array.isArray(args) ? args : (args == null ? [] : [args]);

    if (String(event || '').indexOf('server_mazeBankArena') === 0) {
        if (typeof global.lifeHudArenaCallServer === 'function') {
            return global.lifeHudArenaCallServer(event, a);
        }
        return Promise.reject('Меню арены недоступно');
    }

    if (typeof global.handleLifeHudChatRemote === 'function') {
        const chatResult = global.handleLifeHudChatRemote(event, a);
        if (chatResult !== null) return chatResult;
    }

    switch (event) {

        case 'server_faction_news_ad_startEdit':
            mp.events.callRemote('server.factionNews.ad.start', Number(a[0]) || 0);
            return false;
        case 'server_faction_news_ad_doneEdit':
            mp.events.callRemote('server.factionNews.ad.done', Number(a[0]) || 0, String(a[1] || ''));
            return '';
        case 'server_faction_news_ad_cancelEdit':
            mp.events.callRemote('server.factionNews.ad.cancel', Number(a[0]) || 0);
            return 'ok';
        case 'server_faction_news_ad_remove':
            mp.events.callRemote('server.factionNews.ad.remove', Number(a[0]) || 0);
            return false;
        case 'server_faction_news_sendNews':
            mp.events.callRemote('server.factionNews.sendNews', String(a[0] || ''));
            return 'ok';
        case 'server_faction_news_afundCheck':
            mp.events.callRemote('server.factionNews.fundCheck', Number(a[0]) || 0, String(a[1] || ''), Number(a[2]) || 0);
            return 'ok';
        case 'server_faction_news_setBlip':
            mp.events.callRemote('server.factionNews.setBlip', Number(a[0]));
            return 'ok';
        case 'server_faction_news_manage_setPrice':
            mp.events.callRemote('server.factionNews.setPrice', Number(a[0]) || 0);
            return { error: 0, errorText: '' };
        case 'server_faction_news_manage_getTop':
            mp.events.callRemote('server.factionNews.getTop', Number(a[0]) || 0, Number(a[1]) || 0, Number(a[2]) || 0);
            return { error: 0, errorText: '', top: [] };

        case 'server_faction_manage_notify': {

            const text = String(a[0] || '');

            mp.events.callRemote(serverPrefix() + 'setSlogan', text);

            return 'ok';

        }

        case 'server_faction_manage_delete_notify': {

            const index = Number(a[0]) || 0;

            if (index <= 0) return 'Оповещение не найдено';

            mp.events.callRemote(serverPrefix() + 'deleteSlogan', index);

            return 'ok';

        }

        case 'server_faction_manage_member_subdivision': {
            const uuid = Number(a[0]) || 0;
            const text = String(a[1] || '').trim();
            if (!uuid) return 'Участник не найден';
            const info = global.lifeHudTableState ? global.lifeHudTableState.info : null;
            if (info && !info.isLeader && !info.setSubdivision) {
                return 'Нет доступа к назначению подразделений';
            }
            mp.events.callRemote(serverPrefix() + 'setMemberSubdivision', uuid, text);
            return 'ok';
        }

        case 'server_faction_manage_delete_news': {

            const page = Number(a[0]) || 0;

            if (page <= 0) return 'Новость не найдена';

            mp.events.callRemote(serverPrefix() + 'deleteBoard', page);

            return 'ok';

        }

        case 'server_faction_manage_new_news': {

            const title = String(a[0] || '');

            const text = String(a[1] || '');

            mp.events.callRemote(serverPrefix() + 'addBoard', title, text);

            return 'ok';

        }

        case 'server_faction_manage_members_rank': {

            const payload = a[0] || {};

            const uuid = Number(payload.uuid) > 0
                ? Number(payload.uuid)
                : findMemberUuid(payload.name);

            if (!uuid || uuid <= 0) return 'Участник не найден';

            let rank = Number(payload.rank || payload.rankN || 0);

            if (payload.mode === '+' || payload.mode === '-') {

                refreshMembersCache();

                const member = uuid > 0
                    ? global.lifeHudTableState.members.find((m) => m && m.uuid === uuid)
                    : lifeHudBridgeContext.membersByName[String(payload.name || '').replace(/ /g, '_').toLowerCase()];

                if (member) {

                    rank = Number(member.rank) || 0;

                    rank += payload.mode === '+' ? 1 : -1;

                }

            }

            if (!Number.isFinite(rank) || rank < 0) return 'Не удалось определить ранг';

            const self = global.lifeHudTableState ? global.lifeHudTableState.self : null;
            const info = global.lifeHudTableState ? global.lifeHudTableState.info : null;
            const isLeader = !!(info && info.isLeader);
            if (!isLeader && self && self.uuid != null) {
                const selfRank = Number(self.rank) || 0;
                const targetMember = global.lifeHudTableState.members
                    ? global.lifeHudTableState.members.find((m) => m && m.uuid === uuid)
                    : null;

                if (Number(self.uuid) === Number(uuid)) {
                    return 'Нельзя изменить собственный ранг';
                }
                if (targetMember && Number(targetMember.rank) >= selfRank) {
                    return 'Нельзя изменить ранг игрока с рангом выше или равным вашему';
                }
                if (rank >= selfRank) {
                    return 'Нельзя назначить ранг выше или равный вашему';
                }
            }

            mp.events.callRemote(serverPrefix() + 'updatePlayerRank', uuid, rank);

            return global.table.getRankName(rank) || 'ok';

        }

        case 'server_faction_manage_members_unInvite': {

            const arg = a[0];

            let uuid = null;

            if (typeof arg === 'number' && arg > 0) {
                uuid = arg;
            } else if (typeof arg === 'object' && arg && arg.uuid > 0) {
                uuid = Number(arg.uuid);
            } else {
                uuid = findMemberUuid(typeof arg === 'string' ? arg : (arg && arg.name));
            }

            if (!uuid || uuid <= 0) return { error: 'Участник не найден' };

            const self = global.lifeHudTableState ? global.lifeHudTableState.self : null;
            if (self && self.uuid != null) {
                if (Number(self.uuid) === Number(uuid)) {
                    return { error: 'Нельзя уволить себя' };
                }

                const targetMember = global.lifeHudTableState.members
                    ? global.lifeHudTableState.members.find((m) => m && m.uuid === uuid)
                    : null;

                if (targetMember && Number(targetMember.rank) >= Number(self.rank)) {
                    return { error: 'Нельзя уволить игрока с рангом выше или равным вашему' };
                }
            }

            mp.events.callRemote(serverPrefix() + 'deletePlayer', uuid);

            return { error: null, pending: true };

        }

        case 'server_faction_manage_warehouse_closeStatus': {
            const info = global.lifeHudTableState ? global.lifeHudTableState.info : null;
            if (lifeHudBridgeContext.isOrg) {
                if (info && !info.isLeader && !info.isAccessStock) {
                    return 'Нет доступа к управлению складом';
                }
                mp.events.callRemote(serverPrefix() + 'updateStock');
            } else {
                if (info && !info.isLeader && !info.isGunAccessStock) {
                    return 'Нет доступа к управлению складом';
                }
                mp.events.callRemote(serverPrefix() + 'updateGunStock');
            }
            return 'ok';
        }

        case 'server_faction_manage_rank_setPermission': {
            const rankIndex = Number(a[0]) || 0;
            const rankName = String(a[1] || '');
            const newPermissions = Array.isArray(a[2]) ? a[2].map(String) : [];
            const sortedRanks = (global.table && Array.isArray(global.table.ranksName))
                ? global.table.ranksName.slice().sort((x, y) => Number(x.id) - Number(y.id))
                : [];
            const rankRow = sortedRanks[rankIndex];
            const rankId = rankRow != null ? Number(rankRow.id) : (rankIndex + 1);
            const state = global.lifeHudTableState || {};
            const oldPermissions = (state.rankAccessById && state.rankAccessById[rankId]) || [];
            const allAccessIds = Array.isArray(state.defaultAccess) ? state.defaultAccess : [];
            const delta = {};

            const normalizePermissionCode = (code) => {
                const raw = String(code || '');
                if (/^\d+$/.test(raw)) return raw;
                const mapped = lifeHudCodeToAccessId[raw];
                return mapped != null ? String(mapped) : raw;
            };

            const normalizedNew = newPermissions.map(normalizePermissionCode);
            const normalizedOld = oldPermissions.map(normalizePermissionCode);

            // War opt-in IDs (IsWar=61, FamilyZoneAttack=69) are excluded from
            // defaultAccess intentionally but must still be saveable via role editor.
            const WAR_OPT_IN_CODES = ['61', '69'];
            const permissionUniverse = allAccessIds.length
                ? [...new Set([...allAccessIds.map((id) => String(id)), ...WAR_OPT_IN_CODES])]
                : Array.from(new Set(normalizedOld.concat(normalizedNew)));

            permissionUniverse.forEach((code) => {
                const had = normalizedOld.includes(code);
                const has = normalizedNew.includes(code);
                if (had !== has) {
                    const accessId = Number(code);
                    if (accessId > 0) delta[accessId] = has ? 0 : 1;
                }
            });

            if (Object.keys(delta).length) {
                mp.events.callRemote(serverPrefix() + 'updateRankAccess', rankId, JSON.stringify(delta));
            }
            const currentName = rankRow != null ? String(rankRow.name || '') : '';
            if (rankName && rankName !== currentName) {
                mp.events.callRemote(serverPrefix() + 'updateRankName', rankId, rankName);
            }
            if (state.rankAccessById) {
                state.rankAccessById[rankId] = normalizedNew.slice();
            }
            return 'ok';
        }

        case 'server_faction_manage_vehicle_setRank': {
            // FracMenu: plate string; OrgMenu: 1-based list id
            const newRank = Number(a[1] || 0);
            const vehicles = global.lifeHudTableState ? global.lifeHudTableState.vehicles : [];
            let number = '';
            if (typeof a[0] === 'string' && a[0]) {
                number = a[0];
            } else {
                const veh = vehicles[Number(a[0] || 0) - 1];
                if (!veh || !veh.number) throw new Error('Транспорт не найден');
                number = veh.number;
            }
            mp.events.callRemote(serverPrefix() + 'updateVehicleRank', number, newRank);
            return (global.table && global.table.getRankName ? global.table.getRankName(newRank) : '') || 'ok';
        }

        case 'server_faction_manage_vehicle_spawn': {

            const vehId = Number(a[0] || 0);

            const vehicles = global.lifeHudTableState ? global.lifeHudTableState.vehicles : [];

            const veh = vehicles[vehId - 1];

            if (!veh || !veh.number) throw new Error('Транспорт не найден');

            mp.events.callRemote(serverPrefix() + 'gps', veh.number);

            return 'ok';

        }

        case 'server_faction_manage_editOrCreateWeaponSet': {
            const payload = a[0] || {};
            mp.events.callRemote(serverPrefix() + 'editOrCreateWeaponSet', JSON.stringify(payload));
            return 'ok';
        }

        case 'server_faction_manage_deleteWeaponSet': {
            const index = Number(a[0] || 0);
            mp.events.callRemote(serverPrefix() + 'deleteWeaponSet', index);
            return 'ok';
        }

        case 'server_faction_manage_weaponSetEnable': {
            const enable = !!a[0];
            mp.events.callRemote(serverPrefix() + 'weaponSetEnable', enable);
            return 'ok';
        }

        case 'server_faction_acr_accept': {
            const id = Number(a[0]) || 0;
            if (id <= 0) return false;
            const checks = global.lifeHudTableState && global.lifeHudTableState.fundChecks;
            mp.events.callRemote('server.factionNews.fundCheck.resolve', id, true);
            if (Array.isArray(checks)) {
                global.lifeHudTableState.fundChecks = checks.filter((x) => Number(Array.isArray(x) ? x[0] : x.id) !== id);
            }
            return true;
        }

        case 'server_faction_acr_cancel': {
            const id = Number(a[0]) || 0;
            if (id <= 0) return false;
            const checks = global.lifeHudTableState && global.lifeHudTableState.fundChecks;
            mp.events.callRemote('server.factionNews.fundCheck.resolve', id, false);
            if (Array.isArray(checks)) {
                global.lifeHudTableState.fundChecks = checks.filter((x) => Number(Array.isArray(x) ? x[0] : x.id) !== id);
            }
            return true;
        }

        case 'server_vehicle_fuel':

            if (typeof global.handleGMenuAction === 'function') {
                global.handleGMenuAction('server_vehicle_fuel', {});
                return 'ok';
            }

            mp.events.callRemote('server.gmenu.openPetrol');
            return 'ok';

        case 'server_carTheft_crack': {
            let vehicle = global.entity;
            if ((!vehicle || vehicle.type !== 'vehicle') && global.__gmenuLastContext?.targetRemoteId != null) {
                vehicle = mp.vehicles.atRemoteId(Number(global.__gmenuLastContext.targetRemoteId));
            }
            if (vehicle && mp.vehicles.exists(vehicle)) {
                global.entity = vehicle;
                mp.events.callRemote('vehicleSelected', vehicle, 6);
                return true;
            }
            return false;
        }

        case 'server_atm_checkBank':
            return typeof global.lifeHudAtmBalance === 'function'
                ? global.lifeHudAtmBalance()
                : 0;

        case 'server_atm_withdraw': {
            const amount = parseAtmWithdrawAmount(a.length <= 1 ? a[0] : a);
            if (amount <= 0) {
                return { ok: false, error: translateText('Введите корректное значение.') };
            }
            if (typeof global.lifeHudAtmWithdrawRemote === 'function') {
                return global.lifeHudAtmWithdrawRemote(amount);
            }
            mp.events.callRemote('atmVal', amount);
            return { ok: true };
        }

        case 'server_business_buy': {
            const buyArgs = Array.isArray(a[0]) ? a[0] : a;
            const kind = String(buyArgs[0] || '');
            const kindMap = {
                hair: 'Hair',
                beard: 'Beard',
                chest: 'Body',
                eye: 'Eyes',
                lips: 'Lips',
                eyeb: 'Eyebrows',
                makeup: 'Makeup',
                blush: 'Palette',
            };
            const dictionary = kindMap[kind];
            if (!dictionary) return false;
            const payType = Number(buyArgs[1]) || 0;
            const id = Number(buyArgs[2]) || 0;
            const color = Number(buyArgs[3]) || 0;
            const colorHighlight = Number(buyArgs[4]) || 0;
            const opacityRaw = Number(buyArgs[5]);
            const opacity = Number.isFinite(opacityRaw) ? opacityRaw : 100;
            gm.events.call('client.barber.buy', dictionary, id, color, colorHighlight, opacity, payType);
            return true;
        }

        case 'server_realEstateAgency_getList':
        case 'server_realEstateAgency_getInfo':
        case 'server_realEstateAgency_buyContract':
        case 'server_realEstateAgency_sendSMSInfo': {
            if (typeof global.callLifeHudAgencyServerAsync !== 'function') {
                return Promise.reject('Агентство не готово');
            }
            return global.callLifeHudAgencyServerAsync(event, a.length <= 1 ? a[0] : a);
        }

        case 'server_apartment_toggleDoor':
        case 'server_apartment_toggleWarehouse':
        case 'server_apartment_change':
        case 'server_apartment_sellToGov':
        case 'server_apartment_startFurnitureMenu':
        case 'server_apartment_setObject':
        case 'server_apartment_removeObject':
        case 'server_apartment_sellObject': {
            mp.events.callRemote(event, ...(a.length ? a : []));
            return 'ok';
        }

        case 'server_house_toggleDoor':
        case 'server_house_toggleWarehouse':
        case 'server_house_startFurnitureMenu':
        case 'server_house_buyInterior':
        case 'server_house_tryCheckInterior':
        case 'server_house_sell':
        case 'server_house_removeGuest': {
            mp.events.callRemote(event, ...(a.length ? a : []));
            return 'ok';
        }

        default: {
            if (typeof global.handleBrowserServerBridge === 'function') {
                const browserResult = global.handleBrowserServerBridge(event, a.length <= 1 ? a[0] : a);
                if (browserResult !== null && browserResult !== undefined) {
                    return browserResult;
                }
            }
            return null;
        }

    }

}



if (global.rpc && typeof global.rpc.register === 'function') {

    global.rpc.register('lifehud.serverBridge', (event, args) => {

        try {
            if (Array.isArray(event) && typeof event[0] === 'string') {
                args = event.length > 1 ? event[1] : args;
                event = event[0];
            }

            return handleLifeHudServerBridge(event, args);

        } catch (e) {

            return String(e);

        }

    });

}



function onLifeHudServerRemote(event, ...args) {

    try {

        const result = handleLifeHudServerBridge(event, args.length === 1 && Array.isArray(args[0]) ? args[0] : args);

        if (result === null) {

            mp.events.callRemote(String(event), ...args);

        }

    } catch (e) {

        mp.events.callRemote('client_trycatch', 'lifehud/serverBridge', 'lifehud.serverRemote', e.toString());

    }

}

gm.events.add('lifehud.serverRemote', onLifeHudServerRemote);



function onLifeHudSetTableOrgMode(isOrg) {

    setBridgeOrgMode(isOrg);

}

gm.events.add('lifehud.setTableOrgMode', onLifeHudSetTableOrgMode);



function onLifeHudShopBuy(payload, payType) {
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : null;
        if (data && Number(data.itemId) > 0) {
            mp.events.callRemote('server.sm.shopItem', Number(data.itemId), Number(data.payType) || 0, Number(data.shopIndex));
            return;
        }
        mp.events.callRemote('server.sm.shop', Number(payload) || 0, Number(payType) || 0);
    } catch (e) {}
}

function onLifeHudShopClose() {
    if (typeof global.closeSM === 'function') global.closeSM();
    else global.menuClose();
}

gm.events.add('client.lifehud.shop.buy', onLifeHudShopBuy);

gm.events.add('client.lifehud.shop.close', onLifeHudShopClose);



let lifeHudInventorySyncTimer = null;

function scheduleLifeHudInventorySyncAfterAction() {
    if (!global.lifeHudInventoryOpen) return;
    if (lifeHudInventorySyncTimer) {
        clearTimeout(lifeHudInventorySyncTimer);
    }
    lifeHudInventorySyncTimer = setTimeout(() => {
        lifeHudInventorySyncTimer = null;
        global.lifeHudInventoryDragging = false;
    }, 150);
}

function bindLifeHudInventoryEvent(name, handler) {
    gm.events.add(name, handler);
}

bindLifeHudInventoryEvent('client.lifehud.inventory.close', () => {

    if (typeof global.closeLifeHudInventory === 'function') {

        global.closeLifeHudInventory();

    }

});

bindLifeHudInventoryEvent('client.lifehud.inventory.toput', (clothesKey) => {

    if (typeof global.lifeHudInventoryUnequipClothes === 'function') {

        global.lifeHudInventoryUnequipClothes(clothesKey);

    }

});

bindLifeHudInventoryEvent('client.lifehud.inventory.toputSlot', (arrayName, index) => {

    mp.events.callRemote('server.gamemenu.inventory.toput', String(arrayName), global.pInt(index));

});



global.lifeHudSetBridgeOrgMode = setBridgeOrgMode;


