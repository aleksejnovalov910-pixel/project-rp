const fs = require('fs');
const path = require('path');

const fixes = [
    {
        file: 'resources/NeptuneEvo/Core/Robbery.cs',
        subs: [
            [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, "[^"]*BitMain\.[^"]*", 5000\);/,
                'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У вас нет BitMain.", 5000);'],
            [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, "[^"]*GTX_1050\.[^"]*", 5000\);/,
                'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У вас нет GTX_1050.", 5000);'],
            [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, "[^"]*RTX_4090\.[^"]*", 5000\);/,
                'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У вас нет RTX_4090.", 5000);'],
        ],
    },
    {
        file: 'resources/NeptuneEvo/Fractions/GangCapture.cs',
        subs: [
            [/EventSys\.SendCoolMsg\(player, "[^"]*", "[^"]*", LangFunc\.GetText\(LangType\.Ru, DataName\.YouWasTpNearClaimRegion\)/g,
                'EventSys.SendCoolMsg(player, "Капт", "Телепорт", LangFunc.GetText(LangType.Ru, DataName.YouWasTpNearClaimRegion)'],
        ],
    },
    {
        file: 'resources/NeptuneEvo/Inventory/Tent/Repository.cs',
        subs: [
            [/EventSys\.SendCoolMsg\(player,"[^"]*", "[^"]*", \$"\{LangFunc\.GetText\(LangType\.Ru, DataName\.RentTentExpand\)\}"/,
                'EventSys.SendCoolMsg(player,"Рынок", "Аренда палатки", $"{LangFunc.GetText(LangType.Ru, DataName.RentTentExpand)}"'],
        ],
    },
    {
        file: 'resources/NeptuneEvo/Fractions/CrimeMissions.cs',
        subs: [
            [/Notify\.Send\(player, NotifyType\.Success, NotifyPosition\.BottomCenter, "[^"]*", 3000\);\s*\n\s*Trigger\.ClientEvent\(player, "createWaypoint"/,
                'Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, "Вы приняли задание", 3000);\n                    Trigger.ClientEvent(player, "createWaypoint"'],
        ],
    },
];

const root = path.join(__dirname, '..', 'dotnet');
for (const { file, subs } of fixes) {
    const full = path.join(root, file);
    let content = fs.readFileSync(full, 'utf8');
    let changed = false;
    for (const [re, rep] of subs) {
        if (re.test(content)) {
            content = content.replace(re, rep);
            changed = true;
        }
        re.lastIndex = 0;
    }
    if (changed) {
        fs.writeFileSync(full, content, 'utf8');
        console.log('Fixed', file);
    }
}

// CrimeMissions manual line fixes
const crimeFile = path.join(root, 'resources/NeptuneEvo/Fractions/CrimeMissions.cs');
let crime = fs.readFileSync(crimeFile, 'utf8');
const crimeMap = [
    ['"�� ���������� ������"', '"Вы приняли задание"'],
    ['"���������� ���� �����"', '"Доставьте груз банде"'],
    ['"�������� ������ � ����������� �������"', '"Погрузите груз в указанный транспорт"'],
    ['"��������� ������ � �����, ���������� �� �����"', '"Разгрузите груз в банде, ожидайте на месте"'],
    ['"���������� �� ������ ������"', '"Транспорт не подходит заданию"'],
    ['"���������� �����"', '"Транспорт далеко"'],
    ['"�� ������ ������� ��������� ���������� ������"', '"Вы должны быть рядом с транспортом доставки"'],
    ['"�� �������� ���������� ������. ������ � �� � �������� � �����, ������� �������� � GPS ����������."',
        '"Вы приняли транспортное задание. Сядьте в ТС и доставьте груз в банду, точка отмечена в GPS навигаторе."'],
];
let crimeChanged = false;
for (const [from, to] of crimeMap) {
    if (crime.includes(from)) {
        crime = crime.split(from).join(to);
        crimeChanged = true;
    }
}
if (crimeChanged) {
    fs.writeFileSync(crimeFile, crime, 'utf8');
    console.log('Fixed CrimeMissions.cs literals');
}
