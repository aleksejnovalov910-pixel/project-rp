const fs = require('fs');
const path = require('path');

const fixes = [
    {
        file: 'resources/NeptuneEvo/Core/Robbery.cs',
        line: 834,
        text: '                            Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У вас уже есть радиоперехватчик.", 5000); ',
    },
    {
        file: 'resources/NeptuneEvo/Jobs/Port.cs',
        line: 206,
        text: '                Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, "Вы получили груз", 5000);',
    },
];

const root = path.join(__dirname, '..', 'dotnet');
for (const { file, line, text } of fixes) {
    const full = path.join(root, file);
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    lines[line - 1] = text;
    fs.writeFileSync(full, lines.join('\n'), 'utf8');
    console.log('Fixed', file, line);
}
