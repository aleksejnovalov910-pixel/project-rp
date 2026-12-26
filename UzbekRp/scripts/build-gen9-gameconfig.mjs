import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const LEGACY_PATH = path.join(ROOT, 'client_packages/game_resources/common/data/gameconfig.xml');
const OUT_PATH = path.join(ROOT, 'client_packages/game_resources_g9/common/data/gameconfig.xml');

function parseArgs(argv) {
    const args = { base: null, legacy: LEGACY_PATH, out: OUT_PATH };
    for (let i = 2; i < argv.length; i++) {
        if (argv[i] === '--base' && argv[i + 1]) args.base = path.resolve(argv[++i]);
        else if (argv[i] === '--legacy' && argv[i + 1]) args.legacy = path.resolve(argv[++i]);
        else if (argv[i] === '--out' && argv[i + 1]) args.out = path.resolve(argv[++i]);
        else if (argv[i] === '--help' || argv[i] === '-h') args.help = true;
    }
    return args;
}

function extractAnyAnyBlock(xml) {
    const marker = /<Item>\s*<Build>Any<\/Build>\s*<Platforms>Any<\/Platforms>/;
    const match = marker.exec(xml);
    if (!match) return null;

    const start = match.index;
    let depth = 0;
    let inItem = false;

    for (let i = start; i < xml.length; i++) {
        if (xml.startsWith('<Item>', i)) {
            depth++;
            inItem = true;
        } else if (xml.startsWith('</Item>', i) && inItem) {
            depth--;
            if (depth === 0) return xml.slice(start, i + '</Item>'.length);
        }
    }

    return null;
}

function readPools(block) {
    const pools = new Map();
    const re = /<PoolName>([^<]+)<\/PoolName>\s*<PoolSize value="(\d+)"\s*\/>/g;
    let m;
    while ((m = re.exec(block))) pools.set(m[1], Number(m[2]));
    return pools;
}

function applyPools(block, pools) {
    let applied = 0;
    let missing = [];

    const updated = block.replace(
        /(<PoolName>)([^<]+)(<\/PoolName>\s*<PoolSize value=")(\d+)("\s*\/>)/g,
        (full, p1, name, p2, current, p4) => {
            if (!pools.has(name)) return full;
            const next = pools.get(name);
            if (next !== Number(current)) applied++;
            return `${p1}${name}${p2}${next}${p4}`;
        }
    );

    for (const name of pools.keys()) {
        if (!updated.includes(`<PoolName>${name}</PoolName>`)) missing.push(name);
    }

    return { updated, applied, missing };
}

function printHelp() {
    console.log(`Usage: node scripts/build-gen9-gameconfig.mjs --base <gen9-gameconfig.xml> [options]

Builds client_packages/game_resources_g9/common/data/gameconfig.xml for GTA V Enhanced.

Required:
  --base <path>   Gen9 base gameconfig (vanilla Enhanced or Expanded & Enhanced mod)

Options:
  --legacy <path> Legacy server gameconfig (default: client_packages/game_resources/common/data/gameconfig.xml)
  --out <path>    Output path (default: client_packages/game_resources_g9/common/data/gameconfig.xml)

Gen9 base sources:
  1. GTA V Enhanced: update/update.rpf/common/data/gameconfig.xml (via OpenIV)
  2. https://www.gta5-mods.com/misc/expanded-enhanced-gameconfig-gta-5-enhanced
  3. https://www.gta5-mods.com/misc/gta-5-gameconfig-300-cars (V2.1 Enhanced)
`);
}

const args = parseArgs(process.argv);
if (args.help) {
    printHelp();
    process.exit(0);
}

if (!args.base) {
    console.error('Missing required --base <gen9-gameconfig.xml>');
    printHelp();
    process.exit(1);
}

if (!fs.existsSync(args.base)) {
    console.error(`Gen9 base not found: ${args.base}`);
    process.exit(1);
}

if (!fs.existsSync(args.legacy)) {
    console.error(`Legacy gameconfig not found: ${args.legacy}`);
    process.exit(1);
}

const legacyXml = fs.readFileSync(args.legacy, 'utf8');
const baseXml = fs.readFileSync(args.base, 'utf8');

const legacyBlock = extractAnyAnyBlock(legacyXml);
const baseBlock = extractAnyAnyBlock(baseXml);

if (!legacyBlock) {
    console.error('Could not find Any/Any pool block in legacy gameconfig');
    process.exit(1);
}

if (!baseBlock) {
    console.error('Could not find Any/Any pool block in Gen9 base gameconfig');
    process.exit(1);
}

const legacyPools = readPools(legacyBlock);
const { updated, applied, missing } = applyPools(baseBlock, legacyPools);

const baseStart = baseXml.indexOf(baseBlock);
const outputXml = baseXml.slice(0, baseStart) + updated + baseXml.slice(baseStart + baseBlock.length);

fs.mkdirSync(path.dirname(args.out), { recursive: true });
fs.writeFileSync(args.out, outputXml);

console.log(`Wrote ${args.out}`);
console.log(`Applied ${applied} pool overrides from legacy Any/Any block (${legacyPools.size} pools total)`);

if (missing.length) {
    console.log(`Skipped ${missing.length} legacy pools not present in Gen9 base:`);
    for (const name of missing.sort()) console.log(`  - ${name}`);
}

const critical = ['MapTypesStore', 'DrawableStore', 'FragmentStore', 'TxdStore', 'DwdStore', 'Object', 'Peds', 'Vehicles'];
console.log('\nCritical pool values in output:');
const outBlock = extractAnyAnyBlock(outputXml);
const outPools = readPools(outBlock);
for (const name of critical) {
    if (outPools.has(name)) console.log(`  ${name}: ${outPools.get(name)}`);
}
