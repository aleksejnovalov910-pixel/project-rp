const fs = require('fs');
const path = require('path');

const jsPath = path.join(
  __dirname,
  '..',
  'client_packages',
  'interface',
  'lifehud',
  'Smartphone2',
  'smartphone.js'
);
let js = fs.readFileSync(jsPath, 'utf8');

// --- Replace home grid (remove gang/org/cyber, rearrange) ---
const homeRe = /mainScreenApp=createSmartphoneApp\("mainScreenApp",\{[\s\S]*?\}\}\);/;
if (!homeRe.test(js)) {
  console.error('mainScreenApp not found');
  process.exit(1);
}

const newHome = `mainScreenApp=createSmartphoneApp("mainScreenApp",{template:\`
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
                <div class="rw-app" @click="openAction('lottery')"><div class="rw-icon"><img src="Smartphone/redwood/lottery.png" alt=""></div><div class="rw-label">Лотерея</div></div>

                <div class="rw-app" @click="openAction('race')"><div class="rw-icon"><img src="Smartphone/redwood/race.png" alt=""></div><div class="rw-label">Гонка</div></div>
                <div class="rw-app" @click="openAction('match')"><div class="rw-icon"><img src="Smartphone/redwood/match.png" alt=""></div><div class="rw-label">Match</div></div>
                <div class="rw-app" @click="openAction('neon')"><div class="rw-icon"><img src="Smartphone/redwood/neon.png" alt=""></div><div class="rw-label">Неон</div></div>
                <div class="rw-app" @click="openAction('settings')"><div class="rw-icon"><img src="Smartphone/redwood/settings.png" alt=""></div><div class="rw-label">Настройки</div></div>

                <div class="rw-app" @click="openAction('stats')"><div class="rw-icon"><img src="Smartphone/redwood/statistics.png" alt=""></div><div class="rw-label">Forbes</div></div>
                <div class="rw-app" @click="openAction('compass')"><div class="rw-icon"><img src="Smartphone/redwood/compass.png" alt=""></div><div class="rw-label">Компас</div></div>
                <div class="rw-app" @click="openAction('snake')"><div class="rw-icon"><img src="Smartphone/redwood/snake.png" alt=""></div><div class="rw-label">Змейка</div></div>
                <div class="rw-app" @click="openAction('casino')"><div class="rw-icon"><img src="Smartphone/redwood/casino.png" alt=""></div><div class="rw-label">Казино</div></div>

                <div class="rw-app" @click="openAction('postop')"><div class="rw-icon"><img src="Smartphone/redwood/post_op.png" alt=""></div><div class="rw-label">PostOP</div></div>
                <div class="rw-app" @click="openAction('contracts')"><div class="rw-icon"><img src="Smartphone/app_contracts.png" alt=""></div><div class="rw-label">Контракты</div></div>
            </div>
            <div class="rw-dots"><span class="dot active"></span></div>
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
    brawl:()=>this.openRadioApp(),
    calc:()=>smartphoneAppVue.openApp(calcApp,null),
    settings:()=>smartphoneAppVue.openApp(settingsApp,null),
    match:()=>smartphoneAppVue.openApp(matchApp,null),
    contracts:()=>this.openContracts()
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

js = js.replace(homeRe, newHome.replace(/\n/g, '\r\n'));

// --- Fix phone app tab icons (keypad / contacts / history) ---
const keypadSvg = `<svg :class="{'app-c-gray': openTab != 0, 'app-c-blue': openTab == 0}" class="pe-none" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="5" r="1.7"/><circle cx="12" cy="5" r="1.7"/><circle cx="18" cy="5" r="1.7"/><circle cx="6" cy="11" r="1.7"/><circle cx="12" cy="11" r="1.7"/><circle cx="18" cy="11" r="1.7"/><circle cx="6" cy="17" r="1.7"/><circle cx="12" cy="17" r="1.7"/><circle cx="18" cy="17" r="1.7"/></svg>`;

const contactsSvg = `<svg :class="{'app-c-gray': openTab != 1 && openTab != 3 && openTab != 4 && openTab != 5, 'app-c-blue': !(openTab != 1 && openTab != 3 && openTab != 4 && openTab != 5)}" class="pe-none" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>`;

const historySvg = `<svg :class="{'app-c-gray': openTab != 2, 'app-c-blue': openTab == 2}" class="pe-none" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 11h5v-2h-4V6h-2v7z"/></svg>`;

// Replace first tab icon (Набор) - the big grid one before Набор span
const tab0Re = /(<div class="app-phone-menuTabIcon" @click="openTab = 0">)\s*<svg[\s\S]*?<\/svg>/;
const tab1Re = /(<div class="app-phone-menuTabIcon" @click="openTab = 1">)\s*<svg[\s\S]*?<\/svg>/;
const tab2Re = /(<div class="app-phone-menuTabIcon" @click="openTab = 2">)\s*<svg[\s\S]*?<\/svg>/;

if (!tab0Re.test(js) || !tab1Re.test(js) || !tab2Re.test(js)) {
  console.error('phone tab icons not found');
  process.exit(1);
}
js = js.replace(tab0Re, `$1${keypadSvg}`);
js = js.replace(tab1Re, `$1${contactsSvg}`);
js = js.replace(tab2Re, `$1${historySvg}`);

// Better car image fallback to redwood auto icon
js = js.replace(
  't.src="Smartphone/app_car_ico.svg"',
  't.src="Smartphone/redwood/auto.png"'
);
js = js.replace(
  'return t?`package://interface/lifehud/CasinoMenu/assets/vehicles/${t}.png`:"Smartphone/app_car_ico.svg"',
  'return t?`package://interface/lifehud/CasinoMenu/assets/vehicles/${t}.png`:"Smartphone/redwood/auto.png"'
);

fs.writeFileSync(jsPath, js, 'utf8');
console.log('patched home + phone icons + car fallback');
