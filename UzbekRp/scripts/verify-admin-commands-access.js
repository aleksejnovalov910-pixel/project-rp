/**
 * Verifies DefaultAdminAccess in CommandsAccess.cs matches the TZ command list.
 * Run: node scripts/verify-admin-commands-access.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CS = path.join(ROOT, 'dotnet/resources/NeptuneEvo/Functions/CommandsAccess.cs');

const EXPECTED = {
  1: ['help','players_find_jobs','goto_house','goto_apt','dimension','dimension_sync','dimension_get_my','dimension_get','check_hand','check_inventory','exit','kickme','healup','inv','fly','fly2','re','re2','reof','faction_veh_list','slap','kill','goto','gotoup','gethere','spcar','hp','satiety','pm','tpcar','gotocar','uncuff','set_gps','history','check_military_card','fdimension','bleeding_get_source','veh_find','veh_repair','veh_info','veh_full_fuel','unmute','dped_tp','family_house_info','trains_info'],
  2: ['mute','weapon_ban','vehicle_ban','unjail','tpc','sethp','mba_kick','sp','heal','mute_report','prison','uo_delete','marketplace_stash'],
  3: ['ainvite','unmute_report','fkick','pm_block','pm_unblock','players_jobs_data','kick','warn','ban','control_block_time','force_rename','faction_list','cinema_clear','cinema_join','cinema_skip','theft_vehicle_list','cayoperico_get_owner','family_info'],
  4: ['bizwar_cancel','capture_cancel','o','ainvite_rank','amakeleader','clearchat','veh_inv','vehicle_info','weapon_durability','makeleader','offuninvite','zone_control','veh_color','offprison','offmute','offunjail','offwarn','offweapon_ban','offvehicle_ban','sban','uninvite','aveh'],
  5: ['aad','force_gender','offforce_gender','offforce_rename','ptime','unwarn','offunwarn','setrank','offsetname','unban','getlogin','skipquest','stopmatwars','hardban','iban','siban','offiban','makeadmin','unadmin','arank'],
  6: ['give_item','jail','offjail','banip','unbanip','bansocial','unbansocial','redname','giveexp','givelvl','agl','hideme','setbizmafia','setcolour','setskin','sc','sac','pa','sa','ishard','adminlog','medialist','addmedia','delmedia','startmatwars','skin','setvehcord','delobjects','tsc','goadditem','nalog','acancel','notify_all','set_voice_range','take_militarycard','offtake_militarycard','history_admin','faction_give_item','faction_take_item','faction_veh_model','playerlimit_removewhitelist','playerlimit_addwhitelist','getrb','givegun','delgun','giveammo','take_medicalcard','offtake_medicalcard','mba_enable','mba_stat','voting_info','voting_add_member','voting_delete_member','voting_set_desc','voting_set_minlevel','voting_start','voting_end','voting_reset'],
  7: ['restart','save','banlogin','givevip','payday','offgivevip','stt','svm','svn','svh','setfractun','setfracveh','vehs','fclear','aclear','enablefunc','setfamily','spvehs','give_licence','give_militarycard'],
  8: ['givecarnumber','carcoupon','givedp','createpromo','checkpromo','offgivemoney','giveclothes','givemoney','takeoffbiz','vlist','setbliporg','delbliporg','hidenick','newsimcard','createbusiness','createunloadpoint','changebiztax','deletebusiness','setproductbyindex','allsetprod','deleteproducts','changebizprice','changehouseprice','housetypeprice','delhouseowner','dmgmodif','vehcustom','vehcustompcolor','vehcustomscolor','sl','sw','st','loadipl','unloadipl','loadprop','unloadprop','starteffect','stopeffect','createsafe','removesafe','setvehdirt','tr_ev_start','removegarage','createhouse','setparkplace','setgarage','removehouse','housechange','updateadminaccess','defaultadminaccess','connecttype','fixmerger','MoneyMultiplier','expmultiplier','ecosync','bansync','refreshsystemstate','updatecdn','reloadresources','saveserver','refresh','refreseverydayaward','drone','promosync','bonussync','makemedia','unmedia'],
};

// aliases allowed in access dict but not required in TZ first mention
const ALIASES = new Set(['veh', 'setnameoff', 'oftake_militarycard']);

const src = fs.readFileSync(CS, 'utf8');
const start = src.indexOf('new Dictionary<string, sbyte>()');
const end = src.indexOf('});', start);
if (start < 0 || end < 0) {
  console.error('FAIL: DefaultAdminAccess dictionary not found');
  process.exit(1);
}
const block = src.slice(start, end);
const re = /\{\s*AdminCommands\.(\w+)\s*,\s*(\d+)\s*\}/g;
const constRe = /public const string (\w+) = "([^"]+)";/g;
const constMap = {};
let m;
while ((m = constRe.exec(src))) constMap[m[1]] = m[2];

const found = {};
while ((m = re.exec(block))) {
  const key = constMap[m[1]] || m[1];
  found[key] = parseInt(m[2], 10);
}

let errors = 0;
for (const [lvlStr, cmds] of Object.entries(EXPECTED)) {
  const lvl = parseInt(lvlStr, 10);
  for (const cmd of cmds) {
    if (!(cmd in found)) {
      console.error(`MISSING: ${cmd} (expected L${lvl})`);
      errors++;
    } else if (found[cmd] !== lvl) {
      console.error(`WRONG LEVEL: ${cmd} has ${found[cmd]}, expected ${lvl}`);
      errors++;
    }
  }
}

for (const cmd of Object.keys(found)) {
  const expectedLvl = Object.entries(EXPECTED).find(([, list]) => list.includes(cmd));
  if (!expectedLvl && !ALIASES.has(cmd)) {
    console.error(`EXTRA (not in TZ): ${cmd} @ ${found[cmd]}`);
    errors++;
  }
}

if (errors) {
  console.error(`\nFAIL: ${errors} issue(s)`);
  process.exit(1);
}
console.log(`OK: ${Object.keys(found).length} commands match TZ minranks`);
