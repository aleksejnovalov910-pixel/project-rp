global.setEntityAlpha = (entity, alpha, skin = false) => {
    if (!entity || typeof entity.setAlpha !== 'function') return;
    const level = Number(alpha);
    const skinFlag = typeof skin === 'boolean' ? skin : false;
    try {
        entity.setAlpha(level, skinFlag);
    } catch (e) {
        try {
            entity.setAlpha(level);
        } catch (e2) {}
    }
};

const patchSetAlpha = (proto) => {
    if (!proto || !proto.setAlpha || proto.__lifeSetAlphaPatched) return;

    const original = proto.setAlpha;
    proto.setAlpha = function lifeSetAlpha(alpha, skin) {
        const skinFlag = typeof skin === 'boolean' ? skin : false;
        try {
            return original.call(this, alpha, skinFlag);
        } catch (e) {
            try {
                return original.call(this, alpha);
            } catch (e2) {}
        }
    };
    proto.__lifeSetAlphaPatched = true;
};

[
    mp.Entity,
    mp.Player,
    mp.Ped,
    mp.Vehicle,
    mp.Object,
].forEach((cls) => patchSetAlpha(cls && cls.prototype));
