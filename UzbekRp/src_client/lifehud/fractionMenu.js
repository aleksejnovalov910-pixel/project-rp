const lifeHudRankAllPermissions = [
    { code: 'invite', name: 'Принимать в организацию' },
    { code: 'uninvite', name: 'Исключать из организации' },
    { code: 'changeRank', name: 'Менять ранг участникам' },
    { code: 'warehouse', name: 'Управление складом' },
    { code: 'news', name: 'Публиковать новости' },
    { code: '60', name: 'Доступ к зонам семей' },
    { code: '61', name: 'Участие в войне семей' },
    { code: '69', name: 'Забитие войны' },
];

// IsWar (61) and FamilyZoneAttack (69) are kept out of org defaultAccess so they
// must be granted per-rank only. The table.getAccess iterator skips them (it only
// visits defaultAccess IDs), so we track them manually.
const WAR_OPT_IN_IDS = [61, 69];

const lifeHudAccessCodeMap = {
    Invite: 'invite',
    UnInvite: 'uninvite',
    SetRank: 'changeRank',
    OpenStock: 'warehouse',
    TableWall: 'news',
    FamilyZone: '60',
    IsWar: '61',
    FamilyZoneAttack: '69',
};

const lifeHudAccessIdToCode = {
    8: 'invite',
    9: 'uninvite',
    7: 'changeRank',
    6: 'warehouse',
    40: 'news',
    60: '60',
    61: '61',
    69: '69',
};

const lifeHudCodeToAccessId = {
    invite: 8,
    uninvite: 9,
    changeRank: 7,
    warehouse: 6,
    news: 40,
    60: 60,
    61: 61,
    69: 69,
};

let rankAccessLoadState = null;

// Build the full faction/organization permission list from the data the
// server already exposes (defaultAccess + localized names). Each permission
// uses the numeric access id (as a string) as its code so we can support the
// whole RankToAccess set instead of a hardcoded subset.
function buildRankAllPermissions() {
    const fallback = () => lifeHudTableState.isOrg
        ? lifeHudRankAllPermissions
        : lifeHudRankAllPermissions.filter((p) => !WAR_OPT_IN_IDS.includes(Number(p.code)));
    if (!global.table || typeof global.table.getAccess !== 'function' || !Array.isArray(global.table.defaultAccess)) {
        return fallback();
    }
    try {
        const all = global.table.getAccess([], []);
        const list = all
            .filter((item) => item && item.name)
            .map((item) => ({ code: String(item.id), name: item.name }));
        if (!list.length) return fallback();
        // War permissions are opt-in (not in defaultAccess) so getAccess skips them.
        // They exist ONLY in the organization menu — never offer them for factions.
        if (lifeHudTableState.isOrg) {
            for (const p of lifeHudRankAllPermissions) {
                if (WAR_OPT_IN_IDS.includes(Number(p.code)) && !list.some((x) => x.code === p.code)) {
                    list.push(p);
                }
            }
        }
        return list.filter((p) => lifeHudTableState.isOrg || !WAR_OPT_IN_IDS.includes(Number(p.code)));
    } catch (e) {
        return fallback();
    }
}

function mapServerAccessToLifeHudCodes(_access, _lock) {
    if (!global.table || typeof global.table.getAccess !== 'function') return [];
    const access = global.table.getAccess(_access, _lock);
    const codes = [];
    access.forEach((item) => {
        if (item.type !== 0) return;
        if (!item.name) return;
        const code = String(item.id);
        if (!codes.includes(code)) codes.push(code);
    });
    // War opt-in permissions are not in defaultAccess so getAccess never visits them.
    // Check the raw server access list directly (organization menu only).
    if (lifeHudTableState.isOrg) {
        let rawIds = [];
        try {
            rawIds = Array.isArray(_access) ? _access : (typeof _access === 'string' ? JSON.parse(_access) : []);
        } catch (e) {}
        for (const id of WAR_OPT_IN_IDS) {
            const code = String(id);
            if (rawIds.includes(id) && !codes.includes(code)) codes.push(code);
        }
    }
    return codes;
}

function loadNextRankAccessForLifeHud() {
    if (!rankAccessLoadState || !rankAccessLoadState.queue.length) {
        rankAccessLoadState = null;
        return;
    }
    rankAccessLoadState.currentId = rankAccessLoadState.queue.shift();
    mp.events.callRemote(rankAccessLoadState.serverName + 'rankAccessLoad', rankAccessLoadState.currentId);
}

function startBackgroundRankAccessLoading() {
    const info = lifeHudTableState.info || {};
    // Rank configuration is leader-only (server enforces the same in RankAccessLoad).
    const canLoadRankAccess = !!info.isLeader;
    if (!canLoadRankAccess) return;

    const rankCount = global.table && global.table.ranksName ? global.table.ranksName.length : 0;
    if (rankCount === 0) return;

    const sortedRankIds = global.table.ranksName
        .slice()
        .sort((a, b) => Number(a.id) - Number(b.id))
        .map((r) => Number(r.id));

    lifeHudTableState.rankAccessById = lifeHudTableState.rankAccessById || {};
    rankAccessLoadState = {
        serverName: lifeHudTableState.isOrg ? 'server.org.main.' : 'server.frac.main.',
        queue: sortedRankIds,
        currentId: null,
    };
    loadNextRankAccessForLifeHud();
}

function parseFactionAnnouncements(raw, isLeader) {
    if (!raw) return [];
    let list = raw;
    if (typeof list === 'string') {
        try {
            list = JSON.parse(list);
        } catch (e) {
            return [];
        }
    }
    if (!Array.isArray(list)) return [];

    return list.map((row) => {
        const index = Number(row[0]) || 0;
        const text = String(row[1] || '');
        const author = String(row[2] || '');
        const time = row[3];
        let date = '';
        if (time) {
            const d = new Date(time);
            if (!isNaN(d.getTime())) {
                date = formatBoardDate(d);
            }
        }
        return {
            index,
            text,
            author,
            date,
            canDelete: !!isLeader,
        };
    }).filter((item) => item.text.length > 0);
}

function buildSkeletonFactionPayload() {
    return {
        permissions: { isLeader: false, changeRank: false, setVehicleRank: false, unInvite: false },
        news: [],
        notifies: [],
        notify: { text: '', leader: '' },
        members: [],
        vehList: [],
        warehouseCloseStatus: false,
        bank: 0,
        rankPermissions: [],
        rankAllPermissions: lifeHudRankAllPermissions,
        rankNameList: [],
        acrList: [],
        weaponSetList: [],
        weaponForSetList: [],
        weaponSetEnable: false,
    };
}

function applyLifeHudWeaponSetsPayload(raw) {
    if (!raw) return;

    let data = raw;
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch (e) {
            return;
        }
    }

    lifeHudTableState.weaponSetList = Array.isArray(data.weaponSetList) ? data.weaponSetList : [];
    lifeHudTableState.weaponForSetList = Array.isArray(data.weaponForSetList) ? data.weaponForSetList : [];
    lifeHudTableState.weaponSetEnable = !!data.weaponSetEnable;
    lifeHudTableState.hasWeaponCraft = data.hasCraft !== false && lifeHudTableState.weaponForSetList.length > 0;

    if (isLifeHudFactionMenuActive() && lifeHudTableState.info) {
        pushFactionMenuToCef();
    }
}

function getOrganizationIdSafe() {
    if (global.organizationId > 0) return global.organizationId;
    try {
        const v = parseInt(global.localplayer.getVariable('organization'), 10) || 0;
        if (v > 0) {
            global.organizationId = v;
            mp.events.call('client.charStore.OrganizationID', v);
            return v;
        }
    } catch (e) {}
    return 0;
}

function startFractionMenuRadarKeepAlive() {
    global.lifeHudFractionMenuOpen = true;
    if (global.showhud === false) return;
    mp.game.ui.displayRadar(true);
    if (global._fractionMenuRadarKeepAlive) return;
    global._fractionMenuRadarKeepAlive = setInterval(() => {
        if (!global.lifeHudFractionMenuOpen) {
            clearInterval(global._fractionMenuRadarKeepAlive);
            global._fractionMenuRadarKeepAlive = null;
            return;
        }
        if (global.showhud !== false) {
            mp.game.ui.displayRadar(true);
        }
    }, 500);
}

function stopFractionMenuRadarKeepAlive() {
    global.lifeHudFractionMenuOpen = false;
    if (global._fractionMenuRadarKeepAlive) {
        clearInterval(global._fractionMenuRadarKeepAlive);
        global._fractionMenuRadarKeepAlive = null;
    }
}

function openFactionMenuShell(isOrg) {
    const menu = isOrg ? 'organization' : 'faction';

    if (typeof global.lifeHudSetBridgeOrgMode === 'function') {
        global.lifeHudSetBridgeOrgMode(isOrg);
    }

    try {
        mp.gui.emmit('window.lifeHudCloseEmbeddedMenus && window.lifeHudCloseEmbeddedMenus()');
    } catch (e) {}

    startFractionMenuRadarKeepAlive();

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu(menu, buildSkeletonFactionPayload());
    }
}

function resetFractionMenuLoadStages() {
    lifeHudTableState.loadStage = {
        info: false,
        members: false,
        vehicles: false,
    };
}

function canFinishFractionMenuLoad() {
    const stage = lifeHudTableState.loadStage || {};
    return !!(lifeHudTableState.info && stage.info && stage.members);
}

function isLifeHudFactionMenuActive() {
    return typeof global.isLifeHudEmbeddedMenuOpen === 'function' && global.isLifeHudEmbeddedMenuOpen();
}

function pushFactionMenuToCef() {
    if (!lifeHudTableState.info) return;
    if (lifeHudTableState.closing) return;

    const menu = lifeHudTableState.isOrg ? 'organization' : 'faction';
    const payload = buildLifeHudFactionPayload();

    if (typeof global.lifeHudSetBridgeOrgMode === 'function') {
        global.lifeHudSetBridgeOrgMode(lifeHudTableState.isOrg);
    }

    if (isLifeHudFactionMenuActive() && typeof global.lifeHudPushMenuData === 'function') {
        global.lifeHudPushMenuData(menu, payload);
        return;
    }

    if (typeof global.lifeHudOpenMenu === 'function') {
        global.lifeHudOpenMenu(menu, payload);
    }
}

function tryFinishFractionMenuLoad() {
    if (!canFinishFractionMenuLoad()) return;

    if (lifeHudTableState.pending === 'loading') {
        finishFractionMenuDataLoad();
        return;
    }

    if (isLifeHudFactionMenuActive()) {
        pushFactionMenuToCef();
    }
}

function finishFractionMenuDataLoad() {
    if (lifeHudTableState.pending !== 'loading') return;
    if (!canFinishFractionMenuLoad()) return;

    clearFractionMenuLoadTimer();
    pushFactionMenuToCef();
    lifeHudTableState.pending = null;
    startBackgroundRankAccessLoading();
}

function onLifeHudRankAccessInit(_access, _lock) {
    if (!rankAccessLoadState) return;
    const rankId = rankAccessLoadState.currentId;
    if (!rankId) return;

    try {
        lifeHudTableState.rankAccessById[rankId] = mapServerAccessToLifeHudCodes(_access, _lock);
    } catch (e) {
        lifeHudTableState.rankAccessById[rankId] = [];
    }

    loadNextRankAccessForLifeHud();

    if (!rankAccessLoadState || !rankAccessLoadState.queue.length) {
        if (isLifeHudFactionMenuActive() && lifeHudTableState.info) {
            pushFactionMenuToCef();
        }
    }
}

let fractionMenuLoadTimer = null;

function clearFractionMenuLoadTimer() {
    if (fractionMenuLoadTimer) {
        clearTimeout(fractionMenuLoadTimer);
        fractionMenuLoadTimer = null;
    }
}

function abortLifeHudFractionMenuLoad() {
    clearFractionMenuLoadTimer();
    lifeHudTableState.pending = null;
    lifeHudTableState.closing = true;
    boardLoadState = null;
    rankAccessLoadState = null;
    stopFractionMenuRadarKeepAlive();
}

function scheduleFractionMenuLoadTimeout() {
    clearFractionMenuLoadTimer();
    fractionMenuLoadTimer = setTimeout(() => {
        fractionMenuLoadTimer = null;
        if (lifeHudTableState.pending !== 'loading') return;

        if (canFinishFractionMenuLoad()) {
            finishFractionMenuDataLoad();
            return;
        }

        lifeHudTableState.pending = null;
        if (typeof global.menuClose === 'function') global.menuClose();
        mp.events.call('notify', 4, 9, translateText('Не удалось загрузить меню фракции'), 5000);
    }, 15000);
}

const lifeHudTableState = {
    pending: null,
    closing: false,
    isOrg: false,
    info: null,
    leader: null,
    self: null,
    stats: null,
    board: [],
    boardPages: {},
    boardCount: 0,
    members: [],
    vehicles: [],
    isVehicleUpdateRank: false,
    ranksName: [],
    defaultAccess: [],
    rankAccessById: {},
    weaponSetList: [],
    weaponForSetList: [],
    weaponSetEnable: false,
    hasWeaponCraft: false,
    fundChecks: [],
    loadStage: {
        info: false,
        members: false,
        vehicles: false,
    },
};

let boardLoadState = null;

function rebuildBoardFromPages() {
    const pages = lifeHudTableState.boardPages || {};

    lifeHudTableState.board = Object.keys(pages)
        .map((page) => pages[page])
        .filter((board) => board && (board.title != null || board.text != null))
        .sort((a, b) => (Number(a.page) || 0) - (Number(b.page) || 0));
}

function pushBoardUpdateIfReady() {
    if (lifeHudTableState.pending === 'loading') return;
    if (!isLifeHudFactionMenuActive() || !lifeHudTableState.info) return;
    pushFactionMenuToCef();
}

function loadNextBoardPage() {
    if (!boardLoadState || !boardLoadState.queue.length) {
        boardLoadState = null;
        rebuildBoardFromPages();
        pushBoardUpdateIfReady();
        return;
    }

    const page = boardLoadState.queue.shift();
    mp.events.callRemote(boardLoadState.serverName + 'getBoard', page);
}

function startBoardLoading(serverName) {
    const count = Number(lifeHudTableState.boardCount) || 0;

    lifeHudTableState.boardPages = {};

    if (count <= 0) {
        boardLoadState = null;
        lifeHudTableState.board = [];
        pushBoardUpdateIfReady();
        return;
    }

    boardLoadState = {
        serverName: serverName,
        queue: Array.from({ length: count }, (_, i) => i + 1),
    };

    loadNextBoardPage();
}

function pad(n) {
    return n < 10 ? '0' + n : String(n);
}

function formatBoardDate(value) {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Anything before 2005 is treated as "no real date" (covers DateTime.MinValue /
// "0001-01-01" coming from the server, which otherwise rendered as year 1/1970).
const MIN_VALID_UNIX = 1104537600; // 2005-01-01

function toUnixSeconds(value) {
    if (value == null || value === '') return 0;
    if (typeof value === 'number') {
        if (!value) return 0;
        const sec = value > 1e12 ? Math.floor(value / 1000) : Math.floor(value);
        return sec < MIN_VALID_UNIX ? 0 : sec;
    }
    const time = new Date(value).getTime();
    if (isNaN(time)) return 0;
    const sec = Math.floor(time / 1000);
    return sec < MIN_VALID_UNIX ? 0 : sec;
}

function formatMemberRow(member) {
    let ts = toUnixSeconds(member.lastLoginDate);
    if (!ts) ts = toUnixSeconds(member.date);
    if (!ts) ts = Math.floor(Date.now() / 1000);
    const name = String(member.name || '').replace(/ /g, '_');
    let rankId = Number(member.rank);
    if (isNaN(rankId) || rankId < 0) rankId = 0;
    const rankN = rankId > 0 ? rankId : 0;
    let rankName = member.rankName || '';
    if (!rankName && global.table && typeof global.table.getRankName === 'function') {
        rankName = global.table.getRankName(rankId) || '';
    }
    const uuid = (member.uuid != null) ? member.uuid : -1;
    const subdivision = String(member.subdivision || '').trim();
    return [name, !!member.isOnline, rankN, Number(ts) || 0, rankName, uuid, subdivision];
}

function getMembersForLifeHudPayload() {
    const list = Array.isArray(lifeHudTableState.members) ? lifeHudTableState.members.slice() : [];
    const leader = lifeHudTableState.leader;
    if (leader && Number(leader.uuid) > 0) {
        const hasLeader = list.some((m) => m && m.uuid === leader.uuid);
        if (!hasLeader) list.unshift(leader);
    }
    return list.map(formatMemberRow);
}

function getSortedRankRows() {
    if (!global.table || !Array.isArray(global.table.ranksName))
        return [];
    return global.table.ranksName.slice().sort((a, b) => Number(a.id) - Number(b.id));
}

function buildLifeHudFactionPayload() {
    const info = lifeHudTableState.info || {};

    const sortedRanks = getSortedRankRows();
    const rankNameList = sortedRanks.length
        ? sortedRanks.map((r) => r.name)
        : (lifeHudTableState.ranksName || []).map((r) => (typeof r === 'string' ? r : r.name));

    const selfUuid = (lifeHudTableState.self && lifeHudTableState.self.uuid != null)
        ? Number(lifeHudTableState.self.uuid)
        : null;
    // Matches the server rule in Board.Delete: author can delete own news,
    // anyone with EditAllTabletWall can delete any news.
    const canManageAllNews = !!info.editAllTabletWall;

    const news = (lifeHudTableState.board || []).slice(0, 50).map((row) => {
        const author = (row.uuid != null) ? Number(row.uuid) : null;
        const own = selfUuid != null && author != null && author === selfUuid;
        return {
            title: row.title || row.name || 'Новость',
            text: row.text || '',
            date: formatBoardDate(row.time || row.date || ''),
            page: Number(row.page) || 0,
            author,
            authorName: row.name || '',
            own,
            canDelete: own || canManageAllNews,
        };
    });

    const leaderName = lifeHudTableState.leader
        ? String(lifeHudTableState.leader.name || '').replace(/ /g, ' ')
        : '';

    const notifies = parseFactionAnnouncements(info.announcements, !!info.isLeader);
    const latestNotify = notifies.length ? notifies[0] : null;

    return {
        permissions: {
            isLeader: !!info.isLeader,
            changeRank: !!(info.setRank || info.isLeader),
            setVehicleRank: !!(lifeHudTableState.isVehicleUpdateRank || info.isLeader),
            unInvite: !!(info.unInvite || info.isLeader),
            canEditSubdivision: !!(info.setSubdivision || info.isLeader),
            manageWarehouse: !!(info.isAccessStock || info.isGunAccessStock || info.isLeader),
            tableWall: !!(info.tableWall || info.isLeader),
        },
        news,
        notifies,
        notify: {
            text: latestNotify ? latestNotify.text : (info.slogan || ''),
            leader: latestNotify ? latestNotify.author : leaderName,
        },
        members: getMembersForLifeHudPayload(),
        vehList: (lifeHudTableState.vehicles || []).map((v, i) => ({
            id: i + 1,
            number: v.number || '',
            rank: v.rank || 1,
            rankName: v.rankName || (global.table && global.table.getRankName ? global.table.getRankName(v.rank) : '') || '',
            pos: [0, 0, 0],
        })),
        warehouseCloseStatus: lifeHudTableState.isOrg ? !info.isStock : !info.isGunStock,
        bank: Number((lifeHudTableState.stats && lifeHudTableState.stats.money) || info.money || 0) || 0,
        rankPermissions: sortedRanks.length
            ? sortedRanks.map((r) => {
                const rankId = Number(r.id);
                const stored = lifeHudTableState.rankAccessById[rankId];
                return Array.isArray(stored) ? stored.slice() : [];
            })
            : rankNameList.map((_, i) => {
                const rankId = i + 1;
                const stored = lifeHudTableState.rankAccessById[rankId];
                return Array.isArray(stored) ? stored.slice() : [];
            }),
        rankAllPermissions: buildRankAllPermissions(),
        rankNameList,
        // The faction menu copied from the dump consumes ACR rows as positional
        // arrays. Keep rich objects in state for request-type routing.
        acrList: (lifeHudTableState.fundChecks || []).map((row) => Array.isArray(row) ? row : [
            row.id,
            row.name,
            row.desc,
            row.creator,
            row.date,
        ]),
        weaponSetList: lifeHudTableState.weaponSetList || [],
        weaponForSetList: lifeHudTableState.weaponForSetList || [],
        weaponSetEnable: !!lifeHudTableState.weaponSetEnable,
    };
}

function tryOpenPendingLifeHudMenu() {
    tryFinishFractionMenuLoad();
}

function requestLifeHudFractionMenu(isOrg) {
    if (!isOrg && (!global.fractionId || global.fractionId === 0)) return;
    if (isOrg && getOrganizationIdSafe() <= 0) return;

    if (global.menuCheck && global.menuCheck()) {
        if (typeof global.awaitMenuCheck === 'function') {
            global.awaitMenuCheck().then(() => requestLifeHudFractionMenu(isOrg));
        }
        return;
    }

    lifeHudTableState.pending = 'loading';
    lifeHudTableState.closing = false;
    lifeHudTableState.isOrg = !!isOrg;
    lifeHudTableState.info = null;
    lifeHudTableState.leader = null;
    lifeHudTableState.self = null;
    lifeHudTableState.stats = null;
    lifeHudTableState.board = [];
    lifeHudTableState.boardPages = {};
    lifeHudTableState.boardCount = 0;
    boardLoadState = null;
    lifeHudTableState.members = [];
    lifeHudTableState.vehicles = [];
    lifeHudTableState.isVehicleUpdateRank = false;
    lifeHudTableState.rankAccessById = {};
    lifeHudTableState.weaponSetList = [];
    lifeHudTableState.weaponForSetList = [];
    lifeHudTableState.weaponSetEnable = false;
    lifeHudTableState.hasWeaponCraft = false;
    lifeHudTableState.fundChecks = [];
    resetFractionMenuLoadStages();

    openFactionMenuShell(!!isOrg);
    scheduleFractionMenuLoadTimeout();

    const serverName = isOrg ? 'server.org.main.' : 'server.frac.main.';
    mp.events.callRemote(serverName + 'mainLoad');
    if (!isOrg && Number(global.fractionId) === 15 && global.isLeader) {
        mp.events.callRemote('server.factionNews.fundChecks');
    }
}

function hookTableEvents(prefix, serverName) {
    const isRelevantTableEvent = () => {
        const expectsOrg = lifeHudTableState.isOrg;
        const expectsServer = expectsOrg ? 'server.org.main.' : 'server.frac.main.';

        if (lifeHudTableState.pending === 'loading') {
            return serverName === expectsServer;
        }

        if (!isLifeHudFactionMenuActive()) return false;

        const activeMenu = typeof global.lifeHudActiveMenu === 'function'
            ? global.lifeHudActiveMenu()
            : null;
        const expectedMenu = expectsOrg ? 'organization' : 'faction';
        return activeMenu === expectedMenu;
    };

    const onMainInit = (_leaderData, _membersOnlineStats, _stats, _info, _board, _ranksName, _defaultAccess) => {
        if (!isRelevantTableEvent()) return;
        if (!global.table) return;

        try {
            if (_ranksName && global.table && typeof global.table.setRanksName === 'function') {
                global.table.setRanksName(_ranksName);
                lifeHudTableState.ranksName = global.table.ranksName || [];
            }

            if (_defaultAccess && global.table && typeof global.table.setDefaultAccess === 'function') {
                global.table.setDefaultAccess(_defaultAccess);
                lifeHudTableState.defaultAccess = global.table.defaultAccess || [];
            }

            lifeHudTableState.leader = global.table.getMember(_leaderData);
            lifeHudTableState.info = global.table.getInfo(_info);
            if (!lifeHudTableState.isOrg && Number(global.fractionId) === 15 && lifeHudTableState.info.isLeader) {
                mp.events.callRemote('server.factionNews.fundChecks');
            }

            if (typeof global.table.getStats === 'function') {
                try {
                    lifeHudTableState.stats = global.table.getStats(_stats);
                } catch (e) {
                    lifeHudTableState.stats = null;
                }
            }

            lifeHudTableState.board = [];
            lifeHudTableState.boardPages = {};
            boardLoadState = null;
            try {
                const firstBoard = global.table.getBoard(_board);
                lifeHudTableState.boardCount = Number(firstBoard.count) || 0;
            } catch (e) {
                lifeHudTableState.boardCount = 0;
            }

            lifeHudTableState.loadStage.info = true;

            startBoardLoading(serverName);

            if (lifeHudTableState.pending === 'loading') {
                mp.events.callRemote(serverName + 'membersLoad');
            }
        } catch (e) {
            lifeHudTableState.pending = null;
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'mainInit', e.toString());
        }
    };

    const onMembers = (_member, _members) => {
        if (!isRelevantTableEvent()) return;
        if (!global.table) return;

        try {
            lifeHudTableState.self = global.table.getMember(_member);
            lifeHudTableState.members = global.table.getMembers(_members);
            lifeHudTableState.loadStage.members = true;

            if (lifeHudTableState.pending === 'loading' && !lifeHudTableState.loadStage.vehicles) {
                mp.events.callRemote(serverName + 'vehiclesLoad');
            }

            tryFinishFractionMenuLoad();

            if (lifeHudTableState.pending !== 'loading' && isLifeHudFactionMenuActive()) {
                pushFactionMenuToCef();
            }
        } catch (e) {
            lifeHudTableState.pending = null;
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'members', e.toString());
        }
    };

    const onVehicles = (_isVehicleUpdateRank, _vehicles) => {
        if (!isRelevantTableEvent()) return;
        if (!global.table) return;

        try {
            lifeHudTableState.isVehicleUpdateRank = !!_isVehicleUpdateRank;
            lifeHudTableState.vehicles = global.table.getVehicles(_vehicles);
            lifeHudTableState.loadStage.vehicles = true;
            tryFinishFractionMenuLoad();
        } catch (e) {
            lifeHudTableState.pending = null;
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'vehicles', e.toString());
        }
    };

    const onSetBoard = (_board) => {
        if (!isRelevantTableEvent()) return;
        if (!global.table) return;

        try {
            const entry = global.table.getBoard(_board);
            lifeHudTableState.boardCount = Number(entry.count) || 0;

            if (boardLoadState) {
                if (entry.title != null || entry.text != null) {
                    lifeHudTableState.boardPages[entry.page] = entry;
                }
                loadNextBoardPage();
                return;
            }

            if (entry.title != null || entry.text != null) {
                lifeHudTableState.boardPages[entry.page] = entry;
                lifeHudTableState.boardCount = Number(entry.count) || lifeHudTableState.boardCount;
                rebuildBoardFromPages();
                pushBoardUpdateIfReady();
                return;
            }

            startBoardLoading(serverName);
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'setBoard', e.toString());
        }
    };

    // The server sends a single updated member after any rank/department change
    // (including rejected attempts, where the unchanged member is sent back).
    // Re-syncing here keeps the CEF in lockstep with the server, so trying to
    // promote/demote yourself or a higher-ranked member never shows a fake change.
    const onUpdateMember = (_member) => {
        if (!isLifeHudFactionMenuActive()) return;
        if (!global.table) return;

        try {
            const updated = global.table.getMember(_member);
            if (!updated || updated.uuid == null) return;

            const list = Array.isArray(lifeHudTableState.members) ? lifeHudTableState.members : [];
            const idx = list.findIndex((m) => m && m.uuid === updated.uuid);
            if (idx >= 0) list[idx] = updated;
            else list.push(updated);
            lifeHudTableState.members = list;

            if (lifeHudTableState.leader && lifeHudTableState.leader.uuid === updated.uuid) {
                lifeHudTableState.leader = updated;
            }
            if (lifeHudTableState.self && lifeHudTableState.self.uuid === updated.uuid) {
                lifeHudTableState.self = updated;
            }

            pushFactionMenuToCef();
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'updateMember', e.toString());
        }
    };

    const onSetRanks = (_ranksName) => {
        if (!isRelevantTableEvent()) return;
        if (!global.table) return;

        try {
            global.table.setRanksName(_ranksName);
            lifeHudTableState.ranksName = global.table.ranksName || [];
            if (isLifeHudFactionMenuActive() && lifeHudTableState.info) {
                pushFactionMenuToCef();
            }
        } catch (e) {
            mp.events.callRemote('client_trycatch', 'lifehud/fractionMenu', 'setRanks', e.toString());
        }
    };

    const onIsStock = (value) => {
        if (!lifeHudTableState.info) return;
        lifeHudTableState.info.isStock = value;
        if (lifeHudTableState.isOrg && isLifeHudFactionMenuActive()) {
            pushFactionMenuToCef();
        }
    };

    const onIsGunStock = (value) => {
        if (!lifeHudTableState.info) return;
        lifeHudTableState.info.isGunStock = value;
        if (!lifeHudTableState.isOrg && isLifeHudFactionMenuActive()) {
            pushFactionMenuToCef();
        }
    };

    gm.events.add(prefix + 'mainInit', onMainInit);
    gm.events.add(prefix + 'members', onMembers);
    gm.events.add(prefix + 'vehicles', onVehicles);
    gm.events.add(prefix + 'setBoard', onSetBoard);
    gm.events.add(prefix + 'updateMember', onUpdateMember);
    gm.events.add(prefix + 'setRanks', onSetRanks);
    gm.events.add(prefix + 'isStock', onIsStock);
    gm.events.add(prefix + 'isGunStock', onIsGunStock);
}

hookTableEvents('client.frac.main.', 'server.frac.main.');
hookTableEvents('client.org.main.', 'server.org.main.');

gm.events.add('client.frac.main.vehicleGps', (number) => {
    mp.events.callRemote('server.frac.main.gps', String(number || ''));
});

gm.events.add('client.org.main.vehicleGps', (number) => {
    mp.events.callRemote('server.org.main.gps', String(number || ''));
});

mp.events.add('client.frac.main.vehicleGps', (number) => {
    mp.events.callRemote('server.frac.main.gps', String(number || ''));
});

mp.events.add('client.org.main.vehicleGps', (number) => {
    mp.events.callRemote('server.org.main.gps', String(number || ''));
});

gm.events.add('client.frac.main.rankAccessInit', onLifeHudRankAccessInit);
gm.events.add('client.org.main.rankAccessInit', onLifeHudRankAccessInit);

const onLifeHudWeaponSets = (payload) => {
    if (lifeHudTableState.isOrg) return;
    applyLifeHudWeaponSetsPayload(payload);
};

gm.events.add('client.frac.main.weaponSets', onLifeHudWeaponSets);
gm.events.add('client.factionNews.fundChecks', (raw) => {
    try {
        lifeHudTableState.fundChecks = typeof raw === 'string' ? JSON.parse(raw) : (raw || []);
    } catch (e) {
        lifeHudTableState.fundChecks = [];
    }
    if (isLifeHudFactionMenuActive() && lifeHudTableState.info) pushFactionMenuToCef();
});
mp.events.add('client.frac.main.weaponSets', onLifeHudWeaponSets);

function onLifeHudMenuOpenResult(menu, result) {
    if (result === 'ok') return;

    if (menu === 'apartmentsDoorMenu' || menu === 'apartmentsBuyMenu') {
        if (typeof global.isApartmentDoorMenuOpen === 'function' && global.isApartmentDoorMenuOpen()) {
            return;
        }
        if (typeof global.closeApartmentsDoorMenu === 'function') {
            global.closeApartmentsDoorMenu();
        } else if (typeof global.menuClose === 'function') {
            global.menuClose();
        }
        mp.events.call('notify', 4, 9, translateText('Не удалось открыть меню квартиры'), 5000);
        return;
    }

    if (menu !== 'faction' && menu !== 'organization') {
        return;
    }

    if (lifeHudTableState.pending === 'loading') {
        return;
    }

    if (typeof global.menuClose === 'function') {
        global.menuClose();
    }

    mp.events.call('notify', 4, 9, translateText('Не удалось открыть меню фракции'), 5000);
}

gm.events.add('client.lifehud.menu.openResult', onLifeHudMenuOpenResult);
mp.events.add('client.lifehud.menu.openResult', onLifeHudMenuOpenResult);

global.lifeHudOpenFractionMenu = requestLifeHudFractionMenu;
global.lifeHudTableState = lifeHudTableState;
global.lifeHudAbortFractionMenuLoad = abortLifeHudFractionMenuLoad;
global.stopFractionMenuRadarKeepAlive = stopFractionMenuRadarKeepAlive;
