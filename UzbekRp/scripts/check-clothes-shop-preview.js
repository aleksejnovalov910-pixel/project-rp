const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const client = fs.readFileSync(path.join(root, 'src_client/shop/newshop/data.js'), 'utf8');
const server = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Core/Businesses.cs'), 'utf8');
const camera = fs.readFileSync(path.join(root, 'src_client/camera/other.js'), 'utf8');

const expected = [
    [13.1, 6513.53, 31.88, 87.22],
    [70.42, -1399.86, 29.38, 318.45],
    [123.4, -229.24, 54.56, 33.72],
    [430.54, -799.26, 29.5, 130.2],
    [-1188.27, -764.96, 17.32, 179.06],
    [-831.09, -1072.7, 11.34, 260.58],
    [-3173.26, 1038.44, 20.86, 27.17],
    [1189.67, 2715.06, 38.23, 212.71],
    [1697.63, 4830.09, 42.06, 149.32],
    [-1109.97, 2709.51, 19.12, 265.64],
];

const fmt = (n) => Number(n).toFixed(2);
for (const [x, y, z, h] of expected) {
    const preview = `preview: new mp.Vector3(${fmt(x)}, ${fmt(y)}, ${fmt(z)})`;
    const heading = `heading: ${fmt(h)}`;
    if (!client.includes(preview)) throw new Error(`client missing ${preview}`);
    if (!client.includes(heading)) throw new Error(`client missing ${heading}`);

    const csPreview = `Preview = new Vector3(${fmt(x)}f, ${fmt(y)}f, ${fmt(z)}f)`;
    const csHeading = `Heading = ${fmt(h)}f`;
    if (!server.includes(csPreview)) throw new Error(`server missing ${csPreview}`);
    if (!server.includes(csHeading)) throw new Error(`server missing ${csHeading}`);
}

if (!camera.includes('CLOTHES_SHOP_BONE_PRESETS')) {
    throw new Error('clothes shop bone camera presets missing');
}
if (!camera.includes('applyClothesShopBoneCamera')) {
    throw new Error('clothes shop bone camera apply missing');
}
if (!camera.includes('clothesShopCameraLocked')) {
    throw new Error('clothes shop camera lock missing');
}
if (!camera.includes('nudgeClothesShopCameraLookAt')) {
    throw new Error('clothes shop rotate look-at nudge missing');
}
if (!camera.includes('clothesShopViewHeading')) {
    throw new Error('clothes shop fixed view heading missing');
}

const open = fs.readFileSync(path.join(root, 'src_client/shop/newshop/index.js'), 'utf8');
if (!open.includes("type === 'clothes' && arg6 != null") || !open.includes('previewX = arg6')) {
    throw new Error('clothes open must remap preview args (no tattoos slot)');
}
if (!open.includes('Client table is source of truth') || !open.includes('preview: place.preview')) {
    throw new Error('clothes preview must use client table coords');
}

console.log('Clothes shop preview check passed: 10 places + bone camera + arg remap.');
