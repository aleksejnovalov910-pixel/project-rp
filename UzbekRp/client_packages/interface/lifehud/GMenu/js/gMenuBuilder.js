(function () {
  function resolve(val, ctx) {
    if (typeof val === "function") return val(ctx);
    return val;
  }

  function isCrimeFactionType(t) {
    return t === window.GMenuFactionType.GANG || t === window.GMenuFactionType.MAFIA;
  }

  function enrichContext(ctx) {
    const c = Object.assign({}, ctx);
    c._crimeMenu = isCrimeFactionType(c.playerFactionType);

    const factionItems = [];
    if (c.type === "player" && !c.isPlayerInPrison) {
      if (c.jobId === 1 && window.GMenuJobPlayerItems[1]) {
        factionItems.push(...window.GMenuJobPlayerItems[1]());
      } else if (c.jobId === 2 && window.GMenuJobPlayerItems[2]) {
        factionItems.push(...window.GMenuJobPlayerItems[2]());
      } else if (c.playerFaction) {
        factionItems.push(...window.GMenuFactionPlayerItems.common(c));
        const spec = window.GMenuFactionPlayerItems[c.playerFactionType];
        if (spec) factionItems.push(...spec(c));
        if (Array.isArray(c.playerFactionCustomItems)) {
          c.playerFactionCustomItems.forEach((item) => {
            factionItems.push({
              desc: item.desc,
              ico: item.ico,
              onClick: () => window.GMenuConfig.onAction(item.event || item.action, c)
            });
          });
        }
      }

      if (c.familyId >= 0) {
        const fam = [];
        if (c.familyFuncs.includes("ROB")) {
          fam.push({ desc: "Ограбить", ico: "crime.svg", onClick: () => window.GMenuConfig.onAction("server_family_rob", c) });
        }
        if (c.familyFuncs.includes("ABDUCT")) {
          fam.push(
            { desc: "Стяжки", ico: "styazhki.svg", onClick: () => window.GMenuConfig.onAction("server_family_cuff", c) },
            { desc: "Конвой", ico: "convoy.svg", onClick: () => window.GMenuConfig.onAction("server_family_escort", c) },
            { desc: "Взять в заложники", ico: "hostage.svg", onClick: () => window.GMenuConfig.onAction("server_player_attachRob", c) }
          );
        }
        c._familySubItems = fam;
      }
    }

    if (c.type === "vehicle") {
      if (c.jobId === 1 && window.GMenuJobVehicleItems[1]) {
        factionItems.push(...window.GMenuJobVehicleItems[1]());
      } else if (c.jobId === 3 && window.GMenuJobVehicleItems[3]) {
        factionItems.push(...window.GMenuJobVehicleItems[3]());
      } else if (c.playerFactionType) {
        const spec = window.GMenuFactionVehicleItems[c.playerFactionType];
        if (spec) factionItems.push(...spec(c));
      }
      if (c.familyId >= 0 && c.familyFuncs.includes("ABDUCT")) {
        factionItems.push(
          { desc: "Запихнуть в машину", ico: "push_into_car.svg", onClick: () => window.GMenuConfig.onAction("server_family_putToVeh", c) },
          { desc: "Выкинуть...", ico: "pull_from_car.svg", onClick: () => window.GMenuConfig.onAction("client_vehicle_ejectPlayer", c) }
        );
      }
      if (c.playerFaction === "F_LSPD" || c.playerFaction === "F_FIB" || c.playerFaction === "F_SHERIFF" || c.playerFactionType === window.GMenuFactionType.POLICE) {
        factionItems.push(
          { desc: "На учет", ico: "car-registration.svg", onClick: () => window.GMenuConfig.onAction("server_faction_lspd_vehicle_addNumber", c) },
          { desc: "Снять учет", ico: "car-unregistration.svg", onClick: () => window.GMenuConfig.onAction("server_faction_lspd_vehicle_removeNumber", c) }
        );
      }
    }

    c._factionSubItems = factionItems;
    return c;
  }

  function materializeItem(def, ctx) {
    const t = window.lifeHudT || ((s) => s);
    const item = {
      title: t(resolve(def.title, ctx)),
      desc: t(resolve(def.desc, ctx)),
      ico: resolve(def.ico, ctx),
      onClick: def.onClick
    };
    if (def.subItems) {
      const sub = typeof def.subItems === "function" ? def.subItems(ctx) : def.subItems;
      if (Array.isArray(sub) && sub.length > 0) {
        item.subItems = sub.filter((s) => !s.when || s.when(ctx)).map((s) => ({
          desc: t(s.desc),
          ico: s.ico,
          when: s.when,
          onClick: s.onClick || (s.action ? (() => {
            const actionId = s.action;
            const context = ctx;
            return () => window.GMenuConfig.onAction(actionId, context);
          })() : undefined)
        }));
      }
    }
    return item;
  }

  window.buildGMenu = function (rawCtx) {
    const ctx = enrichContext(rawCtx || window.GMenuContext);
    const defs = window.GMenuItemDefs[ctx.type] || [];
    const items = [];

    for (const def of defs) {
      if (def.when && !def.when(ctx)) continue;
      const item = materializeItem(def, ctx);
      if (!item.onClick && item.subItems && item.subItems.length === 0 && def.id !== "offers") continue;
      items.push(item);
    }

    return items;
  };

  window.applyGMenuContext = function (patch) {
    Object.assign(window.GMenuContext, patch);
  };
})();
