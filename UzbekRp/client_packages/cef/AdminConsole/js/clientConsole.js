const localPlayer = mp.players.local;

global.adminLevel = 0;
global.startALogin = 0;
global.AdminAuthSuccessv2 = false;
global.isConsoleOpen = false;
global.isConsoleOpeniiss = false;
global.consoleBrowser = null;

function syncConsoleBrowser() {
  global.consoleBrowser = global.mainBrowser || global.consoleBrowser || null;
}

function adminConsoleCanUseKey() {
  return global.loggedin === true && global.chatActive !== true && global.startALogin === 1;
}

function adminConsoleCef(code) {
  syncConsoleBrowser();
  try {
    if (typeof mp !== "undefined" && mp.gui && typeof mp.gui.emmit === "function") {
      mp.gui.emmit(code);
      return true;
    }
  } catch (e) {}
  const browser = global.consoleBrowser;
  if (browser && mp.browsers.exists(browser)) {
    try {
      browser.execute(code);
      return true;
    } catch (e) {}
  }
  return false;
}

function consoleExecute(code) {
  return adminConsoleCef(code);
}

function consoleEmmit(code) {
  return adminConsoleCef(code);
}

function consoleTriggerBrowser(eventName, data) {
  syncConsoleBrowser();
  const browser = global.consoleBrowser;
  if (browser && global.rpc && typeof global.rpc.triggerBrowser === "function") {
    try {
      global.rpc.triggerBrowser(browser, eventName, data);
      return;
    } catch (e) {}
  }
  const payload = JSON.stringify(data === undefined ? null : data);
  adminConsoleCef(`try{if(typeof rpc!=="undefined"&&rpc.trigger)rpc.trigger(${JSON.stringify(eventName)},${payload});}catch(e){}`);
}

function adminConsoleShowCursor(show) {
  const visible = !!show;
  if (visible) {
    if (typeof global.menuOpen === "function") global.menuOpen();
  } else if (typeof global.menuClose === "function") {
    global.menuClose();
  }
  try {
    mp.gui.cursor.show(visible, visible);
    mp.gui.cursor.visible = visible;
  } catch (e) {}
}

function adminConsoleRunOpen(clearPass) {
  const admm = localPlayer.getVariable("ALVL") || global.adminLevel || global.adminLVL || 0;
  const shouldClearPass = clearPass === true ? "true" : "false";
  adminConsoleCef(`
    (async function(){
      try {
        if (window.AdminConsoleLoader) await AdminConsoleLoader.ensureLoaded();
        if (typeof console_setAdminLevel === "function") console_setAdminLevel(${admm});
        if (typeof adminConsole === "undefined" || !adminConsole.app) return;
        const wasOpen = adminConsole.app.open;
        adminConsole.app.open = true;
        if (!adminConsole.app.auth && ${shouldClearPass} && !wasOpen) {
          adminConsole.app.form.pass = "";
        }
        if (!adminConsole.app.auth) {
          adminConsole.app.$nextTick(function(){
            if (adminConsole.app.$refs.iPass) adminConsole.app.$refs.iPass.focus();
          });
        } else if (adminConsole.app.$refs.currentTab && adminConsole.app.$refs.currentTab.onOpen) {
          adminConsole.app.$refs.currentTab.onOpen();
        }
      } catch (e) {}
    })();
  `);
}

let adminConsoleWakeGen = 0;

function clearAdminConsoleWakeTimers() {
  adminConsoleWakeGen += 1;
}

function scheduleAdminConsoleWake() {
  clearAdminConsoleWakeTimers();
  adminConsoleRunOpen(true);
  const gen = adminConsoleWakeGen;
  [400, 900, 1600].forEach((ms) => {
    setTimeout(() => {
      if (!global.isConsoleOpeniiss || gen !== adminConsoleWakeGen) return;
      adminConsoleRunOpen(false);
    }, ms);
  });
}

function adminConsoleOpenMenu() {
  global.isConsoleOpen = true;
  global.isConsoleOpeniiss = true;
  adminConsoleShowCursor(true);
  scheduleAdminConsoleWake();
}

function adminConsoleCloseMenu() {
  global.isConsoleOpen = false;
  global.isConsoleOpeniiss = false;
  global.isFocusInput = false;
  clearAdminConsoleWakeTimers();
  adminConsoleCef(`try{if(typeof adminConsole!=="undefined"&&adminConsole.app)adminConsole.app.open=false;if(typeof adminConsole!=="undefined"&&adminConsole.modal)adminConsole.modal.open=false;if(typeof adminConsole!=="undefined"&&adminConsole.historyModal)adminConsole.historyModal.open=false;}catch(e){}`);
  adminConsoleShowCursor(false);
}

function adminConsoleToggleMenu() {
  if (!adminConsoleCanUseKey()) return;
  if (global.isConsoleOpeniiss) adminConsoleCloseMenu();
  else adminConsoleOpenMenu();
}

function adminConsoleToggleAsync() {
  adminConsoleToggleMenu();
}

const adminConsoleRpcPending = new Map();
let adminConsoleRpcSeq = 0;

function adminConsoleRpcCall(eventName, args) {
  return new Promise((resolve, reject) => {
    const reqId = ++adminConsoleRpcSeq;
    adminConsoleRpcPending.set(reqId, { resolve, reject });
    try {
      const payload = args === undefined ? "null" : JSON.stringify(args);
      mp.events.callRemote("server.adminConsole.rpc", reqId, eventName, payload);
    } catch (e) {
      adminConsoleRpcPending.delete(reqId);
      reject(String(e || "RPC error"));
      return;
    }
    setTimeout(() => {
      if (!adminConsoleRpcPending.has(reqId)) return;
      adminConsoleRpcPending.delete(reqId);
      reject("Timeout");
    }, 20000);
  });
}
global.adminConsoleRpcCall = adminConsoleRpcCall;

mp.events.add("client.adminConsole.rpcResult", (reqId, json) => {
  const pending = adminConsoleRpcPending.get(reqId);
  if (!pending) return;
  adminConsoleRpcPending.delete(reqId);
  try {
    pending.resolve(json ? JSON.parse(json) : { error: false, data: true });
  } catch (e) {
    pending.reject(String(e || "Bad RPC response"));
  }
});

const ADMIN_CONSOLE_SERVER_EVENTS = [
  "server_adminConsole_command",
  "server_adminConsole_playerAction",
  "server_adminConsole_getPlayerData",
  "server_adminConsole_getPlayerPunishmentHistory",
  "server_adminConsole_management_biz_getData",
  "server_adminConsole_management_biz_getList",
  "server_adminConsole_management_biz_restoreProduct",
  "server_adminConsole_management_biz_sellToGov",
  "server_adminConsole_management_biz_giveTo",
  "server_adminConsole_management_biz_resetDef",
  "server_adminConsole_management_biz_setRentTax",
  "server_adminConsole_management_gangZone_create",
  "server_adminConsole_management_gangZone_getData",
  "server_adminConsole_management_gangZone_updateData",
  "server_adminConsole_management_gangZone_setPoint",
  "server_adminConsole_management_gangZone_setFaction",
  "server_adminConsole_management_gangZone_teleport",
  "server_adminConsole_management_gangZone_delete",
  "server_adminConsole_management_whiteList_get",
  "server_reportSystem_getReportList",
  "server_reportSystem_getReportData",
  "server_reportSystem_sendMessageToReport",
  "server_reportSystem_deleteReport",
  "server_adminConsole_setGps",
  "server_adminConsole_vehicle_goto",
  "server_adminConsole_vehicle_gethere",
  "server_adminConsole_vehicle_delete"
];

ADMIN_CONSOLE_SERVER_EVENTS.forEach((eventName) => {
  try {
    global.rpc.register(eventName, async (args) => adminConsoleRpcCall(eventName, args));
  } catch (e) {}
});

try {
  global.rpc.register("client.adminConsole.remoteCall", async (payload) => {
    try {
      let eventName = payload;
      let args = undefined;
      if (Array.isArray(payload)) {
        eventName = payload[0];
        args = payload.length > 1 ? payload[1] : undefined;
      }
      return await adminConsoleRpcCall(eventName, args);
    } catch (e) {
      return { error: true, errorText: String(e || "Ошибка") };
    }
  });
} catch (e) {}

const ADMIN_CONSOLE_TRIGGER_EVENTS = [
  "server_adminConsole_chat_sendText",
  "server_adminConsole_test_client",
  "server_adminConsole_test_resetClothes",
  "server_adminConsole_vehicle_create"
];

ADMIN_CONSOLE_TRIGGER_EVENTS.forEach((eventName) => {
  try {
    global.rpc.register(eventName, (...args) => {
      adminConsoleTriggerRemote(eventName, ...args);
    });
  } catch (e) {}
});

function adminConsolePushVehicleList(json) {
  try {
    let vehicles = typeof json === "string" ? JSON.parse(json) : json;
    if (typeof vehicles === "string") vehicles = JSON.parse(vehicles);
    if (!Array.isArray(vehicles)) vehicles = [];
    consoleTriggerBrowser("client_browser_adminConsole_loadVehicleList", vehicles);
  } catch (e) {}
}

// Server uses Trigger.ClientEvent — must be mp.events, not rpc.on
mp.events.add("client_browser_adminConsole_loadVehicleList", adminConsolePushVehicleList);
try { global.rpc.on("client_browser_adminConsole_loadVehicleList", adminConsolePushVehicleList); } catch (e) {}

mp.events.add("client.adminConsole.openHistory", (uuid) => {
  const id = Number(uuid) || 0;
  if (!id) return;
  adminConsoleCef(`
    (async function(){
      try {
        if (window.AdminConsoleLoader) await AdminConsoleLoader.ensureLoaded();
        if (typeof loadAndShowPlayerHistory === "function") loadAndShowPlayerHistory(${id});
      } catch (e) {}
    })();
  `);
});

mp.events.add("AdminAuthSuccess", () => {
  if (!global.loggedin || global.chatActive) return;
  const admm = localPlayer.getVariable("ALVL") || global.adminLVL || 0;
  consoleExecute(`console_setAdminLevel(${admm});`);
  global.adminLevel = admm;
  global.AdminAuthSuccessv2 = true;
  mp.events.call("client:ConsoleInitialCommands");
  mp.events.call("client:ConsoleInitialTeleports");
  mp.events.callRemote("server_adminConsole_vehicle_requestList");
});

mp.events.add("client:ConsoleInitialCommands", () => {
  mp.events.callRemote("server.adminConsole.requestCommands");
});

mp.events.add("client.adminConsole.loadCommands", (json) => {
  try {
    let commands = typeof json === "string" ? JSON.parse(json) : json;
    if (typeof commands === "string") commands = JSON.parse(commands);
    if (!Array.isArray(commands)) commands = [];
    consoleTriggerBrowser("client_browser_adminConsole_loadCommand", commands);
  } catch (e) {}
});

mp.events.add("client:ConsoleInitialTeleports", () => {
  try {
    mp.events.callRemote("server.adminConsole.requestTeleportMenu");
  } catch (e) {
    consoleTriggerBrowser("client_browser_adminConsole_setTeleportMenu", []);
  }
});

mp.events.add("client:AdminPassEnter", (e) => {
  mp.events.callRemote("server:AdminPassEnter", e);
});

mp.events.add("server:AdminPassResponse", () => {
  consoleEmmit("adminConsole.console_resolve(true);");
});

mp.events.add("console_notifyError", (e) => {
  const message = JSON.stringify(String(e || ""));
  consoleEmmit(`adminConsole.notifyError(${message});`);
  consoleEmmit(`try{if(typeof adminConsole!=="undefined"&&adminConsole.app&&!adminConsole.app.auth)adminConsole.app.form.pass="";}catch(e){}`);
});

mp.events.add("client_adminConsole_ALogin", () => {
  global.startALogin = 1;
  global.startAdminAuth = true;
  const admm = localPlayer.getVariable("ALVL") || global.adminLVL || 0;
  global.adminLevel = admm;
  syncConsoleBrowser();
  consoleExecute(`console_setAdminLevel(${admm});`);
  if (global.AdminAuthSuccessv2 === true) {
    adminConsoleOpenMenu();
    return;
  }
  consoleEmmit(`try{if(typeof adminConsole!=="undefined"&&adminConsole.app){adminConsole.app.auth=false;adminConsole.app.form.pass="";}}catch(e){}`);
  adminConsoleOpenMenu();
  try {
    mp.gui.chat.push("!{00FF00}Админ-консоль: введите пароль.");
  } catch (e) {}
});

mp.events.add("client_adminConsole_ALogout", () => {
  global.startALogin = 0;
  global.AdminAuthSuccessv2 = false;
  global.esptoggle = 0;
  adminConsoleCloseMenu();
});

const ADMIN_CONSOLE_REMOTE_ONLY_EVENTS = new Set([
  "server_adminConsole_chat_sendText",
  "server_adminConsole_vehicle_create",
  "server_adminConsole_vehicle_requestList",
  "server_adminConsole_test_client",
  "server_adminConsole_test_resetClothes"
]);

function adminConsoleTriggerRemote(eventName, ...args) {
  const name = String(eventName || "");
  if (!name) return false;

  if (ADMIN_CONSOLE_REMOTE_ONLY_EVENTS.has(name)) {
    if (name === "server_adminConsole_vehicle_create" && args.length === 1 && typeof args[0] === "object") {
      args[0] = JSON.stringify(args[0]);
    }
    mp.events.callRemote(name, ...args);
    return true;
  }

  if (name.indexOf("server_adminConsole") === 0 || name.indexOf("server_reportSystem") === 0) {
    const payload = args.length <= 1 ? args[0] : args;
    adminConsoleRpcCall(name, payload).catch(function () {});
    return true;
  }

  mp.events.callRemote(name, ...args);
  return true;
}

try {
  global.rpc.register("client.adminConsole.triggerRemote", (payload) => {
    try {
      if (Array.isArray(payload)) {
        return adminConsoleTriggerRemote(payload[0], ...payload.slice(1));
      }
      return adminConsoleTriggerRemote(payload);
    } catch (e) {
      return false;
    }
  });
} catch (e) {}

mp.events.add("AdminConsoleChatEvent", (text) => {
  adminConsoleTriggerRemote("server_adminConsole_chat_sendText", text);
});

function adminConsoleTeleportTarget(target) {
  let x;
  let y;
  let z;
  if (typeof target === "string") {
    const parts = target.split(",").map((v) => parseFloat(String(v).trim()));
    x = parts[0];
    y = parts[1];
    z = parts[2];
  } else if (target && typeof target === "object") {
    x = parseFloat(target.x);
    y = parseFloat(target.y);
    z = parseFloat(target.z);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
  localPlayer.setCoordsNoOffset(x, y, z, false, false, false);
}

mp.events.add("client_console_teleport", adminConsoleTeleportTarget);

mp.events.add("client_adminConsole_putInVehicle", (vehId) => {
  try {
    const id = parseInt(vehId, 10);
    if (!Number.isFinite(id)) return;
    let target = null;
    mp.vehicles.forEach((veh) => {
      if (target) return;
      if (veh.remoteId === id || veh.id === id) target = veh;
    });
    if (target && mp.vehicles.exists(target)) {
      localPlayer.taskEnterVehicle(target.handle, 5000, -1, 2, 1, 0);
    }
  } catch (e) {}
});

const ADMIN_CONSOLE_KEY = (global.Keys && global.Keys.VK_OEM_3) ? global.Keys.VK_OEM_3 : 192;

mp.keys.bind(ADMIN_CONSOLE_KEY, false, () => {
  adminConsoleToggleMenu();
});

mp.keys.bind(115, false, function () {
  if (global.adminLevel <= 0) return;
  mp.events.callRemote("server_adminConsole_command", "fly", 1);
});

mp.keys.bind(116, false, function () {
  if (global.adminLevel <= 0) return;
  const coords = typeof global.GetWaypointCoords === "function" ? global.GetWaypointCoords() : null;
  if (coords) localPlayer.setCoordsNoOffset(coords.x, coords.y, coords.z + 1, false, false, false);
});

mp.events.add("client_adminConsole_runTestCode", (code) => {
  try {
    // eslint-disable-next-line no-eval
    eval(String(code || ""));
  } catch (e) {
    if (typeof global.notifyError === "function") global.notifyError(String(e || "Ошибка выполнения кода"));
  }
});

try {
  global.rpc.register("api.player.getPosition", () => {
    const pos = localPlayer.position;
    return { x: pos.x, y: pos.y, z: pos.z };
  });
} catch (e) {}

try {
  global.rpc.register("api.player.getWaypointPosition", () => {
    const coords = typeof global.GetWaypointCoords === "function" ? global.GetWaypointCoords() : null;
    if (!coords) return null;
    return { x: coords.x, y: coords.y, z: coords.z };
  });
} catch (e) {}

if (!mp.api) mp.api = {};
if (!mp.api.player) mp.api.player = {};
mp.api.player.getWaypointPosition = () => {
  const coords = typeof global.GetWaypointCoords === "function" ? global.GetWaypointCoords() : null;
  return coords ? { x: coords.x, y: coords.y, z: coords.z } : null;
};

global.rpc.register("client_console_getMyCoords", function () {
  const veh = localPlayer.vehicle;
  if (veh) {
    const { x: b, y: c, z: d } = veh.position;
    return { ground: `${b.toFixed(2)}, ${c.toFixed(2)}, ${d.toFixed(2)}`, standart: `${b.toFixed(2)}, ${c.toFixed(2)}, ${d.toFixed(2)}`, rot: veh.getHeading().toFixed(2) };
  }
  const { x: px, y: py, z: pz } = localPlayer.position;
  return { ground: `${px.toFixed(2)}, ${py.toFixed(2)}, ${(pz - 1).toFixed(2)}`, standart: `${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}`, rot: localPlayer.getHeading().toFixed(2), gameData: localPlayer.position };
});

global.rpc.on("client_console_setClothes", function (a) {
  if (a.component <= 0) localPlayer.setPropIndex(-1 * a.component, a.id, a.color, true);
  else localPlayer.setComponentVariation(a.component, a.id, a.color, 2);
});

function consoleSetLocalModel(a) {
  const model = typeof a === "string" ? a : (a && a.model) || a;
  if (!model) return;
  localPlayer.model = mp.game.joaat(String(model));
}
mp.events.add("client_console_setLocalModel", consoleSetLocalModel);
try { global.rpc.on("client_console_setLocalModel", consoleSetLocalModel); } catch (e) {}

mp.events.add("client_weather_setSpecialWeather", (a) => {
  specialWeather = a;
  if ("" == specialWeather) mp.game.gameplay.setWeatherTypeNowPersist("CLEAR");
  else mp.game.gameplay.setWeatherTypeNowPersist(specialWeather);
});

var camera = null;
global.rpc.register("client_console_setCameraToPlayer", function (a) {
  var b = localPlayer.position, c = { Angle: localPlayer.getRotation(2).z + (1 == a ? 90 : -90), Dist: 1, Height: 0.6 }, d = function (a, b, c) {
    return b *= 0.0174533, a.y += c * Math.sin(b), a.x += c * Math.cos(b), a;
  }(new mp.Vector3(b.x, b.y, b.z + c.Height), c.Angle, c.Dist);
  if (camera) camera.destroy();
  camera = mp.cameras.new("default", d, new mp.Vector3(0, 0, 0), 80);
  camera.pointAtCoord(b.x, b.y, b.z);
  camera.setActive(true);
  mp.game.cam.renderScriptCams(true, true, 500, true, false);
  return { position: { x: parseFloat(d.x.toFixed(2)), y: parseFloat(d.y.toFixed(2)), z: parseFloat(d.z.toFixed(2)) }, point: { x: parseFloat(b.x.toFixed(2)), y: parseFloat(b.y.toFixed(2)), z: parseFloat(b.z.toFixed(2)) } };
});

global.rpc.on("client_console_flyCamera", function (a) {
  mp.game.cam.renderScriptCams(false, false, 0, true, false);
  if (camera) camera.destroy();
  camera = mp.cameras.new("default", new mp.Vector3(parseFloat(a.x), parseFloat(a.y), parseFloat(a.z)), new mp.Vector3(0, 0, 0), 80);
  camera.pointAtCoord(parseFloat(a.rx), parseFloat(a.ry), parseFloat(a.rz));
  camera.setActive(true);
  mp.game.cam.renderScriptCams(true, true, parseInt(a.d), true, false);
});

global.rpc.on("client_console_setCamera", function (a) {
  if (!camera) return;
  camera.destroy();
  camera = mp.cameras.new("default", new mp.Vector3(a.position.x, a.position.y, a.position.z), new mp.Vector3(a.rot.x, a.rot.y, a.rot.z), 60);
  camera.pointAtCoord(a.point.x, a.point.y, a.point.z);
  camera.setActive(true);
  mp.game.cam.renderScriptCams(true, true, 300, true, false);
});

global.rpc.on("client_console_resetCamera", function () {
  mp.game.cam.renderScriptCams(false, false, 0, true, false);
  if (camera) { camera.destroy(); camera = null; }
});

global.rpc.on("client_console_teleport", adminConsoleTeleportTarget);

let specPlayer = null;
mp.events.add("client_admin_spec", (a) => {
  mp.events.remove("render", specRenderEvent);
  if (-1 === a) return;
  specPlayer = mp.players.atRemoteId(a);
  localPlayer.freezePosition(true);
  mp.events.add("render", specRenderEvent);
});

const specRenderEvent = () => {
  if (!mp.players.exists(specPlayer)) {
    global.rpc.triggerClient("clientFunc_notifyError", "Человек вышел из игры");
    mp.events.callRemote("server_admin_recon_off");
    mp.events.call("client_admin_spec", -1);
    return;
  }
  if (0 === specPlayer.handle) {
    if (global.actionAntiFlood && global.actionAntiFlood("server_admin_recon_reset", 1500)) {
      mp.events.callRemote("server_admin_recon_reset", specPlayer.remoteId);
    }
    return;
  }
  const { x: a, y: b, z: c } = specPlayer.position;
  localPlayer.freezePosition(true);
  localPlayer.setCoordsNoOffset(a, b, c + 3, false, false, false);
  mp.game.invoke("0x8BBACBF51DA047A8", specPlayer.handle);
};

mp.events.add("client_console_startCreateObject", (a) => {
  consoleEmmit("console_toggle();");
  mp.events.call("client_mapEditor_startAddObjectClient", "__client_console_endCreateObject", a);
});

mp.events.add("__client_console_endCreateObject", (a, b, c, d, e, f) => {
  if (a === undefined) {
    consoleEmmit("console_toggle();");
    return;
  }
  consoleEmmit(`console_setLastCreatedObjectCoords(${parseFloat(a.toFixed(2))}, ${parseFloat(b.toFixed(2))}, ${parseFloat(c.toFixed(2))}, ${parseFloat(d.toFixed(2))}, ${parseFloat(e.toFixed(2))}, ${parseFloat(f.toFixed(2))});`);
  consoleEmmit("console_toggle();");
});

global.rpc.register("client_console_actionObjectGetCoords", () => [
  mp.players.local.position.x,
  mp.players.local.position.y,
  mp.players.local.position.z - 1,
  mp.players.local.getHeading()
]);

mp.events.add("client_console_actionObjectTest", (a, b, c, d, e, f) => {
  mp.players.local.freezePosition(true);
  mp.players.local.setCollision(true, true);
  mp.players.local.setHeading(d);
  mp.players.local.setCoordsNoOffset(a, b, c, false, false, false);
  if ("" !== e) {
    if (!mp.game.streaming.hasAnimDictLoaded(e)) {
      mp.game.streaming.requestAnimDict(e);
      while (!mp.game.streaming.hasAnimDictLoaded(e)) mp.game.wait(0);
    }
    mp.players.local.taskPlayAnim(e, f, 1, 0, -1, 1, 1, false, false, false);
  }
});

mp.events.add("client_console_actionObjectReset", () => {
  mp.players.local.freezePosition(false);
  mp.players.local.setCollision(true, false);
  mp.players.local.clearTasksImmediately();
});

function adminConsoleCanNotify() {
  return global.AdminAuthSuccessv2;
}

mp.events.add("c_admin_report", (...args) => {
  if (!adminConsoleCanNotify()) return;
  // Новый серверный формат: reportId, author, message. Оставляем поддержку
  // старого пятиаргументного события для совместимости с другими ресурсами.
  const reportId = args.length >= 5 ? args[1] : args[0];
  const author = args.length >= 5 ? args[2] : args[1];
  const message = args.length >= 5 ? args[4] : args[2];
  consoleEmmit(`console_reportNewMessage(${Number(reportId)}, '${escape(author || '')}', '${escape(message || '')}');`);
  consoleEmmit("console_reportRefresh();");
});

mp.events.add("c_admin_report_a", (a, b, c, d) => {
  if (!adminConsoleCanNotify()) return;
  consoleEmmit(`console_reportNewMessage(${a}, '${escape(c)}', '${escape(d)}');`);
  consoleEmmit("console_reportRefresh();");
});

mp.events.add("c_admin_notify", (a, b) => {
  if (!adminConsoleCanNotify()) return;
  consoleEmmit(`console_notify('${escape(a)}', '${escape(b)}');`);
});

mp.events.add("c_admin_chat", (a) => {
  if (!adminConsoleCanNotify()) return;
  consoleEmmit(`console_adminChat('${escape(a)}');`);
});

mp.events.add("c_admin_log", (a) => {
  if (!adminConsoleCanNotify()) return;
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  consoleEmmit(`console_adminLog('${escape(`[${stamp}] ${a}`)}');`);
});

mp.events.add("c_admin_clog", (a, b, c, d) => {
  if (!adminConsoleCanNotify()) return;
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  consoleEmmit(`console_adminLog('${escape(`[${stamp}] ${b}[${a}] использует команду ${c} [${d}]`)}');`);
});

mp.events.add("c_admin_klog", (a, b, c, d, e) => {
  if (!adminConsoleCanNotify()) return;
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  consoleEmmit(`console_adminKillLog('${escape(`[${stamp}] ${a}[${b}] убил ${c}[${d}] - ${String(e)}`)}');`);
});

mp.events.add("c_admin_alog", (a, b, c, d) => {
  if (!adminConsoleCanNotify()) return;
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  consoleEmmit(`console_playerAuthLog('${escape(`[${stamp}] ${b}[${a}] S: ${c} L: ${d}`)}');`);
});

mp.events.add("c_admin_cheatl", (a, b, c, d) => {
  if (!adminConsoleCanNotify()) return;
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  consoleEmmit(`console_antiCheatLog('${escape(`[${stamp}] ID: ${a} S: ${b} L: ${c} - ${d}`)}');`);
});

global.rpc.register("client_getGlobalValue", (key) => {
  if (key === "adminLevel") return global.adminLevel || 0;
  if (key === "startAdminAuth") return global.startALogin === 1;
  if (key === "isAuth") return global.AdminAuthSuccessv2 === true;
  if (key === "isChatOpen") return global.chatActive === true;
  if (key === "isConsoleOpen") return global.isConsoleOpen === true;
  return false;
});

global.rpc.register("client_setGlobalValue", (args) => {
  const [key, val] = Array.isArray(args) ? args : [args, undefined];
  if (key === "isConsoleOpen") {
    global.isConsoleOpen = !!val;
    global.isConsoleOpeniiss = !!val;
  } else if (key === "isChatOpen") {
    // playermenu.js registers the same RPC first but this file loads after
    // (client_packages/index.js) and wins — without this branch CEF chat RPC is ignored.
    global.chatActive = !!val;
    global.isChatOpen = !!val;
    if (val) {
      if (typeof global.menuOpen === "function") global.menuOpen();
    } else if (typeof global.menuClose === "function") {
      global.menuClose();
    }
  } else if (key === "startAdminAuth" && val) {
    mp.events.call("client_adminConsole_ALogin");
  }
});

global.rpc.register("client_cursor_status", (visible) => {
  const show = !!visible;
  if (show) {
    if (typeof global.menuOpen === "function") global.menuOpen();
  } else if (typeof global.menuClose === "function") {
    global.menuClose();
  }
  mp.gui.cursor.show(show, show);
  mp.gui.cursor.visible = show;
});

global.rpc.register("client_gangZone_findMy", async () => {
  try {
    const pos = localPlayer.position;
    const result = await adminConsoleRpcCall("server_adminConsole_management_gangZone_findAtPos", [pos.x, pos.y, pos.z]);
    if (result && !result.error && typeof result.data === "number") return result.data;
  } catch (e) {}
  return -1;
});

global.rpc.register("clientFunc_notifyError", (text) => {
  if (typeof global.notifyError === "function") global.notifyError(text);
});

global.rpc.register("clientFunc_notifySuccess", (text) => {
  if (typeof global.notifySuccess === "function") global.notifySuccess(text);
});

global.rpc.on("client_browser_adminConsole_setTeleportMenu", (list) => {
  consoleTriggerBrowser("client_browser_adminConsole_setTeleportMenu", list || []);
});

mp.events.add("client.adminConsole.teleportMenu", (json) => {
  try {
    const list = typeof json === "string" ? JSON.parse(json) : json;
    consoleTriggerBrowser("client_browser_adminConsole_setTeleportMenu", list || []);
  } catch (e) {}
});

mp.events.add("client:AuthInit", () => {
  syncConsoleBrowser();
});

mp.events.add("client.init", () => {
  syncConsoleBrowser();
});
