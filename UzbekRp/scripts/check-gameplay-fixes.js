const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const expect = (condition, message) => {
    if (!condition) throw new Error(message);
};

const auth = read('src_client/player/auth.js');
expect(
    auth.includes('c.FractionName || getAuthFractionName(c.FractionID)'),
    'character selection must display the faction name'
);
expect(auth.includes("16: 'Мексиканская Мафия'"), 'selector fallback must use the server faction ids');
expect(auth.includes("19: 'MPRI International'"), 'MPRI must not use Life5RP Fractions placeholder');

const manager = read('dotnet/resources/NeptuneEvo/Fractions/Manager.cs');
expect(
    /Models\.Fractions\.MEXICAN,\s*FractionsType\.Mafia/.test(manager),
    'Mexican Mafia must be registered as FractionsType.Mafia'
);
expect(
    manager.includes('"Мексиканская Мафия"') && !manager.includes('Мексиканская Мафия ( TEST )'),
    'Mexican Mafia name must not stay in TEST'
);

const mexicanRanks = read('dotnet/resources/NeptuneEvo/Fractions/Configs.cs');
expect(mexicanRanks.includes('"Mexican Padre"'), 'Mexican Padre rank from GTA5RP wiki');

const craft = read('dotnet/resources/NeptuneEvo/Fractions/Crafting/Data/Config.cs');
expect(/ItemId\.Molotov,\s*100/.test(craft), 'mafia craft must include Molotov like GTA5RP MM');

const bizwar = read('dotnet/resources/NeptuneEvo/Fractions/MafiaBizWarRepository.cs');
expect(
    /MafiaFractionIds[\s\S]*Models\.Fractions\.MEXICAN/.test(bizwar),
    'Mexican Mafia must participate in bizwars'
);

const capture = read('dotnet/resources/NeptuneEvo/Fractions/GangCapture.cs');
expect(capture.includes('MaxCaptureZones = 97'), 'all 97 gang zones must be enabled');
expect(
    capture.includes('invalid gangspoints owners have been restored'),
    'wiped gang-zone owners must be repaired on startup'
);

const bridge = read('src_client/lifehud/serverBridge.js');
expect(
    (bridge.match(/add\('client\.lifehud\.shop\.buy'/g) || []).length === 1,
    'one shop click must have exactly one client handler'
);

const businesses = read('dotnet/resources/NeptuneEvo/Core/Businesses.cs');
expect(
    businesses.includes('Bank.GetBalance((int)characterData.Bank) < sellPrice'),
    'shop card payment must check account balance, not account id'
);

const trainingClub = read('dotnet/resources/NeptuneEvo/Events/TrainingClub.cs');
expect(
    trainingClub.includes('Matches.Values.FirstOrDefault(x => x.A == player || x.B == player)'),
    '/exit must recover a training-club match with a stale session id'
);
expect(trainingClub.includes('inTrainingClubWorld'), '/exit must recover a stale training-club dimension');

const arena = read('dotnet/resources/NeptuneEvo/Arena/MazeBankArena.cs');
expect(
    arena.includes('inSession && !inArenaWorld') && arena.includes('inSession || inArenaWorld'),
    '/exit must recover a player left in an arena world'
);

const shop = read('dotnet/resources/NeptuneEvo/Core/Businesses.cs');
expect(shop.includes('Existing ConfigDB rows may have shifted item ids'), '24/7 must repair existing item ids');

const tattoo = read('src_client/shop/newshop/index.js');
expect(!tattoo.includes('tattooEntranceMarkers'), 'tattoo shop must not create a duplicate client marker');

const hud = read('src_client/player/hud.js');
expect(hud.includes('const isDriver = vehiclestatus'), 'speedometer must be driver-only');

const docs = read('client_packages/interface/lifehud/Documents/documents.fragment.html');
expect(docs.includes('playerDoc-field--surname') && !docs.includes('playerDoc-field--nationality'), 'passport fields must match the card labels');

const charge = read('dotnet/resources/NeptuneEvo/Fractions/Mafia.cs');
expect(charge.includes('Отдельный list=1 перехватывал E'), 'mafia charge point must not shadow the loadout NPC');

const impound = read('dotnet/resources/NeptuneEvo/Fractions/Ticket.cs');
expect(impound.includes('s_m_y_cop_01') && impound.includes('78.13411f') && impound.includes('CreateQuest returned an invalid ped'), 'impound NPC must use the police model at floor height and be checked');

const outfitSets = read('dotnet/resources/NeptuneEvo/Fractions/FactionOutfitSetsStorage.cs');
expect(outfitSets.includes('JObject.Parse(json)'), 'outfit sets must be loaded slot by slot');
expect(
    outfitSets.includes('JTokenType.Array') && outfitSets.includes('JTokenType.Object'),
    'outfit loader must accept legacy arrays and new objects'
);
expect(
    outfitSets.includes(`EnsureLoaded skipped {pair.Name}[{i}]`),
    'one damaged outfit slot must be skipped without clearing every player'
);

const voice = read('src_client/player/voice.js');
expect((voice.match(/Микрофон перезагружен/g) || []).length === 1, 'F3 must show one microphone notification');

console.log('gameplay fix checks passed');
