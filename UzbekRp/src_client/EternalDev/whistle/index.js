export default new class Whislte {
    lastAction = Date.now()
    
    constructor() {
        global.binderFunctions.ToggleWhistle = () => this.onBind();
    }

    onBind() {
        if (!global.loggedin || global.chatActive || global.editing || Date.now() - this.lastAction < 1000 || global.menuCheck() 
            || global.isDemorgan || global.localplayer.vehicle || global.isDeath || global.attachedtotrunk) 
            return;

        mp.events.callRemote("e-dev.whistle.sync");
        this.lastAction = Date.now();
    }
}