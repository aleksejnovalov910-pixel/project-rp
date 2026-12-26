'use strict';

const Hits = {
    items: [],
    add(text, position) {
        if (!position) return;
        this.items.push({
            text: String(text),
            x: position.x,
            y: position.y,
            z: position.z,
            startTime: Date.now()
        });
    }
};

mp.events.add('client.player.hit', (position, cDamage, boneIndex, isDead) => {
    Hits.add(`~r~${cDamage}`, position);
    if (isDead) {
        Hits.add('~g~Dead!', position);
        if (mp.sounds) mp.sounds.play('kill.mp3', 0.3);
    }
    if (boneIndex === 16 || boneIndex === 18) {
        Hits.add('~y~Headshot!', position);
        if (mp.sounds) mp.sounds.play('headshot.mp3', 0.3);
    }
});

mp.events.add('render', () => {
    const now = Date.now();
    for (let i = Hits.items.length - 1; i >= 0; i--) {
        const h = Hits.items[i];
        if (now - h.startTime > 1500) {
            Hits.items.splice(i, 1);
            continue;
        }
        const screenPos = mp.game.graphics.world3dToScreen2d(h.x, h.y, h.z + 0.2);
        if (!screenPos) continue;
        const color = [255, 255, 255, 255];
        if (h.text.indexOf('~r~') >= 0) { color[0] = 255; color[1] = 80; color[2] = 80; }
        if (h.text.indexOf('~y~') >= 0) { color[0] = 255; color[1] = 215; color[2] = 0; }
        if (h.text.indexOf('~g~') >= 0) { color[0] = 100; color[1] = 255; color[2] = 100; }
        const text = h.text.replace(/~[a-z]~/g, '').trim();
        mp.game.graphics.drawText(text, [screenPos.x, screenPos.y], {
            font: 4,
            color,
            scale: [0.4, 0.4],
            outline: true,
            centre: true
        });
    }
});

mp.events.add('ready', () => {
    setTimeout(() => {
        try {
            if (typeof mp.game.weapon.setEnableLocalOutgoingDamage === 'function') {
                mp.game.weapon.setEnableLocalOutgoingDamage(true);
            }
        } catch (_e) {}
    }, 1000);
});
