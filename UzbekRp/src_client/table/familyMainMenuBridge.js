const rpcOk = (data) => ({ error: false, data });
const rpcErr = (text) => ({ error: true, errorText: String(text || 'Ошибка') });

function registerFamilyMainRpc(name, handler) {
    try {
        if (!global.rpc || typeof global.rpc.register !== 'function') return;
        global.rpc.register(name, async (...args) => {
            try {
                return await handler(...args);
            } catch (e) {
                return rpcErr(e);
            }
        });
    } catch (e) {}
}

registerFamilyMainRpc('server_playerFamily_inviteMember', async (name) => {
    mp.events.callRemote('server.org.main.invitePlayer', String(name || ''));
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_unInviteMember', async (uuid) => {
    mp.events.callRemote('server.org.main.deletePlayer', parseInt(uuid, 10) || 0);
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_leave', async () => {
    mp.events.callRemote('server.org.main.leave');
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_createNewGroup', async (name) => {
    mp.events.callRemote('server_playerFamily_createNewGroup', String(name || 'Группа'));
    // Real rank id comes from client.familyMainMenu.refresh → openMainMenu payload.
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_editGroup', async (payload) => {
    const arr = Array.isArray(payload) ? payload : [];
    if (arr.length < 5) return rpcErr('Неверные данные');
    mp.events.callRemote(
        'server_playerFamily_editGroupData',
        parseInt(arr[0], 10) || 0,
        String(arr[1] || ''),
        parseInt(arr[2], 10) || 0,
        parseInt(arr[3], 10) || 0,
        JSON.stringify(arr[4] || [])
    );
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_deleteGroup', async (id) => {
    mp.events.callRemote('server_playerFamily_deleteGroup', parseInt(id, 10) || 0);
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_editMemberGroups', async (payload) => {
    const arr = Array.isArray(payload) ? payload : [];
    if (arr.length < 2) return rpcErr('Неверные данные');
    const groupIds = (arr[1] || []).map((g) => (typeof g === 'object' ? g.id : g));
    mp.events.callRemote(
        'server_playerFamily_editMemberGroups',
        parseInt(arr[0], 10) || 0,
        JSON.stringify(groupIds)
    );
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_vehicleRespawn', async (id) => {
    mp.events.callRemote('server_playerFamily_vehicleRespawn', parseInt(id, 10) || 0);
    return rpcOk(null);
});

registerFamilyMainRpc('server_playerFamily_vehicleSell', async (id) => {
    mp.events.callRemote('server_playerFamily_vehicleSell', parseInt(id, 10) || 0);
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_changeVehicleSpawn', async (id) => {
    mp.events.callRemote('server_playerFamily_changeVehicleSpawn', parseInt(id, 10) || 0);
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_changeData', async (payload) => {
    mp.events.callRemote('server_playerFamily_changeVehicleData', JSON.stringify(payload || {}));
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_changeVehicleData', async (payload) => {
    mp.events.callRemote('server_playerFamily_changeVehicleData', typeof payload === 'string' ? payload : JSON.stringify(payload || {}));
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_office_toggleWarehouse', async (open) => {
    mp.events.callRemote('server_playerFamily_office_toggleWarehouse', !!open);
    return rpcOk(true);
});

registerFamilyMainRpc('server_playerFamily_house_toggleWarehouse', async (open) => {
    mp.events.callRemote('server_playerFamily_office_toggleWarehouse', !!open);
    return rpcOk(true);
});

mp.events.add('clientFunc_setWaypoint', (x, y) => {
    try {
        mp.game.ui.setNewWaypoint(parseFloat(x), parseFloat(y));
    } catch (e) {}
});

try {
    global.rpc.register('clientFunc_notifyError', (text) => {
        mp.events.call('notify', 1, 9, String(text || ''), 3000);
    });
    global.rpc.register('clientFunc_notifySuccess', (text) => {
        mp.events.call('notify', 2, 9, String(text || ''), 3000);
    });
} catch (e) {}

mp.events.add('clientFunc_notifyError', (text) => {
    mp.events.call('notify', 1, 9, String(text || ''), 3000);
});
mp.events.add('clientFunc_notifySuccess', (text) => {
    mp.events.call('notify', 2, 9, String(text || ''), 3000);
});

// CEF remote calls handled in lifehud/smartphoneBridge.js (__call_remote_event)
