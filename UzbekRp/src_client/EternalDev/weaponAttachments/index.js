const localPlayer = mp.players.local;

export default new class WeaponAttachments {
    constructor() {
        this.DATA_NAME = "weapon.attachments";

        // Количество слотов
        this.COUNT_OF_SLOTS = 4;

        mp.events.addDataHandler(this.DATA_NAME, this.onDataHandler.bind(this));

        mp.events.add("playerReady", this.onReady.bind(this));
        mp.events.add("entityStreamIn", this.onStream.bind(this));
        mp.events.add("entityStreamOut", this.onStreamOut.bind(this));
        mp.events.add("render", this.onTick.bind(this));

        mp.events.add("client.weapons.detach.all", this.detachWeaponsAll.bind(this));
    }

    onDataHandler(entity, data) {
        if (data == null || entity.type != 'player' || entity.handle == 0) 
            return;

        this.attachWeapons(entity, JSON.parse(data));
    }

    attachWeapons(player, data) {
        if (!player || !mp.players.exists(player)) 
            return;

        if (typeof(player.__weapons) == 'undefined')
            player.__weapons = new Array(this.COUNT_OF_SLOTS).fill(null);

        for (let slot = 0; slot < this.COUNT_OF_SLOTS; slot++) {
            const weaponData = player.__weapons[slot];
            const attachmentData = data.find(x => x.Slot == slot);

            if (
                (weaponData != null && attachmentData != null && weaponData.attachmentData.ComponentsData.length != attachmentData.ComponentsData.length) 
                || (weaponData == null && attachmentData != null)
            ) {
                this.createEntity(player, attachmentData);
            }
            else if (weaponData != null && attachmentData == null) {
                this.destroyEntity(player, slot);
            }
        }
    }

    destroyEntity(player, slot) {
        const entity = player.__weapons[slot];
        if (entity == null) return;

        entity.destroy();
        player.__weapons[slot] = null;
    }

    createEntity(player, attachmentData) {
        this.destroyEntity(player, attachmentData.Slot);

        const object = player.__weapons[attachmentData.Slot] = mp.objects.newWeaponObject(attachmentData.Model, player.position, {
            ammo: 2,
            scale: 1,
            showWorldObject: true,
            rotation: new mp.Vector3(0, 0, 0),
            dimension: player.dimension,
        });
        object.attachmentData = attachmentData;
        object.attachmentPlayer = player;

        object.notifyStreaming = true;

        return object;
    }

    detachWeaponsAll(remoteId) {
        var player = mp.players.atRemoteId(remoteId);
        if (player == null) 
            return;

        if (!player.hasOwnProperty("__weapons")) 
            return;

        player.__weapons.forEach(weapon => {
            if (weapon != null) 
                weapon.destroy();
        });
    
        player.__weapons = new Array(this.COUNT_OF_SLOTS).fill(null);
    }

    onStream(entity) {
        if (entity.type === 'player' && entity != localPlayer)  {
            const data = entity.getVariable(this.DATA_NAME);
            if (data != null) {
                this.attachWeapons(entity, JSON.parse(data));
            }
        }

        if (entity.type === 'object' && entity.hasOwnProperty("attachmentData") && entity.attachmentPlayer != null) {
            entity.setCollision(false, true);

            const position = entity.attachmentData.PosOffset;
            const rotation = entity.attachmentData.RotOffset;
            const boneID = entity.attachmentPlayer.getBoneIndex(entity.attachmentData.Bone);

            for (const componentData of entity.attachmentData.ComponentsData) {
                mp.game.weapon.giveWeaponComponentToWeaponObject(entity.handle >> 0, componentData >> 0);
            }

            entity.attachTo(entity.attachmentPlayer.handle, boneID, position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, false, false, false, false, 0, true);
        
            mp.game.weapon.requestWeaponHighDetailModel(entity.handle);
        }
    }

    onStreamOut(entity) {
        if (entity.type == 'player' && entity != localPlayer) 
            this.detachWeaponsAll(entity.remoteId);
    }

    onTick() {
        if (!global.loggedin || !localPlayer.hasOwnProperty("__currentDimension") || localPlayer.__currentDimension == localPlayer.dimension) 
            return;
       
        this.detachWeaponsAll(localPlayer.remoteId);

        const data = localPlayer.getVariable(this.DATA_NAME);
        if (data != null) 
            this.attachWeapons(localPlayer, JSON.parse(data));

        localPlayer.__currentDimension = localPlayer.dimension;
    }

    onReady() {
        localPlayer.__currentDimension = localPlayer.dimension;
    }
}