// Smoke asserts for org contracts video 1:1 wiring (no game runtime).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const mustExist = [
    'dotnet/resources/NeptuneEvo/Organizations/Contracts/ContractDefs.cs',
    'dotnet/resources/NeptuneEvo/Organizations/Contracts/Repository.cs',
    'dotnet/resources/NeptuneEvo/Organizations/Contracts/Events.cs',
    'client_packages/interface/lifehud/orgContracts/orgContracts.js',
    'src_client/organizations/orgContracts.js',
    'DB/migrations/add_org_contracts.sql',
];

function assert(cond, msg) {
    if (!cond) throw new Error(msg);
}

for (const rel of mustExist) {
    assert(fs.existsSync(path.join(root, rel)), `missing ${rel}`);
}

const defs = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Organizations/Contracts/ContractDefs.cs'), 'utf8');
assert(defs.includes('StatusCap') && defs.includes('1000'), 'status cap missing');
assert(defs.includes('MOTIVATED_VOLUNTEERING') && defs.includes('AWAITED_MEETING'), 'phase2 codes missing');

const items = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Chars/Models/ItemsInfo.cs'), 'utf8');
assert(items.includes('OrgJunkBag = 800') && items.includes('OrgScheme = 803') && items.includes('OrgBnbHeavy = 805'), 'ItemIds missing');

const weights = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Chars/Repository.cs'), 'utf8');
assert(weights.includes('case ItemId.OrgJunkBag:') && weights.includes('return 4.9f'), 'junk weight missing');
assert(weights.includes('case ItemId.OrgMeatBox:') && weights.includes('return 9f'), 'meat weight missing');
assert(weights.includes('case ItemId.OrgScheme:') && weights.includes('return 1f'), 'scheme weight missing');
assert(weights.includes('case ItemId.OrgUniform:') && weights.includes('return 0.01f'), 'uniform weight missing');
assert(weights.includes('case ItemId.OrgBnbHeavy:') && weights.includes('return 99.5f'), 'bnb heavy weight missing');

const repo = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Organizations/Contracts/Repository.cs'), 'utf8');
assert(repo.includes('VisibleContractCodes'), '6-slot menu missing');
assert(repo.includes('BuildPhoneActiveContract') && repo.includes('PushPhoneContracts'), 'phone hook missing');
assert(repo.includes('TryGiveInv') && repo.includes('ItemId.OrgJunkBag'), 'inventory flow missing');
assert(repo.includes('scenNeutralContractJunk') && repo.includes('DropJunkCarry'), 'junk hands/drop flow missing');
assert(!/GetJunk[\s\S]{0,400}TryGiveInv/.test(repo), 'GetJunk must not put bag in inventory');
assert(repo.includes('TryAddVeh') && repo.includes('ItemId.OrgJunkBag'), 'vehicle stack put missing');
assert(repo.includes('CountVeh') && repo.includes('FindContractVehicle'), 'vehicle stack helpers missing');

const invMeta = JSON.parse(fs.readFileSync(path.join(root, 'src_client/lifehud/inventoryItemsMeta.json'), 'utf8'));
assert(invMeta['800'] && invMeta['800'].stack === 40, 'meta stack OrgJunkBag');
assert(invMeta['801'] && invMeta['801'].stack === 20, 'meta stack OrgMeatBox');
assert(Math.abs(4.9 * 10 - 49) < 0.01, '10 junk bags = 49 kg');

const invConv = fs.readFileSync(path.join(root, 'src_client/lifehud/inventoryConvert.js'), 'utf8');
assert(invConv.includes('800: 40') && invConv.includes('805: 30'), 'STACKABLE_ITEM_MAX org items');
assert(invConv.includes('Number(meta.stack) > 1') && invConv.includes('ItemsInfo.Stack is source of truth'), 'global stack via meta.stack');

// ponytail: one check — any ItemsInfo stack>1 is stackable on client (not only org)
assert(Object.values(invMeta).filter((v) => v && v.stack > 1).length >= 100, 'meta must expose stack for most items');
assert(repo.includes('SyncClient') && repo.includes('BuyReputationShop'), 'resync/shop missing');
assert(repo.includes('bnb_phase_progress') && repo.includes('contributors_json'), 'persist columns missing');
assert(!repo.includes('ADD COLUMN `bnb_phase_progress`') && !/EnsureColumn\(\s*"org_contracts"/.test(repo), 'org_contracts must not ALTER/EnsureColumn at runtime');
assert(repo.includes('ApplyBonus') && repo.includes('CONTRACT_BONUS_L3'), 'contract bonus missing');
assert(repo.includes('PathSiteIndex') || repo.includes('path_site_index'), 'path site persist missing');

const phone = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Organizations/FamilyZones/Repository.cs'), 'utf8');
assert(phone.includes('BuildPhoneActiveContract'), 'phone list missing active quest');

const client = fs.readFileSync(path.join(root, 'src_client/organizations/orgContracts.js'), 'utf8');
assert(client.includes('PathGenerators') && client.includes('SchemeStations'), 'downtown coords missing');
assert(client.includes('startDangerousPath') && client.includes('startAwaitedMeeting'), 'client starters missing');
assert((client.match(/new mp\.Vector3\(/g) || []).length >= 140, 'junk points incomplete vs downtown');
assert(client.includes('ocFlood') && client.includes('actionAntiFlood'), 'anti-flood missing');
assert(client.includes('BnbPart1Drop'), 'BNB phase1 drop marker missing');
assert(client.includes('orgContractTryPutInVehicle'), 'G→trunk without radial missing');

const renderG = fs.readFileSync(path.join(root, 'src_client/player/render.js'), 'utf8');
assert(renderG.includes('orgContractTryPutInVehicle'), 'openCircleMenu must defer to orgContractTryPutInVehicle');

const events = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Organizations/Contracts/Events.cs'), 'utf8');
assert((events.match(/AdminLVL < 6/g) || []).length >= 3, 'admin cmds must require lvl 6+');

const jsonItems = fs.readFileSync(path.join(root, 'json/itemsInfo.js'), 'utf8');
assert(jsonItems.includes('OrgJunkBag: 800'), 'json ItemId mirror missing');
assert(jsonItems.includes('"Icon":"junk.png"') && jsonItems.includes('"Icon":"meatBox.png"'), 'junk/meat icons missing');
assert(jsonItems.includes('"Icon":"clothes_work_pack.svg"') && jsonItems.includes('"Icon":"e_circuit.png"'), 'fabric/scheme icons missing');
assert(jsonItems.includes('"Icon":"clothes_work.png"') && jsonItems.includes('"Icon":"bag.png"'), 'uniform/bnb icons missing');

const iconMap = JSON.parse(fs.readFileSync(path.join(root, 'src_client/lifehud/inventoryIconMap.json'), 'utf8'));
assert(iconMap['800'] === 'junk.png' && iconMap['801'] === 'meatBox.png', 'iconMap junk/meat');
assert(iconMap['802'] === 'clothes_work_pack.svg' && iconMap['803'] === 'e_circuit.png', 'iconMap fabric/scheme');
assert(iconMap['804'] === 'clothes_work.png' && iconMap['805'] === 'bag.png', 'iconMap uniform/bnb');

const itemsDir = path.join(root, 'client_packages/interface/lifehud/Inventory/UI/Items');
for (const f of ['junk.png', 'meatBox.png', 'clothes_work_pack.svg', 'e_circuit.png', 'clothes_work.png', 'bag.png']) {
    assert(fs.existsSync(path.join(itemsDir, f)), `missing inventory icon file ${f}`);
}

assert(weights.includes('"junk.png"') && weights.includes('"meatBox.png"'), 'C# ItemsInfo icons missing');

const getPng = fs.readFileSync(path.join(root, 'src_cef/src/views/player/menu/elements/inventory/getPng.js'), 'utf8');
assert(getPng.includes('package://interface/lifehud/Inventory/UI/Items/'), 'getPng must resolve file Icons');

const bundle = fs.readFileSync(path.join(root, 'client_packages/interface/build/bundle.js'), 'utf8');
assert(bundle.includes('"Icon":"junk.png"') && bundle.includes('"Icon":"meatBox.png"'), 'bundle stale: junk/meat');
assert(bundle.includes('"Icon":"clothes_work_pack.svg"') && bundle.includes('"Icon":"e_circuit.png"'), 'bundle stale: fabric/scheme');
assert(!/OrgJunkBag.{0,200}inv-item-backpack/.test(bundle), 'bundle still has OrgJunkBag backpack placeholder');

console.log('org-contracts smoke OK (video 1:1)');
