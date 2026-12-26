global.playerFriendsList = [];
const localPlayer = mp.players.local;

global.isPlayerFriend = function (entity) {
    return global.isCharacterFriend(entity.getVariable('characterId'));
};

global.isCharacterFriend = function (characterId) {
    if (global.adminLevel > 0) return true;
    return global.playerFriendsList.indexOf(characterId) !== -1;
};

global.playerFriendsReplaceString = function (text) {
    let match;
    const pattern = /!\((.*?)\|\|\|(.*?)\|\|\|(.*?)\)/gm;
    const replacements = [];

    while ((match = pattern.exec(text)) !== null) {
        if (match.index === pattern.lastIndex) {
            pattern.lastIndex++;
        }

        const characterId = parseInt(match[1], 10);
        const playerId = parseInt(match[2], 10);
        const displayName = match[3];
        const localCharacterId = parseInt(localPlayer.getVariable('characterId'), 10) || 0;

        let showRealName = global.adminLevel > 0
            || characterId === localCharacterId
            || global.playerFriendsList.indexOf(characterId) !== -1;

        if (!showRealName && global.friends) {
            const underscored = displayName.replace(/ /g, '_');
            if (global.friends[underscored] !== undefined || global.friends[displayName] !== undefined) {
                showRealName = true;
            }
        }

        replacements.push([
            match[0],
            showRealName ? displayName : `Гражданин[${playerId}]`,
        ]);
    }

    for (const item of replacements) {
        text = text.replace(item[0], item[1]);
    }

    return text;
};

try {
    global.rpc.register('client_playerFriends_replaceStr', (text) => global.playerFriendsReplaceString(text));
} catch (e) {}

mp.events.add('client_playerFriends_addInit', (payload) => {
    try {
        const list = JSON.parse(payload);
        for (const id of list) {
            global.playerFriendsList.push(id);
        }
    } catch (e) {}
});

mp.events.add('client_playerFriends_add', (characterId) => {
    global.playerFriendsList.push(characterId);
});

mp.events.add('client_playerFriends_remove', (characterId) => {
    const index = global.playerFriendsList.indexOf(characterId);
    if (index !== -1) {
        global.playerFriendsList.splice(index, 1);
    }
});

mp.events.add('client_playerFriends_clear', () => {
    global.playerFriendsList = [];
});
