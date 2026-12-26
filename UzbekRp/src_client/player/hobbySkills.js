// Hobby skills (GTA5RP) — F10 bars + strength movement bonus

global._hobbySkills = [
    [0, 0, 100, 5],
    [0, 0, 5, 10],
    [0, 0, 50, 5],
    [0, 0, 25, 6],
    [0, 0, 100, 5],
    [0, 0, 100, 5],
    [0, 0, 500, 5],
];

let _strengthLvl = 0;
// ponytail: reload speed via finish-timer scale only; native weapon anim rate if clipsets needed
global._hobbyReloadMult = 1;

gm.events.add('client.hobbySkills.sync', (json) => {
    try {
        const arr = typeof json === 'string' ? JSON.parse(json) : json;
        if (Array.isArray(arr) && arr.length >= 7) {
            global._hobbySkills = arr;
            if (global.refreshPlayerMenuSkills) global.refreshPlayerMenuSkills();
            const shootLvl = Number(arr[1] && arr[1][0]) || 0;
            global._hobbyReloadMult = Math.max(0.7, 1 - shootLvl * 0.03);
            // downtown farm.js listens for client_character_skills_farming
            const farmLvl = Number(arr[6] && arr[6][0]) || 0;
            mp.events.call('client_character_skills_farming', farmLvl);
        }
    } catch (e) {}
});

gm.events.add('client.hobbySkills.shooting', (mult) => {
    const m = Number(mult);
    global._hobbyReloadMult = Number.isFinite(m) ? Math.max(0.7, Math.min(1, m)) : 1;
});

gm.events.add('client.hobbySkills.strength', (lvl) => {
    _strengthLvl = Math.max(0, Number(lvl) || 0);
    try {
        // +4% move/swim per level vs base 100
        const v = Math.min(100, Math.round(100 + _strengthLvl * 4));
        mp.game.stats.statSetInt(mp.game.joaat('MP0_STAMINA'), v, true);
        mp.game.stats.statSetInt(mp.game.joaat('MP0_STRENGTH'), v, true);
        mp.game.stats.statSetInt(mp.game.joaat('MP0_LUNG_CAPACITY'), v, true);
    } catch (e) {}
});

global.getHobbySkillsForMenu = () => {
    const s = global._hobbySkills;
    if (!Array.isArray(s) || s.length < 7) {
        return [
            [0, 0, 100, 5], [0, 0, 5, 10], [0, 0, 50, 5], [0, 0, 25, 6],
            [0, 0, 100, 5], [0, 0, 100, 5], [0, 0, 500, 5],
        ];
    }
    return s;
};
