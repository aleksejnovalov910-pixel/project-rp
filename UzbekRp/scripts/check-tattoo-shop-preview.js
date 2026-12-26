const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const client = fs.readFileSync(path.join(root, "src_client/shop/newshop/data.js"), "utf8");
const server = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Core/Businesses.cs"), "utf8");
const open = fs.readFileSync(path.join(root, "src_client/shop/newshop/index.js"), "utf8");
const expected = [
  [-1155.08, -1426.22, 4.95, -1155.9, -1426.55, 4.95, 280.96],
  [323.49, 179.97, 103.59, 324.04, 179.46, 103.59, 17.94],
  [-3169.19, 1076.57, 20.83, -3168.8, 1076.98, 20.83, 146.67],
  [1321.86, -1652.85, 52.28, 1321.13, -1653.07, 52.28, 279.15],
  [1864.36, 3747.89, 33.03, 1863.65, 3747.37, 33.03, 335.42],
  [-294.11, 6199.87, 31.49, -293.85, 6200.37, 31.49, 179.16],
];
for (const row of expected) {
  for (const n of row) {
    const token = Number(n).toFixed(2);
    if (!client.includes(token) && !client.includes(String(n))) throw new Error("client missing " + token);
    if (!server.includes(token) && !server.includes(token + "f") && !server.includes(String(n))) throw new Error("server missing " + token);
  }
}
if (!server.includes("{ 103, 0 }")) throw new Error("salon #1 must be biz 103");
if (!server.includes("tattooPreviewJson")) throw new Error("preview json");
if (!open.includes("waitForTattooShopArea")) throw new Error("stream wait");
console.log("Tattoo shop preview check passed");
