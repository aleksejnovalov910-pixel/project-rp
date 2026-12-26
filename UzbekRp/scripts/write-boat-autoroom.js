const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, '../dotnet/resources/NeptuneEvo/VehicleModel/BoatAutoRoom.cs');

const content = `using System;
using System.Collections.Generic;
using System.Linq;
using GTANetworkAPI;
using Localization;
using NeptuneEvo.Character;
using NeptuneEvo.Core;
using NeptuneEvo.Functions;
using NeptuneEvo.Handles;
using NeptuneEvo.Players;
using NeptuneEvo.Quests.Models;
using Redage.SDK;

namespace NeptuneEvo.VehicleModel
{
    public class BoatAutoRoom : Script
    {
        public static readonly nLog Log = new nLog("VehicleModel.BoatAutoRoom");
        public static Vector3 NpcBuyPosition = new Vector3(1561.7092f, 3806.1558f, 34.224926f);
        private static float NpcBuyRotation = -2.2742077f;

        private static readonly string[] WaterBoatNames =
        {
            "seashark", "seashark3", "dinghy", "dinghy2", "dinghy3", "dinghy4",
            "suntrap", "jetmax", "squalo", "tropic", "tropic2", "speeder", "speeder2",
            "longfin", "toro", "toro2", "marquis"
        };

        public static string NpcName = "npc_boatshop";
        [ServerEvent(Event.ResourceStart)]
        public void Event_ResourceStart()
        {
            Main.CreateBlip(new Main.BlipData(471, "\\u0412\\u043e\\u0434\\u043d\\u044b\\u0439 \\u0441\\u0430\\u043b\\u043e\\u043d", NpcBuyPosition, 4, true));
            PedSystem.Repository.CreateQuest("s_m_y_uscg_01", NpcBuyPosition, NpcBuyRotation, title: "~y~NPC~w~ \\u041c\\u0430\\u043a\\u0441", colShapeEnums: ColShapeEnums.BoatAutoRoom);
        }
        [Interaction(ColShapeEnums.BoatAutoRoom)]
        public static void OpenDialog(ExtPlayer player, int index)
        {
            try
            {
                var sessionData = player.GetSessionData();
                if (sessionData == null) return;
                if (!player.IsCharacterData()) return;
                if (sessionData.CuffedData.Cuffed)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.IsCuffed), 3000);
                    return;
                }
                if (sessionData.DeathData.InDeath)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.IsDying), 3000);
                    return;
                }
                if (Main.IHaveDemorgan(player, true)) return;

                player.SelectQuest(new PlayerQuestModel(NpcName, 0, 0, false, DateTime.Now));
                Trigger.ClientEvent(player, "client.quest.open", index, NpcName, 0, 0, 0);
            }
            catch (Exception e)
            {
                Log.Write($"OpenDialog Exception: {e.ToString()}");
            }
        }
        public static void Perform(ExtPlayer player)
        {
            try
            {
                if (!FunctionsAccess.IsWorking("OpenBoatAutoRoom"))
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.FunctionOffByAdmins), 3000);
                    return;
                }
                var sessionData = player.GetSessionData();
                if (sessionData == null) return;
                var characterData = player.GetCharacterData();
                if (characterData == null) return;

                if (sessionData.CuffedData.Cuffed)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.IsCuffed), 3000);
                    return;
                }
                if (sessionData.DeathData.InDeath)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.IsDying), 3000);
                    return;
                }
                if (Main.IHaveDemorgan(player, true)) return;

                var vehicleNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                foreach (var name in WaterBoatNames)
                {
                    if (!BusinessManager.BusProductsData.TryGetValue(name, out var productData))
                        continue;
                    if (!productData.Toggled || productData.Price <= 0)
                        continue;
                    vehicleNames.Add(name);
                }

                var donateVehiclesInfo = vehicleNames.ToList();

                if (donateVehiclesInfo.Count < 1)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.NoVehAccessed), 3000);
                    return;
                }

                characterData.ExteriorPos = player.Position;
                Trigger.UniqueDimension(player);

                CarRoom.OpenCarromMenuGos(player, donateVehiclesInfo, isDonate: false, spawn: BusinessManager.WaterAutoroomInterior);
            }
            catch (Exception e)
            {
                Log.Write($"Perform Exception: {e.ToString()}");
            }
        }
    }
}
`;

fs.writeFileSync(out, content, { encoding: 'utf8' });
console.log('Wrote', out);
