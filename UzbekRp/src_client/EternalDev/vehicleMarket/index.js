export default new class VehicleMarket {
    VIEW_NAME = "MajesticVehicleMarket"

    constructor() {
        this.register("place_action", this.action.bind(this));
        this.register("open", this.open.bind(this));
        this.register("freeze", this.freeze.bind(this));

        mp.events.add("entityStreamIn", this.onStream.bind(this));
        mp.events.add("playerEnterVehicle", this.onEnterVehicle.bind(this));

        mp.events.add("VEHICLE:MARKET::IS_ENTITY", (entity, value) => {
            if (value == true) {
                entity.freezePosition(true);
            }
        });
    }

    register(eventName, callback) {
        mp.events.add(`e-dev.vehicleMarket.${eventName}`, callback);
    }

    callServer(eventName, ...args) {
        mp.events.callRemote(`e-dev.vehicleMarket.${eventName}`, ...args);
    }

    opened = false

    open(data) {
        global.menuOpen();

        const viewData = {
            ...JSON.parse(data)
        };

        mp.gui.emmit(`window.router.setView('${this.VIEW_NAME}', '${JSON.stringify(viewData)}')`);
        this.opened = true;
    }

    close() {
        global.menuClose();
        mp.gui.emmit(`window.router.setHud()`);
        this.opened = false;
    }

    action(type) {
        this.callServer("place_action", type);
        this.close();
    }

    async freeze(entity, toggle) {
        if (!entity || !entity.handle || !mp.vehicles.exists(entity))
            return;

        // while(!entity.isOnAllWheels()) {
        //     await global.wait(1);
        // }

        entity.freezePosition(toggle);
    }

    onStream(entity) {
        if (entity.getVariable("VEHICLE:MARKET::IS_ENTITY") == true) 
            this.freeze(entity, true);
    }

    onEnterVehicle(vehicle, seat) {
        if (vehicle.getVariable("VEHICLE:MARKET::IS_ENTITY") == true) 
            this.freeze(vehicle, true);
    }
}