/**
 * Smoke: TZ cmds that must have a live [Command] (not commented).
 * Run: node scripts/smoke-admin-handlers.js
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

execSync('node scripts/audit-admin-command-handlers.js', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
const audit = JSON.parse(fs.readFileSync(path.join(__dirname, 'audit-admin-command-handlers.json'), 'utf8'));

const mustHaveChat = [
  'fly', 'spcar', 'gotocar', 'goto_apt', 'goto_house', 'tpcar', 'history', 'uncuff',
  'uninvite', 'offunjail', 'offuninvite', 'veh_color', 'bansync', 'fixmerger',
  'connecttype', 'updatecdn', 'tr_ev_start', 'check_hand', 'dimension',
  'faction_give_item', 'faction_take_item',
];

let fail = 0;
for (const cmd of mustHaveChat) {
  if (audit.A.some((x) => x.cmd === cmd)) {
    console.error(`FAIL: missing [Command] for ${cmd}`);
    fail++;
  }
}
for (const x of audit.B) {
  // only fail hard stubs (console-only Error / "в разработке"), not handlerStub noise
  if (x.stubCons || (mustHaveChat.includes(x.cmd) && x.stubHandler)) {
    console.error(`FAIL: stub ${x.cmd}`);
    fail++;
  }
}

if (fail) {
  console.error(`Smoke FAILED (${fail})`);
  process.exit(1);
}
console.log(`Smoke OK: ${mustHaveChat.length} critical cmds present, A=${audit.A.length} B=${audit.B.length}, ok=${audit.okCount}/${audit.total}`);
