const CUSTOM_BLIP_TEXTURE_DICT = 'sklad_textures';

let customBlipTexturesPromise = null;

global.ensureCustomBlipTextures = () => {
    if (!customBlipTexturesPromise)
        customBlipTexturesPromise = global.loadTextureDict(CUSTOM_BLIP_TEXTURE_DICT);
    return customBlipTexturesPromise;
};

gm.events.add('ready', () => {
    global.ensureCustomBlipTextures();
});
