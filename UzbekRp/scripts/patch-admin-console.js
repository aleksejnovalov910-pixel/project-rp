const fs = require('fs');
const path = 'c:/Users/Administrator/Desktop/Life5RP-repo/client_packages/cef/AdminConsole/js/console.js';
let s = fs.readFileSync(path, 'utf8');

s = s.replace(
  'rpc.on("client_browser_adminConsole_loadCommand",e=>{commandList=e.map(e=>({command:e[0],desc:e[1],argType:e[2]}))});',
  'function normalizeAdminCommandRow(e){if(!Array.isArray(e)||!e.length)return null;return{command:String(e[0]||"").replace(/^\\//,"").toLowerCase(),desc:e[1]||"",argType:e.slice(2).map(String)}};rpc.on("client_browser_adminConsole_loadCommand",e=>{commandList=(Array.isArray(e)?e:[]).map(normalizeAdminCommandRow).filter(Boolean)});'
);

const oldAuth = 'async onPassEnter(e){if(!(6>e.length))try{await serverAPI.getAsync("server_admin_auth",e),this.app.auth=!0}catch(e){this.notifyError(e),this.app.form.pass=""}}';
const newAuth = 'async onPassEnter(e){if(e.length<6){this.notifyError("Пароль не может быть меньше 6 символов.");this.app.form.pass="";return}try{const result=await this.waitForAdminPassEnter(e);if(result){this.notifyText("Вы успешно вошли в админ систему.");this.app.auth=true;mp.trigger("AdminAuthSuccess")}else{this.notifyError("Ошибка входа в админ систему.")}}catch(error){this.notifyError(error);this.app.form.pass=""}}waitForAdminPassEnter(pass){return new Promise((resolve)=>{mp.trigger("client:AdminPassEnter",pass);this._passResolve=()=>resolve(true)})}console_resolve(){if(typeof this._passResolve==="function"){this._passResolve();this._passResolve=null}}';

if (s.includes(oldAuth)) {
  s = s.replace(oldAuth, newAuth);
} else {
  console.warn('WARN: oldAuth not found');
}

s = s.replace(
  'async function console_toggle(){(await rpc.callClient("client_getGlobalValue","isAuth"))&&((await rpc.callClient("client_getGlobalValue","startAdminAuth"))||0!=(await rpc.callClient("client_getGlobalValue","adminLevel")))&&!(await rpc.callClient("client_getGlobalValue","isChatOpen"))&&(await adminConsole.toggle())}',
  'async function console_toggle(){await adminConsole.toggle()}'
);

s = s.replace(
  'function console_setAdminLevel(e){adminConsole.app.auth=0<e,adminConsole.app.level=e,8<=e&&adminConsole.app.tabs.push({name:"\\u041A\\u043E\\u0434",template:codeTab}),0===e&&adminConsole.isOpen()&&adminConsole.hide()}',
  'function console_setAdminLevel(e){adminConsole.app.level=e,8<=e&&!adminConsole.app.tabs.some(t=>t.template===codeTab)&&adminConsole.app.tabs.push({name:"Код",template:codeTab}),0===e&&adminConsole.isOpen()&&adminConsole.hide()}'
);

s = s.replace('@click="selectReport(r.id)"', '@click="selectReport(r)"');
s = s.replace(
  'data:()=>({reportList:[],reportData:[],openReport:-1,messageForm:""})',
  'data:()=>({reportList:[],reportData:[],openReport:-1,reportPlayerId:-1,messageForm:""})'
);
s = s.replace(
  'async selectReport(e){try{const t=await serverAPI.getAsync("server_reportSystem_getReportData",e);this.reportData={number:t[0],id:e,cId:t[1],hasAns:!!t[2],media:!!t[3],leader:!!t[4],list:t[5].map(e=>({name:e[0],text:e[1]}))},this.openReport=e,this.$nextTick(()=>{this.$refs.chat.scrollTop=this.$refs.chat.scrollHeight})}catch(e){adminConsole.notifyError(e),this.openReport=-1}}',
  'async selectReport(r){try{const t=await serverAPI.getAsync("server_reportSystem_getReportData",r.number);const n=typeof r.id==="number"?r.id:parseInt(r.id,10);this.reportData={number:t[0],cId:t[1],hasAns:!!t[2],media:!!t[3],leader:!!t[4],list:t[5].map(e=>({name:e[0],text:e[1]}))},this.openReport=r.number,this.reportPlayerId=Number.isFinite(n)?n:-1,this.$nextTick(()=>{this.$refs.chat.scrollTop=this.$refs.chat.scrollHeight})}catch(e){adminConsole.notifyError(e),this.openReport=-1,this.reportPlayerId=-1}}'
);
s = s.replace('@click="reToPlayer(openReport)"', '@click="reToPlayer(reportPlayerId)"');
s = s.replace('@click="teleportTo(openReport)"', '@click="teleportTo(reportPlayerId)"');
s = s.replace('@click="teleportToUp(openReport)"', '@click="teleportToUp(reportPlayerId)"');
s = s.replace('@click="gethereTo(openReport)"', '@click="gethereTo(reportPlayerId)"');
s = s.replace('@click="dimension(openReport)"', '@click="dimension(reportPlayerId)"');
s = s.replace('@click="setGPSToPlayer(openReport, 0)"', '@click="setGPSToPlayer(reportPlayerId, 0)"');
s = s.replace('@click="setGPSToPlayer(openReport, 1)"', '@click="setGPSToPlayer(reportPlayerId, 1)"');
s = s.replace('@click="openPlayerTab(openReport)"', '@click="openPlayerTab(reportPlayerId)"');
s = s.replace('ID Игрока: {{ openReport }}', 'ID Игрока: {{ reportPlayerId }}');
s = s.replace(
  'sendChat(e){0==e.length||(rpc.triggerServer("server_adminConsole_chat_sendText",e),this.input="")}',
  'sendChat(e){0==e.length||(serverAPI.send("server_adminConsole_chat_sendText",e),this.input="")}'
);
s = s.replace(
  'createVeh(e,t,n){rpc.triggerServer("server_adminConsole_vehicle_create",{model:e,number:this.vehicleNumber,mode:t,put:n})}',
  'createVeh(e,t,n){serverAPI.send("server_adminConsole_vehicle_create",{model:e,number:this.vehicleNumber,mode:t,put:n})}'
);
s = s.replace(
  'gotoVeh(e){rpc.triggerServer("server_adminConsole_vehicle_goto",e.id)}',
  'async gotoVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_goto",e.id)}catch(e){adminConsole.notifyError(e)}}'
);
s = s.replace(
  'gethereVeh(e){rpc.triggerServer("server_adminConsole_vehicle_gethere",e.id)}',
  'async gethereVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_gethere",e.id)}catch(e){adminConsole.notifyError(e)}}'
);
s = s.replace(
  'deleteVeh(e){rpc.triggerServer("server_adminConsole_vehicle_delete",e.id)}',
  'async deleteVeh(e){try{await serverAPI.getAsync("server_adminConsole_vehicle_delete",e.id);this.updateLsit()}catch(e){adminConsole.notifyError(e)}}'
);
s = s.replace(
  'async sendPlayerAction(e,t){let n=await serverAPI.getAsync("server_adminConsole_playerAction",{name:e,player:this.player.nick,params:t});if(n&&n.error)return void adminConsole.notifyError(n.errorText)}',
  'async sendPlayerAction(e,t){try{await serverAPI.getAsync("server_adminConsole_playerAction",{name:e,player:this.player.nick,params:t})}catch(e){adminConsole.notifyError(e)}}'
);
s = s.replace(
  'let o=await adminConsole.openModalAsync(t,n,r.map(e=>({type:e[0],text:e[1],value:e[2]||""}))),a=await serverAPI.getAsync("server_adminConsole_playerAction",{name:e,player:this.player.nick,params:o});if(a&&a.error)return void adminConsole.notifyError(a.errorText)',
  'let o=await adminConsole.openModalAsync(t,n,r.map(e=>({type:e[0],text:e[1],value:e[2]||""})));await serverAPI.getAsync("server_adminConsole_playerAction",{name:e,player:this.player.nick,params:o})'
);
s = s.replace(/rpc\.callServer\("server_adminConsole/g, 'serverAPI.getAsync("server_adminConsole');

fs.writeFileSync(path, s);

if (!s.includes('`);var commandList=[];const varList')) {
  console.error('ERROR: console.js template literal closing backtick is broken');
  process.exit(1);
}

require('child_process').execSync(`node --check "${path.replace(/\//g, '\\\\')}"`, { stdio: 'inherit' });
console.log('Patched console.js OK');
