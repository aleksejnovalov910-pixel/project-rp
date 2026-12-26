const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const arena = read('dotnet/resources/NeptuneEvo/Arena/MazeBankArena.cs');
const spawn = read('dotnet/resources/NeptuneEvo/Character/Spawn/Repository.cs');
const authServer = read('dotnet/resources/NeptuneEvo/Accounts/LoadCharacter/Repository.cs');
const authClient = read('src_client/player/auth.js');
const animation = read('src_client/player/animation.js');

const requireText = (source, text, message) => {
    if (!source.includes(text)) throw new Error(message);
};

const characterRepo = read('dotnet/resources/NeptuneEvo/Character/Repository.cs');

requireText(arena, 'player.SavePlayerPosition();', 'arena must save the return position before teleporting');
requireText(arena, 'PreserveReturnPosition(player);', 'arena must preserve its return position on disconnect');
requireText(arena, 'characterData?.CurPosition ?? player.Position', 'arena return must store remapped CurPosition, not raw interior Position');
requireText(spawn, 'MazeBankArena.IsTransientArenaPosition(parsed)', 'relog spawn must reject arena match coordinates');
requireText(characterRepo, 'IsTransientArenaPosition(livePos)', 'SavePlayerPosition must not overwrite last-pos with arena coords');
requireText(characterRepo, 'IsValidWorldPosition(livePos)', 'SavePlayerPosition must not wipe last-pos with invalid coords');
requireText(authServer, '{ "FractionName", fractionName }', 'selector payload must contain the server faction name');
requireText(authClient, 'c.FractionName || getAuthFractionName(c.FractionID)', 'selector must display the faction name');
requireText(animation, 'mp.events.callRemote("server.animation.play", -1, true);', 'C must request animation stop');

const stopHandler = animation.match(/gm\.events\.add\('client\.animation\.stop',[\s\S]*?\n\}\);/);
if (!stopHandler || stopHandler[0].includes('if (!isPlay')) {
    throw new Error('animation stop must not depend on stale isPlay state');
}

console.log('Arena relog, affiliation selector and animation stop checks passed.');
