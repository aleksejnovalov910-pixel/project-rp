const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const house = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Houses/HouseManager.cs"), "utf8");
const garage = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Houses/GarageManager.cs"), "utf8");
const door = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Houses/HouseDoorRepository.cs"), "utf8");
const city = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Fractions/Cityhall.cs"), "utf8");
const marker = fs.readFileSync(path.join(root, "dotnet/resources/NeptuneEvo/Utils/CheckpointMarker.cs"), "utf8");

assert.ok(marker.includes("CreateInterior"), "interior markers must skip street GroundOffset");
assert.ok(house.includes("CreateInterior("), "house interior uses CreateInterior");
assert.ok(house.includes("SameInteriorFloor"), "house points stay on spawn floor");
assert.ok(house.includes("SendPlayerToHouseGarage"), "house garage has a direct enter");
assert.ok(door.includes("HouseManager.EnterGarageFromDoor"), "door Garage skips RedAge family menu");
assert.ok(!door.includes("GarageManager.OnEnterGarage(player, garageData.Id)"), "door must not open garage picker");
assert.ok(garage.includes("SendPlayerToHouseGarage"), "street garage prefers house garage");
assert.ok(!garage.includes("Гараж дома"), "RedAge garage picker must stay gone");
assert.ok(!city.includes("-545.55f, -204.10f, 38.22f"), "city hall entrance lawyer marker must be gone");

console.log("OK house interior markers / garage / city hall");
