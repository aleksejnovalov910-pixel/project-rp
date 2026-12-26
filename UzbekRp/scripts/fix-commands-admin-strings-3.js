const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'dotnet/resources/NeptuneEvo/Core/Commands.cs');

const R = [
    ['NAPI.Chat.SendChatMessageToAll("?!{#DF5353}" + $"������������� {sessionData.Name} ���� �������������� � ������ {targetName} � ��������")',
        'NAPI.Chat.SendChatMessageToAll("?!{#DF5353}" + $"Администратор {sessionData.Name} снял предупреждение с игрока {targetName} в оффлайне")'],
    ['"�������������: /createpromo ��������_��������� login"', '"Использование: /createpromo промокод_промокода login"'],
    ['"�������������: /checkpromo ��������_���������"', '"Использование: /checkpromo промокод_промокода"'],
    ['"�������������: /addmedia login"', '"Использование: /addmedia login"'],
    ['"�������������: /delmedia login"', '"Использование: /delmedia login"'],
    ['Trigger.SendChatMessage(player, "~r~�� ��������� ��������� ����� �������!")',
        'Trigger.SendChatMessage(player, "~r~Вы установили максимальную цену бензина!")'],
    ['Trigger.SendChatMessage(player, "~r~�� ��������� ��������� ����� ��������!")',
        'Trigger.SendChatMessage(player, "~r~Вы установили максимальную цену бензина!")'],
    ['Trigger.SendChatMessage(player, "~r~������ ����� ������� ���")',
        'Trigger.SendChatMessage(player, "~r~Неверный тип предмета для")'],
    ['Trigger.SendChatMessage(player, "~r~mats - ���������")',
        'Trigger.SendChatMessage(player, "~r~mats - материалы")'],
    ['Trigger.SendChatMessage(player, "~r~drugs - ���������")',
        'Trigger.SendChatMessage(player, "~r~drugs - наркотики")'],
    ['Trigger.SendChatMessage(player, "~r~medkits - ���. �������")',
        'Trigger.SendChatMessage(player, "~r~medkits - аптечки")'],
    ['Trigger.SendChatMessage(player, "~r~money - ������")',
        'Trigger.SendChatMessage(player, "~r~money - деньги")'],
    ['Trigger.SendChatMessage(player, "~r~����� �� ���� ��� ���")',
        'Trigger.SendChatMessage(player, "~r~Такого дома еще нет")'],
    ['Trigger.SendChatMessage(player, "~r~��� ��� �� �����, �� ������ ���� �������.")',
        'Trigger.SendChatMessage(player, "~r~Пол уже не тот, вы должны быть женщиной.")'],
    ['Trigger.SendChatMessage(player, "�� ������ ������ � ������ �������, ������� ������ ��������")',
        'Trigger.SendChatMessage(player, "Вы должны указать в форме команды, корректное имя персонажа")'],
    ['Trigger.SendChatMessage(player, "�� �������� ������ ���� ������ ��� �������.")',
        'Trigger.SendChatMessage(player, "Вы включили режим чата только для админов.")'],
    ['Trigger.SendChatMessage(player, "�� ������ ������ � ����������, ��������� �������� ������ ��������.")',
        'Trigger.SendChatMessage(player, "Вы должны указать в параметрах, используйте корректное имя персонажа.")'],
    ['Trigger.SendChatMessage(player, "�� ������ ������ � ���������� ��� ������, ��������� �������� ������ ��������.")',
        'Trigger.SendChatMessage(player, "Вы должны указать в параметрах имя игрока, используйте корректное имя персонажа.")'],
    ['Trigger.SendChatMessage(player, "�� ������� �������� ��������� ����������.")',
        'Trigger.SendChatMessage(player, "Вы успешно изменили максимальный возраст.")'],
    ['Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "�� ������� ����� ��������� � ���� ������", 3000)',
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "Вы успешно телепортировали в зону боя", 3000)'],
    ['Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "�� ������� ������ � ����� �������� ������.", 3000)',
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "Вы успешно выдали в форме бизнесмена.", 3000)'],
    ['[Command(AdminCommands.Crimeban, "�����������: /crimeban [ID ������] [�������]", GreedyArg = true)]',
        '[Command(AdminCommands.Crimeban, "Использование: /crimeban [ID игрока] [причина]", GreedyArg = true)]'],
    ['[Command(AdminCommands.Uncrimeban, "�����������: /uncrimeban [ID ������]")]',
        '[Command(AdminCommands.Uncrimeban, "Использование: /uncrimeban [ID игрока]")]'],
    ['[Command(AdminCommands.Offcrimeban, "�����������: /offcrimeban [���_�������] [�������]", GreedyArg = true)]',
        '[Command(AdminCommands.Offcrimeban, "Использование: /offcrimeban [ник_игрока] [причина]", GreedyArg = true)]'],
    ['[Command(AdminCommands.Offuncrimeban, "�����������: /offuncrimeban [���_�������]")]',
        '[Command(AdminCommands.Offuncrimeban, "Использование: /offuncrimeban [ник_игрока]")]'],
    ['await using var db = new ServerBD("MainDB");//� ��������� ������',
        'await using var db = new ServerBD("MainDB");//В отдельном потоке'],
    ['msg: "�������� ���.���� {code}"', 'msg: "Начисление бонус.кода {code}"'],
    ['"��������� ����� ���������� ��� � ������"', '"Максимальная цена бензина уже в системе"'],
    ['Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.CantFindPlayer), 3000); // ����� �� ������',
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, LangFunc.GetText(LangType.Ru, DataName.CantFindPlayer), 3000);'],
];

let content = fs.readFileSync(FILE, 'utf8');
let count = 0;
for (const [from, to] of R) {
    const n = content.split(from).length - 1;
    if (n > 0) {
        content = content.split(from).join(to);
        count += n;
    }
}

// Command attribute strings for jail
const jailFixes = [
    ['"�����������: /jail [ID] [�����] [�������]"', '"Использование: /jail [ID] [время] [причина]"'],
    ['"�����������: /offjail [UUID] [���_�������] [�����] [�������]"', '"Использование: /offjail [UUID] [ник_игрока] [время] [причина]"'],
];
for (const [from, to] of jailFixes) {
    if (content.includes(from)) {
        content = content.split(from).join(to);
        count++;
    }
}

// IPL / Effect admin feedback
const misc = [
    ['Trigger.SendChatMessage(player, "�� �������� Effect: "', 'Trigger.SendChatMessage(player, "Вы включили Effect: "'],
    ['Trigger.SendChatMessage(player, "�� ��������� Effect: "', 'Trigger.SendChatMessage(player, "Вы выключили Effect: "'],
    ['Trigger.SendChatMessage(player, "�� ��������� IPL: "', 'Trigger.SendChatMessage(player, "Вы загрузили IPL: "'],
    ['Trigger.SendChatMessage(player, "�� ���������� IPL: "', 'Trigger.SendChatMessage(player, "Вы выгрузили IPL: "'],
];
for (const [from, to] of misc) {
    if (content.includes(from)) {
        content = content.split(from).join(to);
        count++;
    }
}

fs.writeFileSync(FILE, content, 'utf8');
console.log('Part 3 replacements:', count);

const notifyLeft = content.split(/\r?\n/).filter((line) => {
    if (line.trim().startsWith('//')) return false;
    if (!line.includes('\uFFFD')) return false;
    return /Notify\.Send|SendChatMessage|Trigger\.Send|AdminLog|Command\(/.test(line);
}).length;
console.log('Remaining user-facing corrupted lines:', notifyLeft);
