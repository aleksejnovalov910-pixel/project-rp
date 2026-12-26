// downtown farm.js uses mp.attachmentMngr; Life5RP has mp.attachments
if (!mp.attachmentMngr) {
    mp.attachmentMngr = {
        attachments: mp.attachments.attachments,

        register(id, model, boneName, offset, rotation) {
            // Force-register: Life5RP attachments.register skips models not yet in cdimage
            let rid = id, rmodel = model;
            if (typeof rid === 'string') rid = mp.game.joaat(rid);
            if (typeof rmodel === 'string') rmodel = mp.game.joaat(rmodel);
            if (!mp.attachments.attachments) mp.attachments.attachments = {};
            if (!mp.attachments.attachments.hasOwnProperty(rid)) {
                mp.attachments.attachments[rid] = {
                    id: rid,
                    model: rmodel,
                    offset,
                    rotation,
                    boneName,
                    fixedRot: true,
                };
            }
            return true;
        },
        unregister(id) {
            return mp.attachments.unregister(id);
        },
        addFor(entity, id) {
            return mp.attachments.addFor(entity, id);
        },
        removeFor(entity, id) {
            return mp.attachments.removeFor(entity, id);
        },
        initFor(entity) {
            return mp.attachments.initFor(entity);
        },
        shutdownFor(entity) {
            return mp.attachments.shutdownFor(entity);
        },
        addClient(entity, id) {
            if (!entity.__attachmentObjects) entity.__attachmentObjects = {};
            return mp.attachments.addFor(entity, id);
        },
        addClientByFakeId(entity, realId, fakeId) {
            if (!entity.__attachmentObjects) entity.__attachmentObjects = {};
            const p = mp.attachments.addFor(entity, realId);
            if (entity.__attachmentObjects && entity.__attachmentObjects[realId] != null) {
                entity.__attachmentObjects[fakeId] = entity.__attachmentObjects[realId];
                delete entity.__attachmentObjects[realId];
            }
            return p;
        },
        getObject(entity, id) {
            if (entity.__attachmentObjects && entity.__attachmentObjects.hasOwnProperty(id)) {
                const obj = entity.__attachmentObjects[id];
                if (mp.objects.exists(obj)) return obj;
            }
            return null;
        },
        getAttachments() {
            return Object.assign({}, mp.attachments.attachments || {});
        },
    };
}
