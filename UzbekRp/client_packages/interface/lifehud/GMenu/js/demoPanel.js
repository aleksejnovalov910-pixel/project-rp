(function () {
  const FT = window.GMenuFactionType;

  function readContextFromForm() {
    const type = document.getElementById("ctxType").value;
    const factionType = parseInt(document.getElementById("ctxFactionType").value, 10) || 0;
    const familyFuncs = [];
    if (document.getElementById("famRob").checked) familyFuncs.push("ROB");
    if (document.getElementById("famAbduct").checked) familyFuncs.push("ABDUCT");

    return {
      type,
      playerFaction: document.getElementById("ctxFaction").value.trim(),
      playerFactionType: factionType,
      jobId: parseInt(document.getElementById("ctxJob").value, 10),
      familyId: document.getElementById("ctxFamily").checked ? 1 : -1,
      familyFuncs,
      isPlayerInPrison: document.getElementById("ctxPrison").checked,
      isTargetDeath: document.getElementById("ctxDeath").checked,
      isTargetInCuff: document.getElementById("ctxCuff").checked,
      door: document.getElementById("ctxDoor").checked,
      trunk: document.getElementById("ctxTrunk").checked,
      hood: document.getElementById("ctxHood").checked,
      maxSeatCount: parseInt(document.getElementById("ctxSeats").value, 10) || 4,
      dimension: parseInt(document.getElementById("ctxDim").value, 10) || 0,
      isTheftForPlayer: document.getElementById("ctxTheft").checked,
      isBoatTrailer: document.getElementById("ctxBoat").checked,
      isPlayerInWater: document.getElementById("ctxWater").checked,
      itemInHandOffers: document.getElementById("ctxOffers").checked
        ? [{ desc: "Подарок", ico: "gift.svg", action: "demo_offer" }]
        : []
    };
  }

  function applyPreset(name) {
    const presets = {
      vehicle_default: {
        type: "vehicle",
        playerFaction: "",
        playerFactionType: 0,
        jobId: -1,
        familyId: -1,
        familyFuncs: [],
        door: false,
        trunk: false,
        hood: false,
        maxSeatCount: 4
      },
      vehicle_police: {
        type: "vehicle",
        playerFaction: "F_LSPD",
        playerFactionType: FT.POLICE,
        jobId: -1,
        familyId: -1,
        familyFuncs: []
      },
      vehicle_gang: {
        type: "vehicle",
        playerFaction: "F_GANG",
        playerFactionType: FT.GANG,
        isTheftForPlayer: true,
        jobId: -1
      },
      player_civilian: {
        type: "player",
        playerFaction: "",
        playerFactionType: 0,
        jobId: -1,
        familyId: -1,
        familyFuncs: [],
        isPlayerInPrison: false
      },
      player_police: {
        type: "player",
        playerFaction: "F_LSPD",
        playerFactionType: FT.POLICE,
        jobId: -1,
        familyId: -1
      },
      player_gang: {
        type: "player",
        playerFaction: "F_GANG",
        playerFactionType: FT.GANG,
        jobId: -1,
        familyId: -1
      },
      player_ems: {
        type: "player",
        playerFaction: "F_EMS",
        playerFactionType: FT.EMS,
        jobId: -1
      },
      player_mechanic: {
        type: "player",
        jobId: 1,
        playerFaction: "",
        playerFactionType: 0
      },
      player_family: {
        type: "player",
        familyId: 1,
        familyFuncs: ["ROB", "ABDUCT"],
        playerFaction: "",
        playerFactionType: 0,
        jobId: -1
      }
    };
    const p = presets[name];
    if (!p) return;
    window.applyGMenuContext(p);
    syncFormFromContext();
    window.openGMenu();
  }

  function syncFormFromContext() {
    const c = window.GMenuContext;
    document.getElementById("ctxType").value = c.type;
    document.getElementById("ctxFaction").value = c.playerFaction || "";
    document.getElementById("ctxFactionType").value = String(c.playerFactionType || 0);
    document.getElementById("ctxJob").value = String(c.jobId);
    document.getElementById("ctxFamily").checked = c.familyId >= 0;
    document.getElementById("famRob").checked = c.familyFuncs.includes("ROB");
    document.getElementById("famAbduct").checked = c.familyFuncs.includes("ABDUCT");
    document.getElementById("ctxPrison").checked = !!c.isPlayerInPrison;
    document.getElementById("ctxDeath").checked = !!c.isTargetDeath;
    document.getElementById("ctxCuff").checked = !!c.isTargetInCuff;
    document.getElementById("ctxDoor").checked = !!c.door;
    document.getElementById("ctxTrunk").checked = !!c.trunk;
    document.getElementById("ctxHood").checked = !!c.hood;
    document.getElementById("ctxSeats").value = String(c.maxSeatCount || 4);
    document.getElementById("ctxDim").value = String(c.dimension || 0);
    document.getElementById("ctxTheft").checked = !!c.isTheftForPlayer;
    document.getElementById("ctxBoat").checked = !!c.isBoatTrailer;
    document.getElementById("ctxWater").checked = !!c.isPlayerInWater;
    document.getElementById("ctxOffers").checked = !!(c.itemInHandOffers && c.itemInHandOffers.length);
    toggleVehicleFields();
  }

  function toggleVehicleFields() {
    const veh = document.getElementById("ctxType").value === "vehicle";
    document.querySelectorAll(".veh-only").forEach((el) => {
      el.style.display = veh ? "block" : "none";
    });
    document.querySelectorAll(".player-only").forEach((el) => {
      el.style.display = veh ? "none" : "block";
    });
  }

  function init() {
    document.getElementById("btnOpen").addEventListener("click", () => {
      window.applyGMenuContext(readContextFromForm());
      window.openGMenu();
    });

    document.getElementById("btnClose").addEventListener("click", () => window.closeGMenu());

    document.getElementById("ctxType").addEventListener("change", toggleVehicleFields);

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.getAttribute("data-preset")));
    });

    syncFormFromContext();
    window.openGMenu();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
