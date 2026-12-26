let mafiaBizWarZone = null;
let gangCaptureGroundingTimer = null;

gm.events.add('client.gangCapture.placeOnGround', (x, y, z) => {
    try {
        const position = {
            x: Number(x),
            y: Number(y),
            z: Number(z),
        };

        if (!Number.isFinite(position.x) || !Number.isFinite(position.y) || !Number.isFinite(position.z))
            return;

        if (gangCaptureGroundingTimer !== null) {
            clearInterval(gangCaptureGroundingTimer);
            gangCaptureGroundingTimer = null;
        }

        const player = mp.players.local;
        let attempts = 0;
        let isPlaced = false;

        // Start well above the spawn so collisions can load around the area.
        const probeZ = position.z + 800.0;
        player.setCoordsNoOffset(position.x, position.y, position.z + 5.0, false, false, false);
        mp.game.streaming.setFocusArea(position.x, position.y, position.z, 0.0, 0.0, 0.0);

        const placePlayer = () => {
            attempts++;
            mp.game.streaming.requestCollisionAtCoord(position.x, position.y, position.z + 50.0);

            const groundZ = mp.game.gameplay.getGroundZFor3dCoord(
                position.x,
                position.y,
                probeZ,
                false,
                false
            );

            if (Number.isFinite(groundZ) && groundZ > 0.0) {
                // Never place the player below the intended spawn Z — that's
                // how they end up under the map when the probe catches a tunnel
                // or interior floor beneath the capture zone.
                const safeZ = Math.max(groundZ, position.z) + 0.5;
                isPlaced = true;
                player.setCoordsNoOffset(position.x, position.y, safeZ, false, false, false);
                player.setVelocity(0.0, 0.0, 0.0);
                if (gangCaptureGroundingTimer !== null)
                    clearInterval(gangCaptureGroundingTimer);
                gangCaptureGroundingTimer = null;
                mp.game.streaming.clearFocus();
                return;
            }

            if (attempts >= 200) {
                // Collisions never resolved — leave the player a bit above the
                // spawn so they fall onto the surface instead of through it.
                player.setCoordsNoOffset(position.x, position.y, position.z + 5.0, false, false, false);
                clearInterval(gangCaptureGroundingTimer);
                gangCaptureGroundingTimer = null;
                mp.game.streaming.clearFocus();
            }
        };

        placePlayer();
        if (!isPlaced && attempts < 200)
            gangCaptureGroundingTimer = setInterval(placePlayer, 100);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/mafiaBizWar', 'placeGangCaptureOnGround', e.toString());
    }
});

gm.events.add('client.mafiaBizWar.zone', (x, y, z, range, isEntryPhase, isDefender) => {
    try {
        if (x === false || x === 0 && y === 0 && z === 0 && !range) {
            mafiaBizWarZone = null;
            return;
        }

        mafiaBizWarZone = {
            position: new mp.Vector3(Number(x), Number(y), Number(z)),
            range: Number(range) || 25,
            isEntryPhase: !!isEntryPhase,
            isDefender: !!isDefender,
        };
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/mafiaBizWar', 'zone', e.toString());
    }
});

gm.events.add('client.mafiaBizWar.hitDamage', (damage) => {
    try {
        const value = Math.max(0, Math.round(Number(damage) || 0));
        if (!value) return;
        mp.gui.emmit(`window.listernEvent && window.listernEvent('hud.war.damage', ${value});`);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'fractions/mafiaBizWar', 'hitDamage', e.toString());
    }
});
