const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'client_packages', 'interface', 'lifehud', 'Smartphone2');
const jsPath = path.join(root, 'smartphone.js');
let js = fs.readFileSync(jsPath, 'utf8');

const newShell = `$("body").append(\`
<div id="smartphoneApp">
<template>
<div v-show="isOpen" id="iphoneBlock">
    <div id="iphoneFrame">
        <div @click="phoneClick" id="iphoneContent">
            <div id="rwIsland"><span class="cam"></span></div>
            <div id="iphoneAppContent" :class="app_appContentClass" :style="app_appContentStyle">
                <div v-show="app_enableTopbar" class="d-flex" :style="{'background': app_topbarBackground }" style="padding-top: 5px; padding-left: 20px; padding-right: 17px; transition: .4s all;">
                    <div class="app-text s-12 f-m" :class="{'app-c-black': app_whiteApp}">{{ serverTime }}</div>
                    <div class="ml-auto" style="margin-top: 2px; margin-right: 5px; display:flex; gap:6px; align-items:center;">
                        <svg width="16" height="11" viewBox="0 0 18 12" :class="{'app-c-black': app_whiteApp, 'app-c-white': !app_whiteApp}"><g fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></g></svg>
                        <svg width="15" height="11" viewBox="0 0 17 12" fill="currentColor" :class="{'app-c-black': app_whiteApp, 'app-c-white': !app_whiteApp}"><path d="M8.5 2C11 2 13.3 3 15 4.6l-1.3 1.4C12.2 4.7 10.4 4 8.5 4S4.8 4.7 3.3 6L2 4.6C3.7 3 6 2 8.5 2zm0 3.7c1.4 0 2.7.5 3.7 1.4l-1.4 1.4c-.6-.6-1.4-.9-2.3-.9s-1.7.3-2.3.9L4.8 7.1c1-.9 2.3-1.4 3.7-1.4zm0 3.6c.6 0 1.1.2 1.5.6L8.5 11.5 7 10c.4-.4.9-.6 1.5-.6z"/></svg>
                        <svg width="22" height="11" viewBox="0 0 26 12" :class="{'app-c-black': app_whiteApp, 'app-c-white': !app_whiteApp}"><rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke="currentColor" stroke-opacity=".5"/><rect x="2" y="2" width="18" height="8" rx="1.5" fill="currentColor"/><rect x="23" y="3.5" width="2" height="5" rx="1" fill="currentColor" fill-opacity=".5"/></svg>
                    </div>
                </div>
                <keep-alive>
                    <component :is="currentApp" ref="currentApp"></component>
                </keep-alive>
                <div v-show="app_enableBottom" @click="openMainScreen();" id="iphoneAppBottom" :class="{'black': app_whiteApp}"></div>
                <div v-show="app_enableBottom" id="iphoneAppBottomArea"></div>
            </div>
        </div>
    </div>
</div>
<div id="iphoneNotifyBlock" :style="{'bottom': isOpen ? 700 : 100 }"></div>
</template>
</div>
\`);`;

const shellRe = /^\$\("body"\)\.append\(`[\s\S]*?<\/template>\r?\n<\/div>\r?\n\`\);/;
if (!shellRe.test(js)) {
  console.error('Shell pattern not found');
  process.exit(1);
}
js = js.replace(shellRe, newShell.replace(/\n/g, '\r\n'));

const newMainScreen = `mainScreenApp=createSmartphoneApp("mainScreenApp",{template:\`
        <div class="d-flex column app-content rw-home">
            <div class="rw-grid">
                <div class="rw-app" @click="openAction('news')"><div class="rw-icon"><img src="Smartphone/redwood/news.png" alt=""></div><div class="rw-label">Новости</div></div>
                <div class="rw-app" @click="openAction('mysim')"><div class="rw-icon"><img src="Smartphone/redwood/my_sim.png" alt=""></div><div class="rw-label">My SIM</div></div>
                <div class="rw-app" @click="openAction('govnews')"><div class="rw-icon"><img src="Smartphone/redwood/gov_news.png" alt=""></div><div class="rw-label">Гос. Новости</div></div>
                <div class="rw-app" @click="openAction('bank')"><div class="rw-icon"><img src="Smartphone/redwood/bank.png" alt=""></div><div class="rw-label">Банк</div></div>

                <div class="rw-app" @click="openAction('gps')"><div class="rw-icon"><img src="Smartphone/redwood/gps.png" alt=""></div><div class="rw-label">GPS</div></div>
                <div class="rw-app" @click="openAction('auto')"><div class="rw-icon"><img src="Smartphone/redwood/auto.png" alt=""></div><div class="rw-label">Авто</div></div>
                <div class="rw-app" @click="openAction('radio')"><div class="rw-icon"><img src="Smartphone/redwood/radio.png" alt=""></div><div class="rw-label">Радио</div></div>
                <div class="rw-app" @click="openAction('arena')"><div class="rw-icon"><img src="Smartphone/redwood/arena.png" alt=""></div><div class="rw-label">Арена</div></div>

                <div class="rw-app" @click="openAction('brawl')"><div class="rw-icon"><img src="Smartphone/redwood/brawl.png" alt=""></div><div class="rw-label">Brawl</div></div>
                <div class="rw-app" @click="openAction('calc')"><div class="rw-icon"><img src="Smartphone/redwood/calculator.png" alt=""></div><div class="rw-label">Калькулятор</div></div>
                <div class="rw-app" @click="openAction('vito')"><div class="rw-icon"><img src="Smartphone/redwood/5vito.png" alt=""></div><div class="rw-label">5VITO</div></div>
                <div class="rw-app" @click="openAction('cyber')"><div class="rw-icon"><img src="Smartphone/redwood/cyber_lizard.png" alt=""></div><div class="rw-label">CyberLizard</div></div>

                <div class="rw-app" @click="openAction('lottery')"><div class="rw-icon"><img src="Smartphone/redwood/lottery.png" alt=""></div><div class="rw-label">Лотерея</div></div>
                <div class="rw-app" @click="openAction('race')"><div class="rw-icon"><img src="Smartphone/redwood/race.png" alt=""></div><div class="rw-label">Гонка</div></div>
                <div class="rw-app" @click="openAction('match')"><div class="rw-icon"><img src="Smartphone/redwood/match.png" alt=""></div><div class="rw-label">Match</div></div>
                <div class="rw-app" @click="openAction('neon')"><div class="rw-icon"><img src="Smartphone/redwood/neon.png" alt=""></div><div class="rw-label">Неон</div></div>

                <div class="rw-app" @click="openAction('settings')"><div class="rw-icon"><img src="Smartphone/redwood/settings.png" alt=""></div><div class="rw-label">Настройки</div></div>
                <div class="rw-app" @click="openAction('stats')"><div class="rw-icon"><img src="Smartphone/redwood/statistics.png" alt=""></div><div class="rw-label">Статистика</div></div>
                <div class="rw-app" @click="openAction('compass')"><div class="rw-icon"><img src="Smartphone/redwood/compass.png" alt=""></div><div class="rw-label">Компас</div></div>
                <div class="rw-app" @click="openAction('snake')"><div class="rw-icon"><img src="Smartphone/redwood/snake.png" alt=""></div><div class="rw-label">Змейка</div></div>

                <div class="rw-app" @click="openAction('casino')"><div class="rw-icon"><img src="Smartphone/redwood/casino.png" alt=""></div><div class="rw-label">Казино</div></div>
                <div class="rw-app" @click="openAction('postop')"><div class="rw-icon"><img src="Smartphone/redwood/post_op.png" alt=""></div><div class="rw-label">PostOP</div></div>
                <div class="rw-app" @click="openAction('gang')"><div class="rw-icon"><img src="Smartphone/redwood/gang.png" alt=""></div><div class="rw-label">Банда</div></div>
                <div class="rw-app" @click="openAction('org')"><div class="rw-icon"><img src="Smartphone/redwood/organization.png" alt=""></div><div class="rw-label">Организация</div></div>
            </div>
            <div class="rw-dots"><span class="dot active"></span><span class="dot"></span></div>
            <div class="rw-dock">
                <div class="rw-app" @click="openAction('phone')"><div class="rw-icon"><img src="Smartphone/redwood/phone.png" alt=""></div></div>
                <div class="rw-app" @click="openAction('messages')"><div class="rw-icon"><img src="Smartphone/redwood/messages.png" alt=""></div></div>
                <div class="rw-app" @click="openAction('camera')"><div class="rw-icon"><img src="Smartphone/redwood/camera.png" alt=""></div></div>
                <div class="rw-app" @click="openAction('browser')"><div class="rw-icon"><img src="Smartphone/redwood/browser.png" alt=""></div></div>
            </div>
        </div>
    \`,data:{whiteApp:!1,enableBottom:!0,appContentClass:"app-ms-bg"},methods:{
openAction(id){
  const local={
    news:()=>this.openNewsApp(),
    mysim:()=>this.openMySIMApp(),
    govnews:()=>this.openGovNewsApp(),
    bank:()=>this.openBankApp(),
    gps:()=>this.openGPSApp(),
    auto:()=>this.openCarApp(),
    radio:()=>this.openRadioApp(),
    lottery:()=>this.openLottery(),
    race:()=>this.openRaceApp(),
    neon:()=>this.openNeonApp(),
    phone:()=>this.openPhoneApp(),
    messages:()=>this.openSmsApp(),
    camera:()=>this.createScreen(),
    browser:()=>this.openBrowser(),
    brawl:()=>this.openRadioApp()
  };
  if(local[id]) return local[id]();
  try{ if(typeof mp!=="undefined"&&mp.trigger) mp.trigger("client.lifehud.phone.action", id); }catch(e){}
},
openPhoneApp(){smartphoneAppVue.openApp(phoneApp,null)},
openSmsApp(){smartphoneAppVue.openApp(phoneAppMessanger,null)},
openNewsApp(){smartphoneAppVue.openApp(newsApp,null)},
openMySIMApp(){smartphoneAppVue.openApp(mySimApp,null)},
async openMpApp(){mp.trigger("__call_remote_event","server_mazeBankArena_open",(await rpc.callClient("client_mazeBankArena_isFirstOpen"))),smartphoneAppVue.taskClose()},
openBankApp(){smartphoneAppVue.openApp(bankApp,null)},
openGPSApp(){smartphoneAppVue.openApp(gpsApp,null)},
openCarApp(){smartphoneAppVue.openApp(carApp,null)},
openRadioApp(){smartphoneAppVue.openApp(radioApp,null)},
openGovNewsApp(){smartphoneAppVue.openApp(govNewsApp,null)},
openContracts(){smartphoneAppVue.openApp(familyContractApp,null)},
openLottery(){smartphoneAppVue.openApp(lotteryApp,null)},
openRaceApp(){smartphoneAppVue.openApp(raceApp,null)},
openNeonApp(){smartphoneAppVue.openApp(neonApp,null)},
createScreen(){smartphoneAppVue.isOpen=!1,mp.trigger("client_smartphone_cursor",!1),mp.trigger("__client_smartphone_camera")},
openBrowser(){smartphoneAppVue.taskClose(),mp.trigger("client_smartphone_openBrowser")}
}});`;

const mainRe = /mainScreenApp=createSmartphoneApp\("mainScreenApp",\{[\s\S]*?\}\}\);/;
if (!mainRe.test(js)) {
  console.error('mainScreenApp pattern not found');
  process.exit(1);
}
js = js.replace(mainRe, newMainScreen.replace(/\n/g, '\r\n'));

fs.writeFileSync(jsPath, js, 'utf8');
console.log('patched smartphone.js', js.length);
