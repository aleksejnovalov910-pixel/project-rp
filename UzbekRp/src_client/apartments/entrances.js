const ENTRANCE_MARKER_COLOR = [245, 200, 25, 120];
const ENTRANCE_MARKER_SCALE = 1.25;

const entranceMarkers = [];

function destroyEntranceMarkers() {
    entranceMarkers.forEach((marker) => {
        if (marker && mp.markers.exists(marker)) marker.destroy();
    });
    entranceMarkers.length = 0;
}

function createEntranceMarkers(positions) {
    destroyEntranceMarkers();
    if (!Array.isArray(positions)) return;

    positions.forEach((pos) => {
        if (!pos || pos.x == null || pos.y == null || pos.z == null) return;
        entranceMarkers.push(mp.markers.new(
            1,
            new mp.Vector3(pos.x, pos.y, pos.z + 0.08),
            ENTRANCE_MARKER_SCALE,
            {
                color: ENTRANCE_MARKER_COLOR,
                dimension: 0,
                visible: true,
            },
        ));
    });
}

gm.events.add('client.apartments.initEntrances', (payload) => {
    try {
        let positions = payload;
        if (typeof payload === 'string') {
            positions = JSON.parse(payload);
        }
        createEntranceMarkers(positions);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'apartments/entrances', 'client.apartments.initEntrances', e.toString());
    }
});

global.apartmentsDestroyEntranceMarkers = destroyEntranceMarkers;
