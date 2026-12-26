using GTANetworkAPI;
using NeptuneEvo.Handles;
using NeptuneEvo.Players;
using NeptuneEvo.Players.Models;
using NeptuneEvo.Character;
using NeptuneEvo.Character.Models;
using NeptuneEvo.Fractions;
using NeptuneEvo.Fractions.Models;
using NeptuneEvo.Fractions.Player;
using NeptuneEvo.Table.Models;
using NeptuneEvo.Chars;
using NeptuneEvo.Chars.Models;
using NeptuneEvo.GUI;
using NeptuneEvo.Jobs;
using NeptuneEvo.Table.Tasks.Models;
using NeptuneEvo.Table.Tasks.Player;
using Redage.SDK;
using System;
using System.Collections.Generic;
using System.Text;
using Localization;

namespace NeptuneEvo.Core
{
    public class PlayerDialogRepository : Script
    {
        private static readonly nLog Log = new nLog("Core.PlayerDialog");

        public static readonly string[] LicDisplayNames =
        {
            "На мотоцикл",
            "На вождение",
            "На грузовой транспорт",
            "На водный транспорт",
            "На вертолёт",
            "На самолёт",
            "На оружие",
            "На медицину",
            "На парамедика",
        };

        public static void ClearDialog(ExtPlayer player)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null) return;
            sessionData.PlayerDialogData = null;
            Trigger.ClientEvent(player, "client_dialog_hide");
        }

        public static void ShowDialog(ExtPlayer player, string type, string header, string text, string buttons)
        {
            Trigger.ClientEvent(player, "client_dialog_show", type, header, text, buttons);
        }

        private static bool ValidateGovInteraction(ExtPlayer player, ExtPlayer target, RankToAccess access, bool requireCuffed = true)
        {
            var sessionData = player.GetSessionData();
            if (sessionData == null) return false;

            var memberFractionData = player.GetFractionMemberData();
            if (memberFractionData == null)
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.NoDostup), 3000);
                return false;
            }

            if (!player.IsFractionAccess(access))
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.NoDostup), 3000);
                return false;
            }

            if (!sessionData.WorkData.OnDuty && Manager.FractionTypes[memberFractionData.Id] == FractionsType.Gov)
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.WorkDayNotStarted), 3000);
                return false;
            }

            if (player.IsInVehicle) return false;

            var targetSessionData = target.GetSessionData();
            var targetCharacterData = target.GetCharacterData();
            if (targetSessionData == null || targetCharacterData == null) return false;

            if (player.Position.DistanceTo(target.Position) > 3f)
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.PlayerTooFar), 3000);
                return false;
            }

            if (requireCuffed && !targetSessionData.CuffedData.Cuffed)
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.NoCuffed), 3000);
                return false;
            }

            return true;
        }

        public static void OpenSearchDialog(ExtPlayer player, ExtPlayer target)
        {
            try
            {
                if (!ValidateGovInteraction(player, target, RankToAccess.Search)) return;

                var targetCharacterData = target.GetCharacterData();
                if (targetCharacterData == null) return;

                Commands.RPChat("sme", player, LangFunc.GetText(LangType.Ru, DataName.SearchingTarget), target);
                player.AddTableScore(TableTaskId.Item13);

                var sessionData = player.GetSessionData();
                sessionData.PlayerDialogData = new PlayerDialogSession
                {
                    Target = target,
                    Mode = "search",
                };

                var searchActions = new List<string> { "passport", "seize", "close" };
                if (IsTargetGovEmployee(target))
                {
                    searchActions.Insert(1, "certificate");
                }

                sessionData.PlayerDialogData.SearchActions = searchActions;

                var buttonLabels = new List<string>();
                foreach (var action in searchActions)
                {
                    switch (action)
                    {
                        case "passport": buttonLabels.Add("Паспорт"); break;
                        case "certificate": buttonLabels.Add("Удостоверение"); break;
                        case "seize": buttonLabels.Add("Изъять нелегальное"); break;
                        case "close": buttonLabels.Add("Закрыть"); break;
                    }
                }

                var text = BuildSearchDialogText(target, targetCharacterData);
                ShowDialog(player, "MSG", "ОБЫСК", text, string.Join("\n", buttonLabels));
            }
            catch (Exception e)
            {
                Log.Write($"OpenSearchDialog Exception: {e.ToString()}");
            }
        }

        private static bool IsTargetGovEmployee(ExtPlayer target)
        {
            var memberFractionData = target.GetFractionMemberData();
            if (memberFractionData == null) return false;
            return Manager.GovIds.Contains(memberFractionData.Id);
        }

        private static string BuildSearchDialogText(ExtPlayer target, CharacterData targetCharacterData)
        {
            var itemNames = new List<string>();
            var weapons = new List<string>();

            string locationName = $"char_{targetCharacterData.UUID}";
            if (Chars.Repository.ItemsData.ContainsKey(locationName))
            {
                foreach (var inventoryItemsData in Chars.Repository.ItemsData[locationName].Values)
                {
                    foreach (KeyValuePair<int, InventoryItemData> itemData in inventoryItemsData)
                    {
                        var itemInfo = Chars.Repository.ItemsInfo[itemData.Value.ItemId];
                        if (itemData.Value.ItemId == ItemId.Debug) continue;
                        if (itemInfo.functionType == newItemType.Clothes && itemData.Value.ItemId != ItemId.Bag) continue;
                        if (itemInfo.functionType == newItemType.Weapons)
                            weapons.Add($"{itemInfo.Name} {itemData.Value.Data}");
                        else if (itemData.Value.ItemId != ItemId.Bag)
                            itemNames.Add($"{itemInfo.Name} x{itemData.Value.Count}");
                    }
                }
            }

            int bagsSqlId = Chars.Repository.isBackpackItemsData(target);
            if (bagsSqlId != 0 && Chars.Repository.ItemsData.ContainsKey($"backpack_{bagsSqlId}") &&
                Chars.Repository.ItemsData[$"backpack_{bagsSqlId}"].ContainsKey("backpack"))
            {
                foreach (KeyValuePair<int, InventoryItemData> itemData in Chars.Repository.ItemsData[$"backpack_{bagsSqlId}"]["backpack"])
                {
                    var itemInfo = Chars.Repository.ItemsInfo[itemData.Value.ItemId];
                    if (itemData.Value.ItemId == ItemId.Debug) continue;
                    if (itemInfo.functionType == newItemType.Clothes) continue;
                    if (itemInfo.functionType == newItemType.Weapons)
                        weapons.Add(LangFunc.GetText(LangType.Ru, DataName.inabag, itemInfo.Name, itemData.Value.Data));
                    else
                        itemNames.Add(LangFunc.GetText(LangType.Ru, DataName.inabag, itemInfo.Name, itemData.Value.Count));
                }
            }

            var sb = new StringBuilder();
            sb.Append("{V_BTN}{T_LEFT}\n");
            sb.Append("{SF}Вещи:{SC}\n");
            foreach (var line in itemNames) sb.Append(line).Append('\n');

            sb.Append("\n{SF}Оружие:{SC}\n");
            foreach (var line in weapons) sb.Append(line).Append('\n');

            sb.Append("\n{SF}Оружие в руках:{SC}\n");
            var targetSessionData = target.GetSessionData();
            if (targetSessionData != null && targetSessionData.ActiveWeap.Index >= 0)
            {
                var handWeapon = Chars.Repository.GetItemData(target, "fastSlots", targetSessionData.ActiveWeap.Index);
                if (handWeapon.ItemId != ItemId.Debug && Chars.Repository.ItemsInfo.ContainsKey(handWeapon.ItemId))
                {
                    var handInfo = Chars.Repository.ItemsInfo[handWeapon.ItemId];
                    sb.Append($"{handInfo.Name} {handWeapon.Data}");
                }
            }

            return sb.ToString();
        }

        public static void OpenTakeLicDialog(ExtPlayer player, ExtPlayer target)
        {
            try
            {
                if (!ValidateGovInteraction(player, target, RankToAccess.TakeLic)) return;

                var targetCharacterData = target.GetCharacterData();
                if (targetCharacterData == null) return;

                var licLines = new List<string>();
                var licIndices = new List<int>();
                for (int i = 0; i < LicDisplayNames.Length; i++)
                {
                    if (i >= targetCharacterData.Licenses.Count) break;
                    licLines.Add(LicDisplayNames[i]);
                    licIndices.Add(i);
                }

                if (licLines.Count == 0)
                {
                    Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У игрока нет лицензий", 3000);
                    return;
                }

                var sessionData = player.GetSessionData();
                sessionData.PlayerDialogData = new PlayerDialogSession
                {
                    Target = target,
                    Mode = "takeLic",
                    LicIndices = licIndices,
                };

                ShowDialog(player, "LIST", "ЗАБРАТЬ ЛИЦЕНЗИЮ", string.Join("\n", licLines), "Отмена");
            }
            catch (Exception e)
            {
                Log.Write($"OpenTakeLicDialog Exception: {e.ToString()}");
            }
        }

        public static void OpenFineIssueDialog(ExtPlayer player, ExtPlayer target)
        {
            try
            {
                if (!ValidateGovInteraction(player, target, RankToAccess.Ticket, requireCuffed: false)) return;

                var sessionData = player.GetSessionData();
                sessionData.PlayerDialogData = new PlayerDialogSession
                {
                    Target = target,
                    Mode = "fineIssue",
                    FineStep = 1,
                };

                ShowDialog(player, "INPUT", "ШТРАФ", "{T_LEFT}\n{SF}Введите сумму штрафа ($):{SC}", "Далее\nОтмена");
            }
            catch (Exception e)
            {
                Log.Write($"OpenFineIssueDialog Exception: {e.ToString()}");
            }
        }

        public static void OpenFineReceiveDialog(ExtPlayer target, ExtPlayer officer, int sum, string reason)
        {
            try
            {
                var sessionData = target.GetSessionData();
                if (sessionData == null) return;

                sessionData.PlayerDialogData = new PlayerDialogSession
                {
                    Target = officer,
                    Mode = "fineReceive",
                    TicketAmount = sum,
                    TicketReason = reason,
                };

                var officerName = officer.Name.Replace('_', ' ');
                var text = $"{{V_BTN}}{{T_LEFT}}\n{{SF}}Сотрудник:{{SC}}\n{officerName}\n\n{{SF}}Сумма:{{SC}}\n{sum}$\n\n{{SF}}Причина:{{SC}}\n{reason}";
                ShowDialog(target, "MSG", "ШТРАФ", text, "Оплатить\nОтказаться");
            }
            catch (Exception e)
            {
                Log.Write($"OpenFineReceiveDialog Exception: {e.ToString()}");
            }
        }

        private static RankToAccess GetLicenseAccess(int licenseIndex)
        {
            switch (licenseIndex)
            {
                case 4: return RankToAccess.TakeHelLic;
                case 5: return RankToAccess.TakePlaneLic;
                case 6: return RankToAccess.TakeGunLic;
                default: return RankToAccess.TakeLic;
            }
        }

        public static void RevokeLicense(ExtPlayer player, ExtPlayer target, int licenseIndex)
        {
            var access = GetLicenseAccess(licenseIndex);
            if (!player.IsFractionAccess(access))
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.NoDostup), 3000);
                return;
            }

            var characterData = player.GetCharacterData();
            var targetCharacterData = target.GetCharacterData();
            if (characterData == null || targetCharacterData == null) return;

            if (licenseIndex < 0 || licenseIndex >= targetCharacterData.Licenses.Count || licenseIndex >= LicDisplayNames.Length)
                return;

            if (!targetCharacterData.Licenses[licenseIndex])
            {
                Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У игрока нет этой лицензии", 3000);
                return;
            }

            targetCharacterData.Licenses[licenseIndex] = false;
            string licName = LicDisplayNames[licenseIndex];
            Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, $"Вы изъяли лицензию «{licName}» у игрока [{target.Value}]", 3000);
            Notify.Send(target, NotifyType.Warning, NotifyPosition.BottomCenter, $"Гражданин [{player.Value}] изъял у Вас лицензию «{licName}»", 3000);
            GameLog.FracLog(player.GetFractionId(), characterData.UUID, targetCharacterData.UUID, player.Name, target.Name, $"takeLic_{licenseIndex}");
        }

        private static void ShowTargetPassport(ExtPlayer player, ExtPlayer target)
        {
            var targetCharacterData = target.GetCharacterData();
            if (targetCharacterData == null) return;

            Docs.ShowTargetDocuments(player, target);
            Trigger.ClientEvent(player, "newPassport", target, targetCharacterData.UUID);
        }

        [RemoteEvent("server_dialog_clickButton")]
        public static void OnDialogClickButton(ExtPlayer player, int buttonId, string inputValue)
        {
            try
            {
                var sessionData = player.GetSessionData();
                if (sessionData == null || sessionData.PlayerDialogData == null) return;

                var dialog = sessionData.PlayerDialogData;

                if (dialog.Mode == "gunShopPick")
                {
                    GunShopRobbery.CancelShopPicker(player);
                    return;
                }

                if (dialog.Mode == "foodReplenish")
                {
                    ClearDialog(player);
                    GolodSystem.HandleFoodReplenishDialog(player, buttonId);
                    return;
                }

                if (dialog.Mode == "truckerUnload")
                {
                    Jobs.Truckers.HandleDialogButton(player, buttonId);
                    return;
                }

                if (dialog.Mode == "govIllegal")
                {
                    ClearDialog(player);
                    return;
                }

                var target = dialog.Target;
                if (target == null || !target.IsCharacterData()) { ClearDialog(player); return; }

                if (dialog.Mode == "takeLic")
                {
                    ClearDialog(player);
                    return;
                }

                if (dialog.Mode == "fineIssue")
                {
                    var fineTarget = dialog.Target;
                    if (fineTarget == null || !fineTarget.IsCharacterData()) { ClearDialog(player); return; }

                    if (buttonId == 1)
                    {
                        ClearDialog(player);
                        return;
                    }

                    if (dialog.FineStep == 1)
                    {
                        var sumText = inputValue?.Trim() ?? "";
                        if (sumText.Contains('.')) sumText = sumText.Replace(".", "");
                        if (!int.TryParse(sumText, out int sum) || sum <= 0)
                        {
                            Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.VvedireCorrect), 3000);
                            return;
                        }
                        if (sum > Main.TicketLimit)
                        {
                            Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, $"Ограничение по штрафу {Main.TicketLimit}", 3000);
                            return;
                        }

                        dialog.TicketAmount = sum;
                        dialog.FineStep = 2;
                        ShowDialog(player, "INPUT", "ШТРАФ", "{T_LEFT}\n{SF}Введите причину штрафа:{SC}", "Выписать\nОтмена");
                        return;
                    }

                    if (dialog.FineStep == 2)
                    {
                        var reason = inputValue?.Trim() ?? "";
                        if (string.IsNullOrEmpty(reason))
                        {
                            Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.VvedireCorrect), 3000);
                            return;
                        }

                        FractionCommands.ticketToTarget(player, fineTarget, dialog.TicketAmount, reason);
                        ClearDialog(player);
                    }
                    return;
                }

                if (dialog.Mode == "fineReceive")
                {
                    FractionCommands.ticketConfirm(player, buttonId == 0);
                    ClearDialog(player);
                    return;
                }

                if (dialog.Mode == "search")
                {
                    if (buttonId < 0 || dialog.SearchActions == null || buttonId >= dialog.SearchActions.Count)
                    {
                        ClearDialog(player);
                        return;
                    }

                    var action = dialog.SearchActions[buttonId];
                    switch (action)
                    {
                        case "passport":
                            ShowTargetPassport(player, target);
                            OpenSearchDialog(player, target);
                            return;
                        case "certificate":
                            Docs.ShowTargetCertificate(player, target);
                            OpenSearchDialog(player, target);
                            return;
                        case "seize":
                            Selecting.playerTakeIlleagal(player, target);
                            OpenSearchDialog(player, target);
                            return;
                        default:
                            ClearDialog(player);
                            return;
                    }
                }
            }
            catch (Exception e)
            {
                Log.Write($"OnDialogClickButton Exception: {e.ToString()}");
            }
        }

        [RemoteEvent("server_dialog_clickListItem")]
        public static void OnDialogClickListItem(ExtPlayer player, int listIndex)
        {
            try
            {
                var sessionData = player.GetSessionData();
                if (sessionData == null || sessionData.PlayerDialogData == null) return;

                var dialog = sessionData.PlayerDialogData;

                if (dialog.Mode == "gunShopPick")
                {
                    if (listIndex < 0 || dialog.LicIndices == null || listIndex >= dialog.LicIndices.Count)
                    {
                        GunShopRobbery.CancelShopPicker(player);
                        return;
                    }

                    var businessId = dialog.LicIndices[listIndex];
                    GunShopRobbery.ConfirmShop(player, businessId);
                    return;
                }

                if (dialog.Mode == "truckerShift" || dialog.Mode == "truckerCargo")
                {
                    Jobs.Truckers.HandleDialogListItem(player, listIndex);
                    return;
                }

                if (dialog.Mode == "govIllegal")
                {
                    var fractionId = dialog.FractionId;
                    ClearDialog(player);

                    switch (listIndex)
                    {
                        case 0:
                            Timers.StartOnce(200, () =>
                            {
                                if (!player.IsCharacterData()) return;
                                Fractions.GovIllegalSurrender.OpenInventory(player, fractionId);
                            });
                            break;
                        case 1:
                            if (fractionId != (int)Fractions.Models.Fractions.PRISON)
                                Manager.TryReturnFractionArmor(player, fractionId);
                            break;
                    }

                    return;
                }

                if (dialog.Mode != "takeLic") return;

                var target = dialog.Target;
                if (target == null || !target.IsCharacterData()) { ClearDialog(player); return; }

                if (listIndex < 0 || listIndex >= dialog.LicIndices.Count)
                {
                    ClearDialog(player);
                    return;
                }

                int licenseIndex = dialog.LicIndices[listIndex];
                RevokeLicense(player, target, licenseIndex);
                ClearDialog(player);
            }
            catch (Exception e)
            {
                Log.Write($"OnDialogClickListItem Exception: {e.ToString()}");
            }
        }
    }
}
