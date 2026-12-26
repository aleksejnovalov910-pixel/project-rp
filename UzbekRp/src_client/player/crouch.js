const CROUCH_CLIPSET = 'move_ped_crouched';
const CONTROL_DUCK = 36;
const CROUCH_BLEND_IN = 0.45;
const CROUCH_BLEND_OUT = 0.35;
const UNARMED_HASH = mp.game.joaat('weapon_unarmed') >>> 0;

let isCrouching = false;

mp.game.streaming.requestClipSet(CROUCH_CLIPSET);

function hasWeaponInHand() {
    if (typeof global.getCurrentWeapon !== 'function') return false;
    return (global.pInt(global.getCurrentWeapon()) >>> 0) !== UNARMED_HASH;
}

function canUseCrouch() {
    const player = mp.players.local;
    if (!player || !global.loggedin || global.chatActive || global.cuffed || global.isDeath || global.isDemorgan) return false;
    if (player.vehicle || global.freeze || global.ANTIANIM) return false;
    if (player.crawl) return false;
    if (typeof global.hasPortBox === 'function' && global.hasPortBox()) return false;
    if (player.isFalling() || player.isSwimming() || player.isClimbing()) return false;
    if (hasWeaponInHand()) return false;
    return true;
}

function setCrouchState(state) {
    const player = mp.players.local;
    if (!player || state === isCrouching) return;

    isCrouching = state;

    if (state) {
        if (!mp.game.streaming.hasClipSetLoaded(CROUCH_CLIPSET)) {
            mp.game.streaming.requestClipSet(CROUCH_CLIPSET);
            return;
        }
        player.setMovementClipset(CROUCH_CLIPSET, CROUCH_BLEND_IN);
        return;
    }

    player.resetMovementClipset(CROUCH_BLEND_OUT);
    if (typeof global.SetWalkStyle === 'function')
        global.SetWalkStyle(player, null);
}

mp.events.add('render', () => {
    try {
        mp.game.controls.disableControlAction(0, CONTROL_DUCK, true);

        const duckPressed = mp.game.controls.isDisabledControlPressed(0, CONTROL_DUCK);

        if (!canUseCrouch()) {
            if (isCrouching) setCrouchState(false);
            return;
        }

        if (duckPressed) {
            if (!isCrouching) setCrouchState(true);
            return;
        }

        if (isCrouching) setCrouchState(false);
    } catch (e) {
        mp.events.callRemote('client_trycatch', 'player/crouch', 'render', e.toString());
    }
});
