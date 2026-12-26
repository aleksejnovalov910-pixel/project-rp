const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const expect = (condition, message) => {
    if (!condition) throw new Error(message);
};

const houseSale = read('dotnet/resources/NeptuneEvo/Houses/HouseManager.cs');
expect(
    houseSale.includes('CheckpointMarker.Create(Position, 1f, snapToGround: false)'),
    'house sale marker must not sink via GroundOffset'
);

const houseContract = read('dotnet/resources/NeptuneEvo/Houses/Rieltagency/Repository.cs');
expect(
    houseContract.includes('if (!Contracts.HasActiveContracts(house.ID)) return true;'),
    'house buy contract required only when someone else already holds one'
);

console.log('house sale marker/contract checks passed');