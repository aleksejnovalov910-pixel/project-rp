const fs = require('fs');
const { execFileSync } = require('child_process');
const mysql = 'C:\\Program Files\\MariaDB 12.3\\bin\\mysql.exe';
const out = execFileSync(mysql, [
  '-uroot', '-proot', '--batch', '--raw', '-e',
  'SELECT id,fraction,number,model,position,rotation,rank,defaultrank,colorprim,colorsec,components,isDimension FROM next.fractionvehicles ORDER BY id;',
  'next',
], { encoding: 'utf8' });

function esc(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

const lines = out.trim().split(/\r?\n/).slice(1);
const vals = lines.map((line) => {
  const c = line.split('\t');
  return `\t(${c[0]}, ${c[1]}, '${esc(c[2])}', '${esc(c[3])}', '${esc(c[4])}', '${esc(c[5])}', ${c[6]}, ${c[7]}, ${c[8]}, ${c[9]}, '${esc(c[10])}', ${c[11]})`;
});

const sql = `-- --------------------------------------------------------
-- fractionvehicles: crime keep + GTA5RP wiki gov fleets (2026-07-20)
-- --------------------------------------------------------
/*!40000 ALTER TABLE \`fractionvehicles\` DISABLE KEYS */;
DELETE FROM \`fractionvehicles\`;
INSERT INTO \`fractionvehicles\` (\`id\`, \`fraction\`, \`number\`, \`model\`, \`position\`, \`rotation\`, \`rank\`, \`defaultrank\`, \`colorprim\`, \`colorsec\`, \`components\`, \`isDimension\`) VALUES
${vals.join(',\n')};
/*!40000 ALTER TABLE \`fractionvehicles\` ENABLE KEYS */;
`;
fs.writeFileSync('c:/Users/Admin/Desktop/Life5RP-repo/DB/fractionvehicles.sql', sql);
console.log('dumped', vals.length, 'rows');
