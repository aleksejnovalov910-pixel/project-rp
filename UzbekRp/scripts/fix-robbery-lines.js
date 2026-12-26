const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'dotnet/resources/NeptuneEvo/Core/Robbery.cs');
let lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
lines = lines.map((line) => {
    if (!line.includes('Notify.Send')) return line;
    if (!line.includes('\uFFFD') && !line.includes('�')) return line;
    if (line.includes('BottomCenter, "') && line.includes(', 2000)'))
        return line.replace(/BottomCenter, "[^"]*"/, 'BottomCenter, "Неверный пароль"');
    if (line.includes('{g.Hour}'))
        return line.replace(/BottomCenter, \$"[^"]*"/, 'BottomCenter, $"Подождите ещё {g.Hour}:{g.Minute}:{g.Second}"');
    if (line.includes('{g.Minute}') && line.includes('{g.Second}'))
        return line.replace(/BottomCenter, \$"[^"]*"/, 'BottomCenter, $"Подождите ещё {g.Minute}:{g.Second}"');
    if (line.includes('RadioInterceptor'))
        return line.replace(/BottomCenter, "[^"]*"/, 'BottomCenter, "У вас уже есть радиоперехватчик."');
    if (line.includes('страхов') || line.includes('RadioInterceptor') || line.includes('case 81'))
        return line;
    return line;
});
fs.writeFileSync(file, lines.join('\n'), 'utf8');
console.log('Robbery line fixes done');
