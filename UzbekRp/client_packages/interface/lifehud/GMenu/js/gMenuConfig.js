window.GMenuFactionType = {
  POLICE: 1,
  ARMY: 2,
  GANG: 3,
  MAFIA: 4,
  NEWS: 5,
  CITY: 6,
  EMS: 7,
  PRISON: 9
};

window.GMenuDefaults = {
  type: "vehicle",
  playerFaction: "",
  playerFactionType: 0,
  playerFactionCustomItems: [],
  jobId: -1,
  familyId: -1,
  familyFuncs: [],
  isPlayerInPrison: false,
  isTargetDeath: false,
  isTargetInCuff: false,
  itemInHandOffers: [],
  door: false,
  trunk: false,
  hood: false,
  maxSeatCount: 4,
  dimension: 0,
  isTheftForPlayer: false,
  isBoatTrailer: false,
  isPlayerInWater: false,
  atGasStation: false,
  inVehicle: false
};

window.GMenuContext = Object.assign({}, window.GMenuDefaults);

window.gmenuHasFractionAccess = function gmenuHasFractionAccess(accessId) {
  if (!accessId) return true;
  if (window.__gmenuIsLeader) return true;
  if (!window.fractionAccessIds || !Array.isArray(window.fractionAccessIds)) return true;
  return window.fractionAccessIds.includes(Number(accessId));
};

window.GMenuConfig = {
  iconPath: "lifehud/GMenu/Icons/",
  onAction(actionId, payload) {
    // ponytail: default onAction must reach the client even if gmenu-bridge.js /
    // gmenu-boot.js fail to load (stale bundle, script load error). Those two
    // override this with their own mp.trigger wrapper when they load; this is
    // the fallback that keeps clicks working without them.
    var ctx = payload && (payload.type || payload.targetRemoteId != null)
      ? payload
      : (window.GMenuContext || {});
    var data = "";
    try { data = JSON.stringify(ctx); } catch (e) { data = "{}"; }
    var sent = false;
    try {
      if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
        mp.trigger("client.lifehud.gmenu.action", String(actionId), data);
        sent = true;
      } else if (typeof window.mp !== "undefined" && typeof window.mp.trigger === "function") {
        window.mp.trigger("client.lifehud.gmenu.action", String(actionId), data);
        sent = true;
      }
    } catch (e) {
      console.error("[GMenu] onAction mp.trigger failed", actionId, e);
    }
    if (!sent) {
      // Demo / standalone page (no mp) — keep the visual log.
      const log = document.getElementById("actionLog");
      const line = `[${new Date().toLocaleTimeString()}] ${actionId} ${payload ? JSON.stringify(payload) : ""}`;
      if (log) {
        log.textContent = line + "\n" + log.textContent;
      }
      console.log("GMenu action:", actionId, payload);
    }
  }
};

window.lifeHudT = function lifeHudT(s) {
  if (s == null || s === "") return s;
  const map = window.__lifeHudI18n;
  if (map && Object.prototype.hasOwnProperty.call(map, s)) return map[s];
  const m = /^(\d+) место$/.exec(String(s));
  if (m && map && map["{0} место"]) return map["{0} место"].replace("{0}", m[1]);
  return s;
};

function gAction(id) {
  return (ctx) => window.GMenuConfig.onAction(id, ctx);
}

function gSub(items) {
  return items
    .filter((x) => !x.access || (typeof window.gmenuHasFractionAccess === "function" && window.gmenuHasFractionAccess(x.access)))
    .map((x) => ({
    desc: window.lifeHudT(x.desc),
    ico: x.ico,
    when: x.when,
    onClick: x.action ? gAction(x.action) : x.onClick
  }));
}

window.GMenuItemDefs = {
  player: [
    {
      id: "social",
      title: "Предложения",
      ico: "suggestions.svg",
      when: () => true,
      subItems: (c) => {
        const list = [
          { desc: "Пожать руку", ico: "handshake.svg", onClick: gAction("server_player_sendFriendRequest") },
          { desc: "Поцеловать", ico: "kiss.svg", onClick: gAction("server_player_sendKissRequest") }
        ];
        if (!c.isTargetDeath && !c.isTargetInCuff) {
          list.push({ desc: "Покатать на спине", ico: "carry.svg", onClick: gAction("server_player_attachRequest") });
        } else {
          list.push({ desc: "Нести на плече", ico: "forced-carry.svg", onClick: gAction("server_player_attachRequest") });
        }
        if (c.itemInHandOffers) {
          c.itemInHandOffers.forEach((o) => {
            list.push({
              desc: o.desc,
              ico: o.ico || "gift.svg",
              onClick: gAction(o.action || "item_offer")
            });
          });
        }
        return list;
      }
    },
    {
      id: "heal",
      title: "Вылечить",
      ico: "heal.svg",
      when: () => true,
      subItems: () =>
        gSub([
          { desc: "Реанимировать", ico: "reanimation.svg", action: "server_faction_ems_superHeal" },
          { desc: "Перевязать", ico: "bandage.svg", action: "server_playerTarget_useBandage" },
          { desc: "Аптечка ПП", ico: "first-aid-kit.svg", action: "server_playerTarget_useAidKit" },
          { desc: "Аптечка EMS", ico: "ems-first-aid-kit.svg", action: "server_playerTarget_useMedicBox" }
        ])
    },
    {
      id: "faction_block",
      title: (c) => (c._crimeMenu ? "Криминал" : "Работа"),
      ico: (c) => (c._crimeMenu ? "crime-category.svg" : "work.svg"),
      when: (c) => c._factionSubItems && c._factionSubItems.length > 0,
      subItems: (c) => c._factionSubItems
    },
    {
      id: "family",
      title: "Организация",
      ico: "family.svg",
      when: (c) => c._familySubItems && c._familySubItems.length > 0,
      subItems: (c) => c._familySubItems
    },
    {
      id: "prison_crime",
      title: "Криминал",
      ico: "crime-category.svg",
      when: (c) => c.isPlayerInPrison,
      subItems: () => gSub([{ desc: "Пырнуть", ico: "knife.svg", action: "server_prison_knifeDamage" }])
    },
    {
      id: "crime_free",
      title: "Криминал",
      ico: "crime-category.svg",
      when: (c) => !c.isPlayerInPrison && !c.playerFaction && c.jobId !== 1 && c.jobId !== 2,
      subItems: () => gSub([{ desc: "Пырнуть", ico: "knife.svg", action: "server_prison_knifeDamage" }])
    },
    {
      id: "pay",
      title: "Дать деньги",
      ico: "give-money.svg",
      when: (c) => !c.isPlayerInPrison,
      subItems: () =>
        gSub([
          { desc: "100$", ico: "100.svg", action: "pay_100" },
          { desc: "250$", ico: "250.svg", action: "pay_250" },
          { desc: "500$", ico: "500.svg", action: "pay_500" },
          { desc: "1000$", ico: "1000.svg", action: "pay_1000" }
        ])
    },
    {
      id: "trade",
      title: "Обмен вещами",
      ico: "exchange.svg",
      when: (c) => !c.isPlayerInPrison,
      onClick: gAction("server_tradeSystem_sendRequest")
    },
    {
      id: "docs",
      title: "Документы",
      ico: "passport.svg",
      when: () => true,
      subItems: (c) => {
        const items = gSub([
          { desc: "Паспорт", ico: "passport-1.svg", action: "server_playerDoc_reqestTo" },
          { desc: "Тех. паспорт", ico: "car_passport.svg", action: "server_vehicle_showPassTo" }
        ]);
        if (c.isPlayerInPrison) {
          items.push({
            desc: "Личное дело",
            ico: "personal-note.svg",
            onClick: gAction("server_prison_showPrisonerData")
          });
        }
        return items;
      }
    },
    {
      id: "property",
      title: "Имущество",
      ico: "home.svg",
      when: (c) => !c.isPlayerInPrison,
      subItems: () =>
        gSub([
          { desc: "Прописать в дом", ico: "home_invite.svg", action: "server_house_sendGuestRequest" },
          { desc: "Продать бизнес", ico: "sell_business.svg", action: "server_business_control_sellToPlayer" },
          { desc: "Продать машину", ico: "sell_car.svg", action: "server_vehicle_sellCarToPlayer" },
          { desc: "Продать квартиру", ico: "sell_apartment.svg", action: "server_apartment_sellToPlayer" },
          { desc: "Продать дом", ico: "sell_house.svg", action: "server_house_sellToPlayer" }
        ])
    }
  ],
  vehicle: [
    {
      id: "doors",
      title: "Двери",
      desc: (c) => (c.door ? "Закрыть" : "Открыть"),
      ico: (c) => (c.door ? "door-close.svg" : "door-open.svg"),
      when: () => true,
      onClick: gAction("client_vehicle_toggleDoor")
    },
    {
      id: "seats",
      title: "Сесть",
      ico: "seat-car.svg",
      when: (c) => c.door && c.maxSeatCount > 1,
      subItems: (c) => {
        const seatCount = Math.min(Math.max(Number(c.maxSeatCount) || 2, 2), 6);
        const list = [];
        for (let seatNum = 1; seatNum <= seatCount; seatNum++) {
          list.push({
            desc: `${seatNum} место`,
            ico: `seat${seatNum}.svg`,
            onClick: gAction(`seat_${seatNum}`)
          });
        }
        return list;
      }
    },
    {
      id: "fuel",
      title: "Заправка",
      ico: "fuel.svg",
      when: (c) => !!c.atGasStation,
      onClick: gAction("server_vehicle_fuel")
    },
    {
      id: "veh_docs",
      title: "Документы",
      ico: "car_passport.svg",
      when: () => true,
      onClick: gAction("server_vehicle_showPass")
    },
    {
      id: "sell",
      title: "Продать",
      ico: "sell_car.svg",
      when: () => true,
      onClick: gAction("server_vehicle_sellCar")
    },
    {
      id: "other",
      title: "Прочее",
      ico: "car-other.svg",
      when: () => true,
      subItems: (c) => {
        const list = gSub([
          { desc: "Ремонт", ico: "repair.svg", action: "server_vehicle_useRepairKit" },
          { desc: "Снять номера", ico: "lic-plate-off.svg", action: "server_vehicle_takeNumber" },
          { desc: "Повесить номера", ico: "lic-plate-on.svg", action: "server_vehicle_putNumber" }
        ]);
        if (c.isBoatTrailer && c.isPlayerInWater) {
          list.unshift({ desc: "Спустить на воду", ico: "boat-water.svg", onClick: gAction("boat_water") });
        }
        if (c.isBoatTrailer && c.dimension !== 0) {
          list.unshift({ desc: "Выкатить из гаража", ico: "boat-from-garage.svg", onClick: gAction("boat_from_garage") });
        }
        if (c.isBoatTrailer && c.dimension === 0) {
          list.unshift({ desc: "Закатить в гараж", ico: "boat-into-garage.svg", onClick: gAction("boat_to_garage") });
        }
        return list;
      }
    },
    {
      id: "look",
      title: "Смотреть",
      ico: "truck-look.svg",
      when: () => true,
      onClick: gAction("server_vehicle_openInventory"),
      subItems: (c) => {
        const list = [];
        if (c.hood) {
          list.push({ desc: "Капот", ico: "hood-look.svg", action: "server_vehicle_checkHood" });
        }
        if (c.trunk) {
          list.push({ desc: "Залезть", ico: "get-into-trunk.svg", action: "server_vehicle_goToTrunk" });
        }
        return list.length ? gSub(list) : null;
      }
    },
    {
      id: "trunk_toggle",
      title: "Багажник",
      desc: (c) => (c.trunk ? "Закрыть" : "Открыть"),
      ico: (c) => (c.trunk ? "trunk-close.svg" : "trunk-open.svg"),
      when: () => true,
      onClick: (c) => gAction(c.trunk ? "server_vehicle_closeBag" : "server_vehicle_openBag")(c)
    },
    {
      id: "hood_open",
      title: "Капот",
      desc: "Открыть",
      ico: "hood_open.svg",
      when: (c) => !c.hood,
      onClick: gAction("server_vehicle_toggleHood")
    },
    {
      id: "hood_menu",
      title: "Капот",
      ico: "hood-look.svg",
      when: (c) => c.hood,
      subItems: () =>
        gSub([
          { desc: "Осмотреть", ico: "hood-look.svg", action: "server_vehicle_checkHood" },
          { desc: "Закрыть", ico: "hood-close.svg", action: "server_vehicle_toggleHood" }
        ])
    },
    {
      id: "veh_faction",
      title: (c) => (c._crimeMenu ? "Криминал" : "Работа"),
      ico: (c) => (c._crimeMenu ? "crime-category.svg" : "work.svg"),
      when: (c) => c._factionSubItems && c._factionSubItems.length > 0,
      subItems: (c) => c._factionSubItems
    }
  ]
};

window.GMenuFactionPlayerItems = {
  common: (c) => {
    const items = [];
    if (c.playerFaction && c.canFractionInvite) {
      items.push({ desc: "Пригласить", ico: "work-invite.svg", action: "server_faction_sendInvite" });
      const bonusTypes = [1, 2, 6, 7, 8];
      if (bonusTypes.includes(c.playerFactionType)) {
        items.push({ desc: "Выдать премию", ico: "work-money.svg", action: "server_faction_bonusPay" });
      }
    }
    return items;
  },
  [GMenuFactionType.POLICE]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_police_sendDocRequest" },
      { desc: "Наручники", ico: "handcuffs.svg", action: "server_faction_police_cuff" },
      { desc: "Арест", ico: "arrest.svg", action: "client_faction_police_arrestStart" },
      { desc: "Конвой", ico: "convoy.svg", action: "server_faction_police_escort" },
      { desc: "Обыск", ico: "obysk.svg", action: "server_faction_police_search" },
      { desc: "Сорвать маску", ico: "mask.svg", action: "server_faction_police_removeMask" },
      { desc: "Развязать", ico: "styazhki-off.svg", action: "server_faction_police_save" },
      { desc: "Штраф", ico: "fine.svg", action: "server_faction_police_fine" },
      { desc: "Забрать лицензию", ico: "lic-reject.svg", action: "server_faction_police_takeLic" }
    ]),
  [GMenuFactionType.ARMY]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_army_sendDocRequest" },
      { desc: "Военный билет", ico: "military.svg", action: "server_faction_army_militaryCard" },
      { desc: "Наручники", ico: "handcuffs.svg", action: "server_faction_army_cuff" },
      { desc: "Конвой", ico: "convoy.svg", action: "server_faction_army_escort" },
      { desc: "Обыск", ico: "obysk.svg", action: "server_faction_army_search", access: 69 },
      { desc: "Развязать", ico: "styazhki-off.svg", action: "server_faction_army_save" }
    ]),
  [GMenuFactionType.GANG]: () =>
    gSub([
      { desc: "Ограбить", ico: "crime.svg", action: "server_faction_gang_rob" },
      { desc: "Связать", ico: "styazhki.svg", action: "server_faction_gang_cuff" },
      { desc: "Тащить", ico: "convoy.svg", action: "server_faction_gang_escort" },
      { desc: "Взять в заложники", ico: "hostage.svg", action: "server_player_attachRob" },
      { desc: "Мешок", ico: "bag-on.svg", action: "server_faction_gang_bag" },
      { desc: "Взлом наручников", ico: "handcuffs-open.svg", action: "server_faction_gang_cuffCrack" },
      { desc: "Искать боди-камеру", ico: "search_bodycamera.svg", action: "server_faction_gang_findBodyCam" },
      { desc: "Передать территорию", ico: "territory.svg", action: "server_faction_gangs_giveZone" },
      { desc: "Освободить", ico: "free-prisoner.svg", action: "server.prisonAttack.release" }
    ]),
  [GMenuFactionType.MAFIA]: () =>
    gSub([
      { desc: "Ограбить", ico: "crime.svg", action: "server_faction_mafia_rob" },
      { desc: "Связать", ico: "styazhki.svg", action: "server_faction_mafia_cuff" },
      { desc: "Тащить", ico: "convoy.svg", action: "server_faction_mafia_escort" },
      { desc: "Взять в заложники", ico: "hostage.svg", action: "server_player_attachRob" },
      { desc: "Мешок", ico: "bag-on.svg", action: "server_faction_mafia_bag" },
      { desc: "Взлом наручников", ico: "handcuffs-open.svg", action: "server_faction_mafia_cuffCrack" },
      { desc: "Искать боди-камеру", ico: "search_bodycamera.svg", action: "server_faction_mafia_findBodyCam" },
      { desc: "Освободить", ico: "free-prisoner.svg", action: "server.prisonAttack.release" }
    ]),
  [GMenuFactionType.NEWS]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_news_sendDocRequest" },
      { desc: "Пустить в эфир", ico: "live.svg", action: "server_faction_news_addToNews" },
      { desc: "Forbes - Проверить", ico: "forbes.svg", action: "server_faction_news_forbesCheck" }
    ]),
  [GMenuFactionType.CITY]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_cityHall_sendDocRequest" },
      { desc: "Лицензии", ico: "lic-approve.svg", action: "server_faction_cityHall_sellLic" },
      { desc: "Наручники", ico: "handcuffs.svg", action: "server_faction_cityHall_cuff" },
      { desc: "Конвой", ico: "convoy.svg", action: "server_faction_cityHall_escort" },
      { desc: "Обыск", ico: "obysk.svg", action: "server_faction_cityHall_search", access: 69 }
    ]),
  [GMenuFactionType.EMS]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_ems_sendDocRequest" },
      { desc: "Лечение", ico: "pills.svg", action: "server_faction_ems_heal" },
      { desc: "Продать маску", ico: "sell_mask.svg", action: "server_faction_ems_sellMask" },
      { desc: "Выдать мед.карту", ico: "med-lic.svg", action: "server_faction_ems_giveMed" },
      { desc: "Тест на вещества", ico: "alcotest.svg", action: "server_faction_ems_test" },
      { desc: "Психолог", ico: "psychologist.svg", action: "server_faction_ems_healPsycho" },
      { desc: "Нарколог", ico: "injections.svg", action: "server_faction_ems_healDrugs" }
    ]),
  [GMenuFactionType.PRISON]: () =>
    gSub([
      { desc: "Показать документы", ico: "work_documents.svg", action: "server_faction_prison_doc" },
      { desc: "Наручники", ico: "handcuffs.svg", action: "server_faction_prison_cuff" },
      { desc: "Конвой", ico: "convoy.svg", action: "server_faction_prison_escort" },
      { desc: "Обыск", ico: "obysk.svg", action: "server_faction_prison_search", access: 69 },
      { desc: "Изменить срок", ico: "prison_time.svg", action: "server_faction_prison_changeTime" },
      { desc: "Развязать", ico: "styazhki-off.svg", action: "server_faction_prison_save" }
    ])
};

window.GMenuFactionVehicleItems = {
  [GMenuFactionType.POLICE]: () =>
    gSub([
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_police_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" },
      { desc: "Достать из багажника", ico: "pull_from_trunk.svg", action: "server_faction_police_removeFromTrunk" },
      { desc: "Обыск багажника", ico: "obysk.svg", action: "server_faction_police_vehicle_search" },
      { desc: "Трекер", ico: "gps.svg", action: "server_police_gpsTracker_putToVeh" }
    ]),
  [GMenuFactionType.ARMY]: () =>
    gSub([
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_army_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" },
      { desc: "Обыск багажника", ico: "obysk.svg", action: "server_faction_army_vehicle_search" }
    ]),
  [GMenuFactionType.GANG]: () =>
    gSub([
      { desc: "Взломать", ico: "lockpick.svg", action: "server_carTheft_crack" },
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_gang_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" },
      { desc: "Запихнуть в багажник", ico: "push_into_trunk.svg", action: "server_faction_gang_putToTrunk" },
      { desc: "Достать из багажника", ico: "pull_from_trunk.svg", action: "server_faction_gang_removeFromTrunk" }
    ]),
  [GMenuFactionType.MAFIA]: () =>
    gSub([
      { desc: "Взломать", ico: "lockpick.svg", action: "server_carTheft_crack" },
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_mafia_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" },
      { desc: "Запихнуть в багажник", ico: "push_into_trunk.svg", action: "server_faction_mafia_putToTrunk" },
      { desc: "Достать из багажника", ico: "pull_from_trunk.svg", action: "server_faction_mafia_removeFromTrunk" }
    ]),
  [GMenuFactionType.CITY]: () =>
    gSub([
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_cityHall_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" }
    ]),
  [GMenuFactionType.PRISON]: () =>
    gSub([
      { desc: "Запихнуть в машину", ico: "push_into_car.svg", action: "server_faction_prison_putToveh" },
      { desc: "Выкинуть...", ico: "pull_from_car.svg", action: "client_vehicle_ejectPlayer" }
    ])
};

window.GMenuJobPlayerItems = {
  1: () =>
    gSub([
      { desc: "Ремонт машины", ico: "repair.svg", action: "server_job_mehanic_repairRequest" },
      { desc: "Заправка машины", ico: "fuel.svg", action: "server_job_mehanic_fuelRequest" },
      { desc: "Зарядка электрокара", ico: "charge.svg", action: "server_job_mehanic_fuelElectroRequest" },
      { desc: "Перевернуть машину", ico: "turn-over.svg", action: "server_job_mehanic_transformRequest" },
      { desc: "Буксировать машину", ico: "towing.svg", action: "server_job_mehanic_teleportRequest" }
    ]),
  2: () => gSub([{ desc: "Продать алкоголь", ico: "alcohol.svg", action: "server_faction_mafiaCasino_sellAlco" }])
};

window.GMenuJobVehicleItems = {
  1: () => gSub([{ desc: "Чинить", ico: "repair.svg", action: "client_job_mehanic_startRepair" }]),
  3: () => gSub([{ desc: "Заправить водой", ico: "water.svg", action: "server_fireman_fuelWater" }])
};
