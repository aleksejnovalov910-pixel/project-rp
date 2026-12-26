using GTANetworkAPI;
using Localization;
using NeptuneEvo.Accounts;
using NeptuneEvo.Character;
using NeptuneEvo.Character.Models;
using NeptuneEvo.Core;
using NeptuneEvo.Functions;
using NeptuneEvo.Handles;
using NeptuneEvo.Jobs.Models;
using NeptuneEvo.Players;
using NeptuneEvo.Players.Models;
using NeptuneEvo.Quests;
using NeptuneEvo.VehicleData.LocalData;
using Redage.SDK;
using System;
using System.Collections.Generic;
using System.Linq;

namespace NeptuneEvo.Jobs
{
    class Truckers : Script
    {
        private static readonly nLog Log = new nLog("Jobs.Truckers");

        private const string TruckerModel = "stockade";
        private const string TruckerVehicleVariable = "isTruckerJob";
        private const int TruckerRentPrice = 100;
        private const int SystemContractOrder = -2;
        private const int SystemContractReward = 1200;
        private const float DeliveryRadius = 50f;
        private const int LoadingCheckpointId = 9;
        private const int BusinessDeliveryCheckpointId = 10;
        private const int SystemDeliveryCheckpointId = 11;

        private static readonly Vector3 AshanDeliveryPoint = new Vector3(2674.5366, 3453.1992, 55.75584);
        private static readonly Dictionary<int, List<TruckerContract>> DialogContracts = new Dictionary<int, List<TruckerContract>>();

        public static readonly List<Vector3> GetProduct = new List<Vector3>
        {
            // Main materials warehouse in the port.
            new Vector3(777.0558, -2974.624, 5.80066),
        };

        private sealed class TruckerContract
        {
            public bool IsSystem;
            public int OrderId;
            public int BusinessId;
            public int Reward;
            public Vector3 Destination;
            public string Caption;
        }

        [ServerEvent(Event.ResourceStart)]
        public void OnResourceStart()
        {
            foreach (var point in GetProduct)
                CustomColShape.CreateCylinderColShape(point, 18f, 8f, 0, ColShapeEnums.GetProductTrucker);
        }

        public static Vector3 GetNearestGetProduct(Vector3 position)
        {
            return GetProduct.OrderBy(point => position.DistanceTo(point)).First();
        }

        public static bool IsPointProduct(Vector3 position)
        {
            return GetProduct.Any(point => position.DistanceTo(point) < 30f);
        }

        public static void OpenShiftDialog(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null) return;

            sessionData.PlayerDialogData = new PlayerDialogSession { Mode = "truckerShift" };
            PlayerDialogRepository.ShowDialog(
                player,
                "LIST",
                "СМЕНА ДАЛЬНОБОЙЩИКА",
                $"Арендовать Stockade и начать смену — ${TruckerRentPrice}\nЗавершить смену (удалить Stockade)",
                "Закрыть");
        }

        public static void HandleDialogListItem(ExtPlayer player, int listIndex)
        {
            var sessionData = player.GetSessionData();
            if (sessionData?.PlayerDialogData == null) return;

            var mode = sessionData.PlayerDialogData.Mode;
            PlayerDialogRepository.ClearDialog(player);

            if (mode == "truckerShift")
            {
                if (listIndex == 0)
                    Rentcar.RentTruckerStockade(player);
                else if (listIndex == 1)
                    EndWork(player);
                return;
            }

            if (mode != "truckerCargo" ||
                !DialogContracts.TryGetValue(player.Value, out var contracts) ||
                listIndex < 0 || listIndex >= contracts.Count)
                return;

            var contract = contracts[listIndex];
            DialogContracts.Remove(player.Value);
            AcceptContract(player, contract);
        }

        // Kept for compatibility with the native dialog router. Deliveries no
        // longer use a finish confirmation dialog.
        public static void HandleDialogButton(ExtPlayer player, int buttonId)
        {
        }

        public static void StartWork(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            var characterData = player.GetCharacterData();
            if (sessionData == null || characterData == null) return;

            WorkManager.EnsureJob(player, (int)JobsId.Trucker);
            sessionData.WorkData.OnWork = true;
            sessionData.OrderData = new OrderData();

            Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                "Смена начата. Сядьте в Stockade и заведите двигатель, чтобы открыть бортовой компьютер.", 7000);
        }

        public static bool EndWork(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || !sessionData.WorkData.OnWork) return false;

            CancelOrder(player);
            sessionData.WorkData.OnWork = false;

            var vehicle = sessionData.RentData?.Vehicle;
            if (vehicle != null && vehicle.Exists)
            {
                if (player.Vehicle == vehicle)
                    VehicleManager.WarpPlayerOutOfVehicle(player);
                VehicleStreaming.DeleteVehicle(vehicle);
            }

            sessionData.RentData = null;
            ClearRouteVisuals(player);
            Trigger.ClientEvent(player, "deleteWorkBlip");
            Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                LangFunc.GetText(LangType.Ru, DataName.EndWorkDay), 3000);
            return true;
        }

        [ServerEvent(Event.PlayerEnterVehicle)]
        public void OnPlayerEnterVehicle(ExtPlayer player, ExtVehicle vehicle, sbyte seatId)
        {
            if (seatId != (int)VehicleSeat.Driver || !IsAssignedTruckerVehicle(player, vehicle)) return;

            if (VehicleStreaming.GetEngineState(vehicle))
                OnEngineStarted(player, vehicle);
            else
                Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                    "Заведите Stockade, чтобы открыть бортовой компьютер.", 3500);
        }

        public static void OnEngineStarted(ExtPlayer player, ExtVehicle vehicle)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || !sessionData.WorkData.OnWork ||
                sessionData.OrderData.Order != -1 || !IsAssignedTruckerVehicle(player, vehicle) ||
                player.Vehicle != vehicle || player.VehicleSeat != (int)VehicleSeat.Driver)
                return;

            if (sessionData.PlayerDialogData?.Mode == "truckerCargo") return;
            OpenCargoSelection(player);
        }

        public static void OpenCargoSelection(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            var accountData = player.GetAccountData();
            var characterData = player.GetCharacterData();
            if (sessionData == null || accountData == null || characterData == null ||
                !sessionData.WorkData.OnWork || sessionData.OrderData.Order != -1)
                return;

            var vehicle = sessionData.RentData?.Vehicle;
            if (!IsAssignedTruckerVehicle(player, vehicle) || player.Vehicle != vehicle ||
                player.VehicleSeat != (int)VehicleSeat.Driver)
                return;

            if (characterData.Bank <= 0 || !MoneySystem.Bank.Accounts.ContainsKey(characterData.Bank))
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter,
                    "Для получения оплаты за рейс необходим банковский счёт.", 5000);
                return;
            }

            var contracts = new List<TruckerContract>();
            var coefficient = Group.GroupPayAdd[accountData.VipLvl];

            foreach (var pair in BusinessManager.Orders.ToArray())
            {
                if (!BusinessManager.BizList.TryGetValue(pair.Value, out var business)) continue;
                var order = business.Orders.FirstOrDefault(item => item.UID == pair.Key);
                if (order == null || order.Taked || !BusinessManager.BusProductsData.ContainsKey(order.Name)) continue;

                var reward = Players.Phone.Property.Businesses.Orders.Repository.GetPrice(order.Amount, order.Name, coefficient);
                if (reward <= 0 || !MoneySystem.Bank.Accounts.TryGetValue(business.BankID, out var businessBank) ||
                    businessBank.Balance < reward)
                    continue;

                var businessName = business.Type >= 0 && business.Type < BusinessManager.BusinessTypeNames.Length
                    ? BusinessManager.BusinessTypeNames[business.Type]
                    : "Предприятие";

                contracts.Add(new TruckerContract
                {
                    IsSystem = false,
                    OrderId = order.UID,
                    BusinessId = business.ID,
                    Reward = reward,
                    Destination = business.UnloadPoint,
                    Caption = $"[Бизнес] Доставка материалов в {businessName} №{business.ID} | Награда: ${reward:N0}",
                });
            }

            if (contracts.Count == 0)
            {
                contracts.Add(new TruckerContract
                {
                    IsSystem = true,
                    OrderId = SystemContractOrder,
                    BusinessId = -1,
                    Reward = SystemContractReward,
                    Destination = AshanDeliveryPoint,
                    Caption = "[Гос. Контракт] Доставка хоз. товаров к Ашану | Награда: $1,200",
                });
            }

            DialogContracts[player.Value] = contracts;
            sessionData.PlayerDialogData = new PlayerDialogSession { Mode = "truckerCargo" };
            PlayerDialogRepository.ShowDialog(player, "LIST", "БОРТОВОЙ КОМПЬЮТЕР — ГРУЗЫ",
                string.Join("\n", contracts.Select(contract => contract.Caption)), "Отмена");
        }

        private static void AcceptContract(ExtPlayer player, TruckerContract contract)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || !sessionData.WorkData.OnWork || sessionData.OrderData.Order != -1)
                return;

            var vehicle = sessionData.RentData?.Vehicle;
            if (!IsAssignedTruckerVehicle(player, vehicle) || player.Vehicle != vehicle ||
                player.VehicleSeat != (int)VehicleSeat.Driver)
                return;

            if (contract.IsSystem)
            {
                sessionData.OrderData.Order = SystemContractOrder;
                sessionData.OrderData.IsSystemContract = true;
                sessionData.OrderData.SystemReward = SystemContractReward;
                sessionData.OrderData.SystemDestination = AshanDeliveryPoint;
            }
            else
            {
                if (!BusinessManager.Orders.TryGetValue(contract.OrderId, out var businessId) ||
                    businessId != contract.BusinessId ||
                    !BusinessManager.BizList.TryGetValue(contract.BusinessId, out var business))
                    return;

                var order = business.Orders.FirstOrDefault(item => item.UID == contract.OrderId);
                if (order == null || order.Taked ||
                    !MoneySystem.Bank.Accounts.TryGetValue(business.BankID, out var businessBank) ||
                    businessBank.Balance < contract.Reward)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter,
                        "Заказ уже занят или предприятие не может оплатить доставку.", 4500);
                    return;
                }

                businessBank.Balance -= contract.Reward;
                businessBank.IsSave = true;
                order.Taked = true;

                sessionData.OrderData.Order = contract.OrderId;
                sessionData.OrderData.WayPoint = business;
                sessionData.OrderData.FundsReserved = true;
                sessionData.OrderData.ReservedPayment = contract.Reward;
                sessionData.OrderData.ReservedBusinessId = business.ID;
            }

            sessionData.OrderData.GotProduct = false;
            var loadingPoint = GetNearestGetProduct(player.Position);
            Trigger.ClientEvent(player, "createWaypoint", loadingPoint.X, loadingPoint.Y);
            Trigger.ClientEvent(player, "createCheckpoint", LoadingCheckpointId, 1,
                loadingPoint - new Vector3(0, 0, 1.5), 15, 0, 255, 170, 0);
            Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                "Заказ принят. Следуйте на склад в Порту; погрузка займёт 10 секунд.", 6000);
            StartRouteMonitor(player);
        }

        [Interaction(ColShapeEnums.GetProductTrucker, isIn: true)]
        public static void OnGetProductTrucker(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || !sessionData.WorkData.OnWork ||
                sessionData.OrderData.Order == -1 || sessionData.OrderData.GotProduct)
                return;

            var vehicle = sessionData.RentData?.Vehicle;
            if (player.Vehicle != vehicle || player.VehicleSeat != (int)VehicleSeat.Driver ||
                !IsAssignedTruckerVehicle(player, vehicle))
                return;

            BeginLoading(player);
        }

        private static void BeginLoading(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || sessionData.OrderData.Loading || sessionData.OrderData.GotProduct) return;

            sessionData.OrderData.Loading = true;
            Trigger.ClientEvent(player, "freeze", true);
            Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                "Идёт погрузка материалов (10 секунд)...", 3500);
            sessionData.TimersData.LoadMatsTimer = Timers.StartOnce(10000, () => FinishLoading(player), true);
        }

        private static void FinishLoading(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null) return;

            sessionData.TimersData.LoadMatsTimer = null;
            sessionData.OrderData.Loading = false;
            Trigger.ClientEvent(player, "freeze", false);

            var vehicle = sessionData.RentData?.Vehicle;
            if (!sessionData.WorkData.OnWork || sessionData.OrderData.Order == -1 ||
                player.Vehicle != vehicle || player.VehicleSeat != (int)VehicleSeat.Driver ||
                !IsAssignedTruckerVehicle(player, vehicle))
            {
                CancelOrder(player);
                return;
            }

            var destination = GetDestination(sessionData.OrderData);
            if (destination == null)
            {
                CancelOrder(player);
                return;
            }

            sessionData.OrderData.GotProduct = true;
            Trigger.ClientEvent(player, "deleteCheckpoint", LoadingCheckpointId);
            Trigger.ClientEvent(player, "createWaypoint", destination.X, destination.Y);
            var checkpointId = sessionData.OrderData.IsSystemContract
                ? SystemDeliveryCheckpointId
                : BusinessDeliveryCheckpointId;
            Trigger.ClientEvent(player, "createCheckpoint", checkpointId, 1,
                destination - new Vector3(0, 0, 1.5), DeliveryRadius, 0, 255, 0, 0);
            Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter,
                "Груз загружен. Доставка завершится автоматически в радиусе 50 метров.", 6000);
        }

        private static void StartRouteMonitor(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || sessionData.TimersData.TruckerRouteTimer != null) return;

            sessionData.TimersData.TruckerRouteTimer = Timers.Start(1000, () => ValidateRoute(player), true);
        }

        private static void ValidateRoute(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || !sessionData.WorkData.OnWork || sessionData.OrderData.Order == -1)
            {
                StopRouteMonitor(player);
                return;
            }

            var vehicle = sessionData.RentData?.Vehicle;
            if (!IsAssignedTruckerVehicle(player, vehicle) || VehicleManager.IsVehicleDeath(vehicle))
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter,
                    "Рейс отменён: рабочий Stockade уничтожен или удалён.", 5000);
                CancelOrder(player);
                return;
            }

            if (!sessionData.OrderData.GotProduct || player.Vehicle != vehicle ||
                player.VehicleSeat != (int)VehicleSeat.Driver)
                return;

            var destination = GetDestination(sessionData.OrderData);
            if (destination != null && vehicle.Position.DistanceTo(destination) <= DeliveryRadius)
                CompleteDelivery(player);
        }

        private static void CompleteDelivery(ExtPlayer player)
        {
            try
            {
                var sessionData = player.GetSessionData();
                var characterData = player.GetCharacterData();
                if (sessionData == null || characterData == null || !sessionData.OrderData.GotProduct)
                    return;

                var vehicle = sessionData.RentData?.Vehicle;
                if (player.Vehicle != vehicle || player.VehicleSeat != (int)VehicleSeat.Driver ||
                    !IsAssignedTruckerVehicle(player, vehicle))
                    return;

                var destination = GetDestination(sessionData.OrderData);
                if (destination == null || vehicle.Position.DistanceTo(destination) > DeliveryRadius) return;

                // Prevent a second timer tick from completing the same route.
                sessionData.OrderData.GotProduct = false;
                Trigger.ClientEvent(player, "freeze", true);
                VehicleStreaming.SetEngineState(vehicle, false);

                var payment = sessionData.OrderData.IsSystemContract
                    ? SystemContractReward
                    : sessionData.OrderData.ReservedPayment;

                if (payment <= 0 || characterData.Bank <= 0 ||
                    !MoneySystem.Bank.Change(characterData.Bank, payment))
                {
                    sessionData.OrderData.GotProduct = true;
                    Trigger.ClientEvent(player, "freeze", false);
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter,
                        "Не удалось зачислить награду на банковский счёт.", 5000);
                    return;
                }

                if (!sessionData.OrderData.IsSystemContract)
                {
                    var orderId = sessionData.OrderData.Order;
                    var businessId = sessionData.OrderData.ReservedBusinessId;
                    if (!BusinessManager.BizList.TryGetValue(businessId, out var business))
                    {
                        MoneySystem.Bank.Change(characterData.Bank, -payment, false);
                        sessionData.OrderData.GotProduct = true;
                        Trigger.ClientEvent(player, "freeze", false);
                        CancelOrder(player);
                        return;
                    }

                    var businessOrder = business.Orders.FirstOrDefault(order => order.UID == orderId);
                    if (businessOrder == null)
                    {
                        MoneySystem.Bank.Change(characterData.Bank, -payment, false);
                        sessionData.OrderData.GotProduct = true;
                        Trigger.ClientEvent(player, "freeze", false);
                        CancelOrder(player);
                        return;
                    }

                    var product = business.Products.FirstOrDefault(item => item.Name == businessOrder.Name);
                    if (product != null)
                    {
                        product.Lefts += businessOrder.Amount;
                        product.Ordered = false;
                    }

                    business.Orders.Remove(businessOrder);
                    BusinessManager.Orders.TryRemove(orderId, out _);
                    business.IsSave = true;
                    sessionData.OrderData.FundsReserved = false;

                    var owner = (ExtPlayer)NAPI.Player.GetPlayerFromName(business.Owner);
                    if (owner != null)
                        Notify.Send(owner, NotifyType.Success, NotifyPosition.BottomCenter,
                            $"Материалы по заявке доставлены в бизнес №{business.ID}.", 4500);
                }

                AddTruckerExperience(characterData, 5);
                UpdateQuestProgress(player, payment);
                GameLog.Money("server", $"player({characterData.UUID})", payment, "truckerDelivery");

                StopRouteMonitor(player);
                ResetOrder(sessionData);
                ClearRouteVisuals(player);

                Trigger.SendChatMessage(player,
                    $"!{{#7CFC00}}Груз успешно доставлен в радиус 50м от предприятия! Награда ${payment:N0} начислена на банковский счёт.");
                Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter,
                    $"Груз доставлен! ${payment:N0} зачислены на банковский счёт, получено +5 XP.", 6000);

                Timers.StartOnce(1200, () =>
                {
                    if (player.GetSessionData() != null)
                        Trigger.ClientEvent(player, "freeze", false);
                }, true);
            }
            catch (Exception e)
            {
                Log.Write($"CompleteDelivery Exception: {e}");
            }
        }

        public static void CancelOrder(ExtPlayer player)
        {
            try
            {
                var sessionData = player.GetSessionData();
                if (sessionData == null) return;

                StopRouteMonitor(player);
                StopLoadingTimer(sessionData);
                DialogContracts.Remove(player.Value);

                if (sessionData.OrderData.Loading)
                {
                    sessionData.OrderData.Loading = false;
                    Trigger.ClientEvent(player, "freeze", false);
                }

                var orderId = sessionData.OrderData.Order;
                if (orderId != -1 && !sessionData.OrderData.IsSystemContract)
                {
                    if (BusinessManager.Orders.TryGetValue(orderId, out var businessId) &&
                        BusinessManager.BizList.TryGetValue(businessId, out var business))
                    {
                        var order = business.Orders.FirstOrDefault(item => item.UID == orderId);
                        if (order != null) order.Taked = false;
                    }

                    RefundReservedFunds(sessionData.OrderData);
                }

                ResetOrder(sessionData);
                ClearRouteVisuals(player);
            }
            catch (Exception e)
            {
                Log.Write($"CancelOrder Exception: {e}");
            }
        }

        private static void RefundReservedFunds(OrderData orderData)
        {
            if (!orderData.FundsReserved || orderData.ReservedPayment <= 0 ||
                !BusinessManager.BizList.TryGetValue(orderData.ReservedBusinessId, out var business) ||
                !MoneySystem.Bank.Accounts.TryGetValue(business.BankID, out var businessBank))
                return;

            businessBank.Balance += orderData.ReservedPayment;
            businessBank.IsSave = true;
            orderData.FundsReserved = false;
        }

        private static Vector3 GetDestination(OrderData orderData)
        {
            return orderData.IsSystemContract
                ? orderData.SystemDestination
                : orderData.WayPoint?.UnloadPoint;
        }

        private static bool IsAssignedTruckerVehicle(ExtPlayer player, ExtVehicle vehicle)
        {
            if (player == null || vehicle == null || !vehicle.Exists ||
                vehicle.Model != NAPI.Util.GetHashKey(TruckerModel) ||
                !vehicle.HasSharedData(TruckerVehicleVariable) ||
                !vehicle.GetSharedData<bool>(TruckerVehicleVariable))
                return false;

            var sessionData = player.GetSessionData();
            var localData = vehicle.GetVehicleLocalData();
            return sessionData?.RentData?.Vehicle == vehicle &&
                   localData != null && localData.WorkId == JobsId.Trucker;
        }

        private static void StopLoadingTimer(SessionData sessionData)
        {
            if (sessionData?.TimersData.LoadMatsTimer == null) return;
            Timers.Stop(sessionData.TimersData.LoadMatsTimer);
            sessionData.TimersData.LoadMatsTimer = null;
        }

        private static void StopRouteMonitor(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData?.TimersData.TruckerRouteTimer == null) return;
            Timers.Stop(sessionData.TimersData.TruckerRouteTimer);
            sessionData.TimersData.TruckerRouteTimer = null;
        }

        private static void ResetOrder(SessionData sessionData)
        {
            sessionData.OrderData = new OrderData();
        }

        private static void ClearRouteVisuals(ExtPlayer player)
        {
            Trigger.ClientEvent(player, "deleteCheckpoint", LoadingCheckpointId);
            Trigger.ClientEvent(player, "deleteCheckpoint", BusinessDeliveryCheckpointId);
            Trigger.ClientEvent(player, "deleteCheckpoint", SystemDeliveryCheckpointId);
            Trigger.ClientEvent(player, "clearWaypoint");
        }

        private static void AddTruckerExperience(CharacterData characterData, int amount)
        {
            var jobId = (int)JobsId.Trucker;
            if (!characterData.JobSkills.ContainsKey(jobId))
                characterData.JobSkills[jobId] = 0;
            characterData.JobSkills[jobId] = Math.Min(1000, characterData.JobSkills[jobId] + amount);
        }

        private static void UpdateQuestProgress(ExtPlayer player, int payment)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || qMain.GetQuestsLine(player, Zdobich.QuestName) != (int)zdobich_quests.Stage11)
                return;

            sessionData.WorkData.PointsCount += payment;
            if (sessionData.WorkData.PointsCount >= 500)
            {
                qMain.UpdateQuestsStage(player, Zdobich.QuestName, (int)zdobich_quests.Stage11, 1, isUpdateHud: true);
                qMain.UpdateQuestsComplete(player, Zdobich.QuestName, (int)zdobich_quests.Stage11, true);
            }
            else
            {
                qMain.UpdateQuestsData(player, Zdobich.QuestName, (int)zdobich_quests.Stage11,
                    sessionData.WorkData.PointsCount.ToString());
            }
        }

        public static void OnPlayerDeath(ExtPlayer player)
        {
            CancelOrder(player);
        }

        // New routes are paid immediately. This only flushes rewards left by
        // the previous implementation before the migration.
        public static int TakePaydayReward(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null || sessionData.TruckerPendingPayment <= 0) return 0;
            var legacyReward = sessionData.TruckerPendingPayment;
            sessionData.TruckerPendingPayment = 0;
            return legacyReward;
        }

        // Compatibility entry point for old phone code. It cannot select a
        // route, but it may start loading an already accepted native contract.
        public static void playerGotProducts(ExtPlayer player)
        {
            if (IsPointProduct(player.Position))
                OnGetProductTrucker(player);
        }
    }
}
