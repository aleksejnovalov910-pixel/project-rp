const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'dotnet');

function fix(file, replacements) {
    const full = path.join(root, file);
    let c = fs.readFileSync(full, 'utf8');
    let n = 0;
    for (const [re, rep] of replacements) {
        const next = c.replace(re, rep);
        if (next !== c) n++;
        c = next;
    }
    if (n) {
        fs.writeFileSync(full, c, 'utf8');
        console.log('Fixed', file, n);
    }
}

fix('resources/NeptuneEvo/Core/Robbery.cs', [
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, "[^"]*", 2000\);\s*\n\s*return;\s*\n\s*\}\s*\n\s*if \(sessionData\.SafeHackAttempts/s,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "Неверный пароль", 2000);\n                    return;\n                }\n                if (sessionData.SafeHackAttempts'],
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, \$"[^"]*\{g\.Hour\}:\{g\.Minute\}:\{g\.Second\}"[^"]*", 3000\);/g,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, $"Подождите ещё {g.Hour}:{g.Minute}:{g.Second}", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, \$"[^"]*\{g\.Minute\}:\{g\.Second\}"[^"]*", 3000\);/g,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, $"Подождите ещё {g.Minute}:{g.Second}", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Success, NotifyPosition\.BottomCenter, \$"[^"]*\{\(int\)\(Convert\.ToInt32\(Bags\.Data\) \* 0\.97\)\}[^"]*", 3000\);/,
        'Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, $"Вы получили {(int)(Convert.ToInt32(Bags.Data) * 0.97)}$. Комиссия составила {(int)(Convert.ToInt32(Bags.Data) * 0.03)}$ от суммы ограбления", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, "[^"]*страхов[^"]*", 5000\);/i,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, "У вас уже есть медицинская страховка.", 5000);'],
]);

fix('resources/NeptuneEvo/Fractions/CrimeMissions.cs', [
    [/Notify\.Send\(player, NotifyType\.Info, NotifyPosition\.BottomCenter, \$"[^"]*\{text\}[^"]*", 3000\);/g,
        'Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter, $"Вы получили заказ в {text} для транспортировки. Доставьте его в указанное на карте место", 3000);'],
]);

fix('resources/NeptuneEvo/Core/Autoschool.cs', [
    [/Notify\.Send\(player, NotifyType\.Warning, NotifyPosition\.BottomCenter, \$"[^"]*60[^"]*", 3000\);/,
        'Notify.Send(player, NotifyType.Warning, NotifyPosition.BottomCenter, $"Если вы не вернётесь в машину в течение 60 секунд, то экзамен провалится", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Warning, NotifyPosition\.BottomCenter, \$"[^"]*", 3000\);\s*\n\s*return;/,
        'Notify.Send(player, NotifyType.Warning, NotifyPosition.BottomCenter, $"Вы провалили экзамен", 3000);\n                    return;'],
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, \$"[^"]*дальноб[^"]*", 3000\);/i,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, $"Вы не можете сдавать на права", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Info, NotifyPosition.BottomCenter, \$"[^"]*кategori[^"]*B[^"]*", 3000\);/i,
        'Notify.Send(player, NotifyType.Info, NotifyPosition.BottomCenter, $"Можно сдавать экзамен, категория B", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Error, NotifyPosition\.BottomCenter, \$"[^"]*провал[^"]*", 3000\);/i,
        'Notify.Send(player, NotifyType.Error, NotifyPosition.BottomCenter, $"Вы провалили экзамен", 3000);'],
    [/Notify\.Send\(player, NotifyType\.Success, NotifyPosition.BottomCenter, \$"[^"]*права[^"]*", 3000\);/i,
        'Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, $"Вы успешно сдали экзамен", 3000);'],
]);

fix('resources/NeptuneEvo/Jobs/Truckers.cs', [
    [/Notify\.Send\(player, NotifyType\.Success, NotifyPosition\.BottomCenter, "[^"]*", 10000\);/,
        'Notify.Send(player, NotifyType.Success, NotifyPosition.BottomCenter, "Откройте телефон для взятия заказа", 10000);'],
]);
