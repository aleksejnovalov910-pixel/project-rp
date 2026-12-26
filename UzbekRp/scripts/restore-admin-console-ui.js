const fs = require('fs');

const dumpPath = 'c:/Users/Administrator/Desktop/downtown.gta5rp.com_22005/AdminConsole/console.js';
const consolePath = 'c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js';
const vehicleReportDumpPath = 'c:/Users/Administrator/Desktop/Life5RP-repo/scripts/vehicle-report-dump.chunk.js';
const reportTabPath = 'c:/Users/Administrator/Desktop/Life5RP-repo/scripts/reportTab-new.js';

let dumpChunk = fs.readFileSync(vehicleReportDumpPath, 'utf8');

// Vehicle tab: use serverAPI like rest of repo
dumpChunk = dumpChunk
  .replace(
    'createVeh(e,t,n){rpc.triggerServer("server_adminConsole_vehicle_create",{model:e,number:this.vehicleNumber,mode:t,put:n})}',
    'createVeh(e,t,n){serverAPI.send("server_adminConsole_vehicle_create",{model:e,number:this.vehicleNumber,mode:t,put:n})}'
  )
  .replace(
    'gotoVeh(e){rpc.triggerServer("server_adminConsole_vehicle_goto",e.id)}',
    'async gotoVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_goto",e.id)}catch(e){adminConsole.notifyError(e)}}'
  )
  .replace(
    'gethereVeh(e){rpc.triggerServer("server_adminConsole_vehicle_gethere",e.id)}',
    'async gethereVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_gethere",e.id)}catch(e){adminConsole.notifyError(e)}}'
  )
  .replace(
    'deleteVeh(e){rpc.triggerServer("server_adminConsole_vehicle_delete",e.id)}',
    'async deleteVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_delete",e.id);this.updateLsit()}catch(e){adminConsole.notifyError(e)}}'
  );

// Replace reportTab in chunk with patched two-column version
let reportTab = fs.readFileSync(reportTabPath, 'utf8').trim();
if (!reportTab.startsWith('const ')) {
  reportTab = 'const ' + reportTab;
}

// Sidebar: only refresh button (no quick commands)
reportTab = reportTab.replace(
  /<div class="report-tab-sidebar d-flex column ml-10">[\s\S]*?<\/div>\s*<\/div>\s*`/,
  `<div class="report-tab-sidebar d-flex column ml-10">
                <button @click="updateAsync()" class="c-button">Обновить</button>
            </div>
        </div>
    \``
);

// Remove runQuickCmd helper
reportTab = reportTab.replace(/,async runQuickCmd\(e\)\{[^}]+\}/, '');

// Complete reportTab methods tail from dump (serverAPI)
const reportTail = `async reToPlayer(e){try{await serverAPI.getAsync("server_adminConsole_command",["re",[e]])}catch(e){adminConsole.notifyError(e)}},async teleportTo(e){try{await serverAPI.getAsync("server_adminConsole_command",["goto",[e]])}catch(e){adminConsole.notifyError(e)}},async teleportToUp(e){try{await serverAPI.getAsync("server_adminConsole_command",["gotoup",[e]])}catch(e){adminConsole.notifyError(e)}},async gethereTo(e){try{await serverAPI.getAsync("server_adminConsole_command",["gethere",[e]])}catch(e){adminConsole.notifyError(e)}},async dimension(e){try{await serverAPI.getAsync("server_adminConsole_command",["dimension_sync",[e]])}catch(e){adminConsole.notifyError(e)}},async showPlayerHistory(e){try{await serverAPI.getAsync("server_adminConsole_command",["history",[e]])}catch(e){adminConsole.notifyError(e)}},async setGPSToPlayer(e,t){const n=0===t?await serverAPI.callApiAsync("player.getPosition"):await serverAPI.callApiAsync("player.getWaypointPosition");if(!n)return adminConsole.notifyError("Точка не найдена");try{await serverAPI.getAsync("server_adminConsole_command",["set_gps",[e,n.x,n.y,n.z]]),adminConsole.notifyText(0===t?"Игроку отправлено ваша текущая позиция":"Игроку отправлена позиция метки с вашей карты")}catch(e){adminConsole.notifyError(e)}},async openPlayerTab(e){adminConsole.openTab({template:playerTab},e)},async deleteReport(e){try{await serverAPI.getAsync("server_reportSystem_deleteReport",e),this.openReport=-1,this.reportPlayerId=-1,this.updateAsync()}catch(e){adminConsole.notifyError(e)}},async onOpen(){-1==this.openReport?await this.updateAsync():await this.selectReport({number:this.openReport,id:this.reportPlayerId,blockedBy:this.adminName})}}});function console_reportNewMessage(e,t,n){if(adminConsole.isOpen()&&adminConsole.isCurrentTab(reportTab)){const r=adminConsole.getCurrentTab();r.openReport==e&&r.reportData.list.push({name:unescape(t),text:unescape(n)})}}var LOGS_UPDATE=!1,LOGS=[],KILL_LOGS_UPDATE=!1,KILL_LOGS=[];`;

if (!reportTab.endsWith('},async runQuickCmd')) {
  // reportTab-new.js ends mid-methods — append tail
  if (reportTab.endsWith(',')) reportTab = reportTab.slice(0, -1);
  reportTab = reportTab.replace(/,\s*$/, '') + ',' + reportTail;
} else {
  reportTab = reportTab.replace(/,async runQuickCmd[\s\S]*$/, ',' + reportTail);
}

const reportStart = dumpChunk.indexOf('const reportTab=Vue.component("reportTab"');
if (reportStart < 0) {
  console.error('reportTab not found in dump chunk');
  process.exit(1);
}
dumpChunk = dumpChunk.slice(0, reportStart) + reportTab;

// Splice into console.js
let consoleJs = fs.readFileSync(consolePath, 'utf8');
const startMarker = 'var VEHICLE_LIST=[];const vehicleTab';
const endMarker = 'const logTab=Vue.component';
const startIdx = consoleJs.indexOf(startMarker);
const endIdx = consoleJs.indexOf(endMarker, startIdx);
if (startIdx < 0 || endIdx < 0) {
  console.error('Markers not found in console.js', { startIdx, endIdx });
  process.exit(1);
}

consoleJs = consoleJs.slice(0, startIdx) + dumpChunk + consoleJs.slice(endIdx);
fs.writeFileSync(consolePath, consoleJs);

require('child_process').execSync(`node --check "${consolePath.replace(/\//g, '\\\\')}"`, { stdio: 'inherit' });
console.log('Restored vehicleTab + reportTab UI from dump');
