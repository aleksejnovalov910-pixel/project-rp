const ADMIN_COMMANDS_META = {
    closeLabel: 'Закрыть',
    vehiclesEmpty: 'Список пуст',
    inputPlaceholder: 'Введите значение',
};

let adminMenuContext = {
    action: null,
    targetId: null,
    fractionId: null,
    fractionName: null,
    query: null,
    rank: null,
    vehicleAction: null,
};

function getAdminMenuMeta() {
    return {
        closeLabel: translateText(ADMIN_COMMANDS_META.closeLabel),
        vehiclesEmpty: translateText(ADMIN_COMMANDS_META.vehiclesEmpty),
        inputPlaceholder: translateText(ADMIN_COMMANDS_META.inputPlaceholder),
    };
}

function setAdminMenuContext(patch) {
    adminMenuContext = { ...adminMenuContext, ...(patch || {}) };
}

function resetAdminMenuContext() {
    adminMenuContext = {
        action: null,
        targetId: null,
        fractionId: null,
        fractionName: null,
        query: null,
        rank: null,
        vehicleAction: null,
    };
}

global.getAdminMenuMeta = getAdminMenuMeta;
global.setAdminMenuContext = setAdminMenuContext;
global.resetAdminMenuContext = resetAdminMenuContext;
global.getAdminMenuContext = () => ({ ...adminMenuContext });
