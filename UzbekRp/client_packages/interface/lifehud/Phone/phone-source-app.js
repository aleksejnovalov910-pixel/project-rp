/* GTA5RP 1:1 Phone — app.js */
const ICONS = 'package://interface/lifehud/Phone/assets/icons/';

const HOME_APPS_HIDDEN = new Set([
  'settings', 'gang', 'stats', 'compass', 'snake', 'neon', 'match', 'postop', 'casino', 'org',
]);

const HOME_APPS = [
  {id:'news',     name:'Новости',      file:'news.png'},
  {id:'mysim',    name:'My SIM',       file:'my_sim.png'},
  {id:'govnews',  name:'Гос. Новости', file:'gov_news.png'},
  {id:'bank',     name:'Банк',         file:'bank.png'},
  {id:'gps',      name:'GPS',          file:'gps.png'},
  {id:'auto',     name:'Авто',         file:'auto.png'},
  {id:'radio',    name:'Радио',        file:'radio.png'},
  {id:'arena',    name:'Арена',        file:'arena.png'},
  {id:'brawl',    name:'Brawl',        file:'brawl.png'},
  {id:'calc',     name:'Калькулятор',  file:'calculator.png'},
  {id:'vito',     name:'5VITO',        file:'5vito.png'},
  {id:'cyber',    name:'CyberLizard',  file:'cyber_lizard.png'},
  {id:'lottery',  name:'Лотерея',      file:'lottery.png'},
  {id:'race',     name:'Гонка',        file:'race.png'},
  {id:'match',    name:'Match',        file:'match.png'},
  {id:'neon',     name:'Неон',         file:'neon.png'},
  {id:'settings', name:'Настройки',    file:'settings.png'},
  {id:'stats',    name:'Статистика',   file:'statistics.png'},
  {id:'compass',  name:'Компас',       file:'compass.png'},
  {id:'snake',    name:'Змейка',       file:'snake.png'},
  {id:'casino',   name:'Казино',       file:'casino.png'},
  {id:'postop',   name:'PostOP',       file:'post_op.png'},
  {id:'gang',     name:'Банда',        file:'gang.png'},
  {id:'org',      name:'Организация',  file:'organization.png'}
].filter((a) => !HOME_APPS_HIDDEN.has(a.id));

const DOCK_APPS = [
  {id:'phone',    name:'Телефон',   file:'phone.png'},
  {id:'messages', name:'Сообщения', file:'messages.png'},
  {id:'camera',   name:'Камера',    file:'camera.png'},
  {id:'browser',  name:'Браузер',   file:'browser.png'}
];

const phoneContainer = document.querySelector('.phone');

const modalVito = document.getElementById('modalVito');
const modalSafari = document.getElementById('modalSafari');
const modalCasino = document.getElementById('modalCasino');
const modalMafia = document.getElementById('modalMafia');
const vpnBadge = document.getElementById('vpnBadge');

function openModal(modalEl) {
  if (modalEl) modalEl.classList.remove('hidden');
  if (phoneContainer) phoneContainer.style.display = 'none';
}

function closeModal(modalEl) {
  if (modalEl) modalEl.classList.add('hidden');
  if (phoneContainer) phoneContainer.style.display = 'block';
}

document.getElementById('btnCloseVito')?.addEventListener('click', () => closeModal(modalVito));
document.getElementById('btnCloseSafari')?.addEventListener('click', () => closeModal(modalSafari));
document.getElementById('btnCloseSafariAlt')?.addEventListener('click', () => closeModal(modalSafari));
document.getElementById('btnCloseCasino')?.addEventListener('click', () => closeModal(modalCasino));
document.getElementById('btnCloseMafia')?.addEventListener('click', () => closeModal(modalMafia));

window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const modals = [modalVito, modalSafari, modalCasino, modalMafia];
  const anyModal = modals.some(m => m && !m.classList.contains('hidden'));
  if (anyModal) {
    modals.forEach(m => m?.classList.add('hidden'));
    if (phoneContainer) phoneContainer.style.display = 'block';
    e.preventDefault();
    e.stopImmediatePropagation();
  }
});

/* ---- Home builder ---- */
function buildIcon(app) {
  const el = document.createElement('div');
  el.className = 'app';
  el.setAttribute('data-appid', app.id);
  el.innerHTML = `<div class="icon"><img src="${ICONS}${app.file}" alt="${app.name}"></div><div class="label">${app.name}</div>`;
  el.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    openApp(app);
  });
  return el;
}

function buildHome() {
  const grid = document.getElementById('appGrid');
  const dock = document.getElementById('dock');
  grid.innerHTML = '';
  dock.innerHTML = '';
  HOME_APPS.forEach(a => grid.appendChild(buildIcon(a)));
  DOCK_APPS.forEach(a => dock.appendChild(buildIcon(a)));
}

/* One delegated click — survives CSS/zoom/re-render better than per-icon listeners */
if (!window.__phoneAppClickDelegated) {
  window.__phoneAppClickDelegated = true;
  document.addEventListener('click', function (e) {
    var shell = document.getElementById('phoneStandaloneShell');
    if (!shell || !shell.classList.contains('open')) return;
    var el = e.target && e.target.closest ? e.target.closest('.app[data-appid]') : null;
    if (!el) return;
    var id = el.getAttribute('data-appid');
    var app = HOME_APPS.concat(DOCK_APPS).find(function (a) { return a.id === id; });
    if (!app) return;
    e.preventDefault();
    e.stopPropagation();
    openApp(app);
  }, true);
}

/* ---- App open/close ---- */
function openApp(app) {
  // Life5RP bridge: existing game handlers take priority when available
  if (typeof window.lifeHudPhoneTryOpenApp === 'function' && window.lifeHudPhoneTryOpenApp(app)) {
    return;
  }

  if (app.id === 'vito') {
    return;
  }
  if (app.id === 'browser') { openModal(modalSafari); return; }
  if (app.id === 'casino')  { openModal(modalCasino); return; }
  if (app.id === 'gang')    { openModal(modalMafia); return; }

  if (vpnBadge) {
    if (['cyber','neon','calc','settings','stats','medical'].includes(app.id)) {
      vpnBadge.classList.remove('hidden');
    } else {
      vpnBadge.classList.add('hidden');
    }
  }

  const screen = document.getElementById('appScreen');
  if (!screen) return;
  screen.innerHTML = renderApp(app);

  const v = document.getElementById('appView');
  if (!v) return;
  v.style.cssText = 'opacity:1;transform:scale(1);pointer-events:auto';
  v.classList.add('open');

  if (app.id === 'snake') setTimeout(initSnake, 100);
  if (app.id === 'auto') setTimeout(loadAutoCars, 50);
  if (app.id === 'news') setTimeout(loadNewsData, 50);
  if (app.id === 'bank') setTimeout(loadBankData, 50);
  if (app.id === 'mysim') setTimeout(loadMySimData, 50);
  if (app.id === 'govnews') setTimeout(loadGovNewsData, 50);
}
window.openApp = openApp;

function closeApp() {
  const v = document.getElementById('appView');
  if (v) {
    v.style.cssText = 'opacity:0;transform:scale(.92);pointer-events:none';
    v.classList.remove('open');
  }
  if (vpnBadge) vpnBadge.classList.add('hidden');
  if (snakeInterval) { clearInterval(snakeInterval); snakeInterval = null; }
  setTimeout(() => { const s = document.getElementById('appScreen'); if (s) s.innerHTML = ''; }, 250);
}
window.closeApp = closeApp;

/* ---- SVG helpers ---- */
const SVG_CLOCK = `<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`;
const SVG_PERSON = `<svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0z"/></svg>`;
const SVG_KEYPAD = `<svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>`;
const SVG_COMPOSE = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#007aff" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/></svg>`;
const SVG_SIM = `<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><rect x="4" y="2" width="16" height="20" rx="2"/><rect x="7" y="10" width="10" height="8" rx="1" fill="none" stroke="#30d158" stroke-width="1.5"/><line x1="12" y1="10" x2="12" y2="18" stroke="#30d158" stroke-width="1"/><line x1="7" y1="14" x2="17" y2="14" stroke="#30d158" stroke-width="1"/></svg>`;
const SVG_HOUSE = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#30d158"><path d="M3 12l9-9 9 9"/><path d="M5 10v10h14V10" fill="none" stroke="#30d158" stroke-width="2"/></svg>`;
const SVG_BUILDING = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2"><rect x="4" y="4" width="16" height="18" rx="1"/><rect x="8" y="8" width="3" height="3"/><rect x="13" y="8" width="3" height="3"/><rect x="8" y="14" width="3" height="3"/><rect x="13" y="14" width="3" height="3"/></svg>`;
const SVG_PHONE_IC = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#30d158"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24 11.72 11.72 0 003.66.58 1 1 0 011 1v3.6a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.6a1 1 0 011 1 11.72 11.72 0 00.58 3.66 1 1 0 01-.24 1.01z"/></svg>`;
const SVG_BUSINESS = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#30d158"><rect x="2" y="7" width="20" height="15" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>`;
const SVG_VOLUME_LOW = `<svg width="18" height="18" viewBox="0 0 24 24" fill="#8e8e93"><path d="M11 5L6 9H2v6h4l5 4V5z"/></svg>`;
const SVG_VOLUME_HIGH = `<svg width="18" height="18" viewBox="0 0 24 24" fill="#8e8e93"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07" fill="none" stroke="#8e8e93" stroke-width="2"/><path d="M19.07 4.93a10 10 0 010 14.14" fill="none" stroke="#8e8e93" stroke-width="2"/></svg>`;
const SVG_TICKET = `<svg width="80" height="80" viewBox="0 0 100 100" fill="none"><rect x="10" y="20" width="80" height="60" rx="8" stroke="#fff" stroke-width="4"/><path d="M35 20v60" stroke="#fff" stroke-width="3" stroke-dasharray="6 4"/><circle cx="62" cy="42" r="8" stroke="#fff" stroke-width="3"/><path d="M58 55h8M54 60h16" stroke="#fff" stroke-width="2"/></svg>`;
const SVG_LIZARD = `<svg width="120" height="120" viewBox="0 0 100 100"><path d="M70 20c-5-8-15-10-22-5s-10 15-5 22c3 5 2 10-2 14l-15 15c-3 3-3 8 0 11s8 3 11 0l15-15c4-4 9-5 14-2 7 5 17 3 22-5s2-17-5-22c-5-3-8-10-5-15" fill="#dc2626"/><circle cx="58" cy="28" r="3" fill="#000"/><path d="M25 75l-8 8M22 72l-8 8" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/></svg>`;
const SVG_PERSON_SETTINGS = `<svg width="28" height="28" viewBox="0 0 24 24" fill="#8e8e93"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0z"/></svg>`;

/* ---- Render each app screen ---- */
function renderApp(app) {
  switch (app.id) {

    case 'phone': return `
      <div class="app-container" style="justify-content:space-between">
        <div id="phoneMainView">
          <div class="app-header"><span class="app-title">Контакты</span><span style="color:#007aff;font-size:28px;font-weight:300;cursor:pointer" onclick="showAddContact()">+</span></div>
          <div class="search-bar"><span style="color:#8e8e93">🔍</span> Поиск...</div>
          <div class="section-label">Важное</div>
          <div class="contact-row" onclick="callContact('Полиция')">Полиция</div>
          <div class="contact-row" onclick="callContact('Медики')">Медики</div>
          <div class="contact-row" onclick="callContact('Такси')">Такси</div>
          <div class="contact-row" onclick="callContact('Механики')">Механики</div>
          <div class="section-label" style="margin-top:14px">B</div>
          <div class="contact-row" onclick="callContact('Bandidos')">Bandidos</div>
          <div class="section-label" style="margin-top:14px">C</div>
          <div class="contact-row" onclick="callContact('Car Meet')">Car Meet</div>
          <div class="section-label" style="margin-top:14px">M</div>
          <div class="contact-row" onclick="callContact('Merryweather')">Merryweather</div>
        </div>
        <div id="phoneAddView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideAddContact()">❮ Назад</span><span class="app-title" style="font-size:20px">Новый контакт</span><span></span></div>
          <input type="text" placeholder="Имя" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:10px" />
          <input type="text" placeholder="Телефон" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:16px" />
          <button onclick="showToast('Контакт сохранён!');hideAddContact()" style="width:100%;height:46px;background:#007aff;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:15px;cursor:pointer">Сохранить</button>
        </div>
        <div id="phoneDialView" style="display:none">
          <div class="app-header"><span class="app-title" style="font-size:20px">Набор</span></div>
          <div id="dialDisplay" style="font-size:32px;font-weight:300;text-align:center;margin:20px 0;min-height:40px"></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:240px;margin:0 auto">
            ${[1,2,3,4,5,6,7,8,9,'*',0,'#'].map(n => `<button onclick="dialPress('${n}')" style="width:64px;height:64px;border-radius:50%;background:#333;border:none;color:#fff;font-size:24px;font-weight:500;cursor:pointer;margin:0 auto">${n}</button>`).join('')}
          </div>
          <button onclick="makeCall()" style="width:64px;height:64px;border-radius:50%;background:#30d158;border:none;color:#fff;font-size:24px;cursor:pointer;margin:16px auto;display:block">📞</button>
        </div>

        <!-- RECENT CALLS VIEW -->
        <div id="phoneRecentView" style="display:none;width:100%">
          <div class="app-header"><span class="app-title">Недавние</span><span></span></div>
          <div id="recentCallsList" style="display:flex;flex-direction:column;gap:2px"></div>
        </div>

        <!-- ACTIVE CALL OVERLAY MODAL -->
        <div id="phoneCallingView" style="display:none;position:absolute;inset:0;background:#090b10;z-index:100;flex-direction:column;align-items:center;justify-content:space-between;padding:80px 20px 60px">
          <div style="text-align:center">
            <div style="width:80px;height:80px;border-radius:50%;background:#1c1c1e;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:36px;border:2px solid #3a3a3c">👤</div>
            <div style="font-size:26px;font-weight:800;color:#fff" id="callTargetName">John_Legion</div>
            <div style="font-size:14px;color:#30d158;margin-top:6px" id="callStatusTimer">Вызов...</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%">
            <button onclick="endCall()" style="width:72px;height:72px;border-radius:50%;background:#ff3b30;border:none;color:#fff;font-size:28px;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(255,59,48,0.4);transform:rotate(135deg)">📞</button>
            <div style="font-size:13px;color:#ff3b30;font-weight:700">Сброс</div>
          </div>
        </div>

        <div class="tab-bar">
          <div class="tab-item" id="tabRecent" onclick="showPhoneTab('recent')"><span class="tab-icon">${SVG_CLOCK}</span>Недавние</div>
          <div class="tab-item active" id="tabContacts" onclick="showPhoneTab('contacts')"><span class="tab-icon">${SVG_PERSON}</span>Контакты</div>
          <div class="tab-item" id="tabDial" onclick="showPhoneTab('dial')"><span class="tab-icon">${SVG_KEYPAD}</span>Набор</div>
        </div>
      </div>`;

    case 'messages': return `
      <div class="app-container">
        <div id="msgListView">
          <div class="app-header"><span class="app-title">Сообщения</span><span class="app-action" onclick="showComposeMsg()">${SVG_COMPOSE}</span></div>
          <div style="flex:1;display:flex;align-items:center;justify-content:center;min-height:300px">
            <span style="color:#8e8e93;font-size:15px">Список сообщений пуст</span>
          </div>
        </div>
        <div id="msgComposeView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideComposeMsg()">❮ Назад</span><span class="app-title" style="font-size:20px">Новое сообщение</span><span></span></div>
          <input type="text" placeholder="Кому (номер телефона)" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:10px" />
          <textarea placeholder="Текст сообщения..." style="width:100%;height:120px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:14px;font-size:14px;margin-bottom:16px;resize:none;font-family:inherit"></textarea>
          <button onclick="showToast('Сообщение отправлено!');hideComposeMsg()" style="width:100%;height:46px;background:#007aff;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:15px;cursor:pointer">Отправить</button>
        </div>
      </div>`;

    case 'brawl': return `
      <div class="app-container" style="justify-content:flex-start;padding-top:40px;align-items:center;background:#16171b">
        <!-- BRAWL LANDING VIEW (Screenshot 1) -->
        <div id="brawlMain" style="width:100%;display:flex;flex-direction:column;align-items:center">
          <h1 style="font-size:52px;font-weight:900;letter-spacing:-0.5px;color:#fff;margin-bottom:34px;text-align:center">Brawl</h1>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:50px">
            <div style="width:52px;height:52px;border-radius:50%;overflow:hidden;background:#2a2c34;box-shadow:0 4px 12px rgba(0,0,0,0.5)">
              <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" style="width:100%;height:100%;object-fit:cover" />
            </div>
            <div style="text-align:left">
              <div style="font-size:11px;color:#8e8e93;font-weight:500">Добро пожаловать,</div>
              <div style="font-size:16px;font-weight:700;color:#fff">Andrew_Wilderio</div>
            </div>
          </div>
          <div style="width:100%;display:flex;flex-direction:column;gap:10px">
            <input type="text" id="brawlChannelInput" placeholder="Номер канала..." style="width:100%;height:46px;background:#22242c;border:1px solid #2e313d;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;outline:none" />
            <button onclick="joinBrawlChannel()" style="width:100%;height:46px;background:#383b47;border:1px solid #484c5c;border-radius:10px;color:#fff;font-weight:700;font-size:14px;cursor:pointer">Войти</button>
            <button onclick="createBrawlChannel()" style="width:100%;height:46px;background:#4f75ff;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 4px 14px rgba(79, 117, 255, 0.35)">Создать канал</button>
          </div>
        </div>

        <!-- BRAWL ACTIVE VOICE CHANNEL VIEW (Screenshots 2 & 4) -->
        <div id="brawlChat" style="display:none;text-align:left;height:100%;width:100%;flex-direction:column;justify-content:space-between">
          <div style="width:100%">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <span style="color:#007aff;font-size:14px;cursor:pointer;font-weight:500" onclick="leaveBrawlChannel()">❮ Покинуть</span>
              <span style="color:#007aff;font-size:14px;cursor:pointer;font-weight:500" onclick="openBrawlSettings()">Настройки</span>
            </div>

            <div style="font-size:26px;font-weight:900;color:#fff;margin-bottom:14px;display:flex;align-items:center;gap:8px">
              Канал <span id="brawlChName">1337</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007aff" stroke-width="2.5"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line></svg>
            </div>

            <div style="font-size:17px;font-weight:800;color:#fff;margin-bottom:10px">Участников <span id="brawlCount">0</span></div>

            <div style="position:relative;margin-bottom:14px">
              <input type="text" id="brawlSearchInput" placeholder="🔍 Искать..." oninput="filterBrawlParticipants(this.value)" style="width:100%;height:38px;background:#22242c;border:1px solid #2d303b;border-radius:9px;color:#fff;padding:0 12px;font-size:13px;outline:none" />
            </div>

            <div style="display:flex;flex-direction:column;gap:5px;max-height:270px;overflow-y:auto;padding-right:2px" id="brawlParticipantsList"></div>
          </div>

          <!-- Bottom Volume Slider -->
          <div style="width:100%;padding-top:10px">
            <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:8px">Общая громкость:</div>
            <div style="display:flex;align-items:center;gap:12px">
              <input type="range" min="0" max="100" value="24" oninput="document.getElementById('brawlVolVal').textContent=this.value+'%'" style="flex:1;accent-color:#007aff;cursor:pointer;height:4px" />
              <span style="font-size:13px;font-weight:700;color:#fff;width:34px;text-align:right" id="brawlVolVal">24%</span>
            </div>
          </div>
        </div>

        <!-- BRAWL CHANNEL SETTINGS SUB-SCREEN (Screenshot 3) -->
        <div id="brawlSettingsView" style="display:none;text-align:left;height:100%;width:100%;flex-direction:column">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
            <span style="color:#007aff;font-size:14px;cursor:pointer;font-weight:500" onclick="closeBrawlSettings()">❮ Отменить</span>
            <span style="color:#007aff;font-size:14px;cursor:pointer;font-weight:500" onclick="saveBrawlSettings()">Сохранить</span>
          </div>

          <h1 style="font-size:24px;font-weight:900;color:#fff;margin-bottom:16px">Настройки</h1>

          <div style="display:flex;flex-direction:column;gap:8px;overflow-y:auto;flex:1;padding-right:2px">
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;align-items:center;justify-content:space-between">
              <span style="font-size:14px;font-weight:600;color:#fff">Зашифрованный канал</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;align-items:center;justify-content:space-between">
              <span style="font-size:14px;font-weight:600;color:#fff">Отображать на карте</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:14px;font-weight:600;color:#fff">Говорят только владельцы</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:14px;font-weight:600;color:#fff">Запретить новые входы</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <div style="font-size:14px;font-weight:600;color:#fff">Максимум участников</div>
                <div style="font-size:11px;color:#8e8e93">(0 – без ограничений)</div>
              </div>
              <input type="number" value="0" style="width:60px;height:34px;background:#18191f;border:1px solid #2c2f3b;border-radius:6px;color:#fff;text-align:center;font-size:14px;font-weight:700" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:14px;font-weight:600;color:#fff">Отметки могут ставить все</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
            <div style="background:#22242b;border:1px solid #2d303d;padding:14px 16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:13px;font-weight:600;color:#fff">Не заменять старые метки новыми</span>
              <input type="checkbox" style="width:20px;height:20px;accent-color:#007aff;cursor:pointer" />
            </div>
          </div>
        </div>
      </div>`;

    case 'match': return `
      <div class="app-container" style="justify-content:space-between">
        <div id="matchInterestsView">
          <div style="font-size:14px;color:#8e8e93;margin-bottom:8px;cursor:pointer" onclick="closeApp()">❮ Мой профиль</div>
          <h1 style="font-size:26px;font-weight:900;margin-bottom:18px">Ваши интересы</h1>
          <div class="interest-grid">
            ${[
              ['🎨','Искусство'],['📷','Фотография'],['🎵','Музыка'],['🏃','Активный образ жизни'],
              ['⛰️','Природа'],['🧳','Туризм'],['🎰','Казино'],['🎮','Видеоигры'],
              ['👗','Мода'],['🎬','Кино'],['📖','Литература'],['🚗','Автомобили'],
              ['💬','Общение'],['⚛️','Наука'],['💃','Танцы'],['🏍️','Мотоциклы'],
              ['🦌','Охота'],['🎯','Тир']
            ].map(([ic, name]) =>
              `<div class="interest-pill" onclick="this.classList.toggle('selected')"><span class="interest-icon">${ic}</span>${name}</div>`
            ).join('')}
          </div>
          <div style="text-align:center;font-size:12px;color:#8e8e93;margin-top:4px">Пожалуйста, выберите ещё 3 интереса</div>
          <button onclick="startMatchSearch()" style="width:100%;height:48px;background:#007aff;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:15px;cursor:pointer;margin-top:16px">Далее</button>
        </div>
        <div id="matchSwiperView" style="display:none;height:100%;flex-direction:column;justify-content:space-between">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideMatchSwiper()">❮ Настройки</span><span style="font-size:18px;font-weight:800">Match</span><span></span></div>
          <div style="flex:1;background:#1c1c1e;border-radius:16px;overflow:hidden;position:relative;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;margin:10px 0;background-size:cover;background-position:center;background-image:url('https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop')">
            <div style="background:linear-gradient(transparent,rgba(0,0,0,0.9));position:absolute;inset:0"></div>
            <div style="position:relative;z-index:2">
              <div style="font-size:24px;font-weight:900" id="matchNameAge">Ksenia, 22</div>
              <div style="font-size:13px;color:#d1d5db;margin-top:4px">📍 1.2 км от вас</div>
              <div style="font-size:12px;color:#aaa;margin-top:6px">«Люблю гонки на Вайнвуде и вечерний дрифт 🚗💨»</div>
            </div>
          </div>
          <div style="display:flex;justify-content:center;gap:24px;padding-bottom:10px">
            <button onclick="swipeMatch(false)" style="width:60px;height:60px;border-radius:50%;background:#1c1c1e;border:2px solid #ff3b30;color:#ff3b30;font-size:24px;cursor:pointer">❌</button>
            <button onclick="swipeMatch(true)" style="width:60px;height:60px;border-radius:50%;background:#1c1c1e;border:2px solid #30d158;color:#30d158;font-size:24px;cursor:pointer">❤️</button>
          </div>
        </div>
      </div>`;

    case 'news': return `
      <div class="app-container" style="justify-content:space-between">
        <div id="newsListView">
          <div class="app-header"><span class="app-title">Weazel News</span></div>
          <div id="newsCardsMount" style="display:flex;flex-direction:column;gap:8px">
            <div style="color:#8e8e93;text-align:center;padding:20px 0;font-size:13px">Загрузка...</div>
          </div>
        </div>
        <div id="newsFormView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideNewsForm()">❮ Назад</span><span class="app-title" style="font-size:18px">Подать объявление</span><span></span></div>
          <div style="font-size:12px;color:#8e8e93;margin-bottom:6px">Текст объявления</div>
          <textarea id="newsText" placeholder="Введите текст объявления..." oninput="updateNewsAdPrice()" style="width:100%;height:100px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:12px;font-size:14px;margin-bottom:8px;resize:none;font-family:inherit"></textarea>
          <div style="font-size:12px;color:#8e8e93;margin-bottom:12px">Цена: <span id="newsPricePerSymbol">25</span>$ / символ · Итого: <span id="newsTotalPrice">0</span>$</div>
          <button id="newsSendBtn" onclick="submitNewsAd()" style="width:100%;height:46px;background:#ff2d55;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:15px;cursor:pointer">Отправить (0$)</button>
        </div>
        <button id="newsSubmitBtn" onclick="showNewsForm()" style="width:100%;height:48px;background:#ff2d55;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">✏ Подать объявление</button>
      </div>`;

    case 'govnews': return `
      <div class="app-container">
        <div class="app-header">
          <h1 style="font-size:26px;font-weight:900"><span style="color:#ef4444">LOSSANTOS</span><span style="color:#fff">.GOV</span></h1>
        </div>
        <div id="govNewsList"><div style="font-size:13px;color:#8e8e93;padding:20px;text-align:center">Загрузка эфира…</div></div>
      </div>`;

    case 'mysim': return `
      <div class="app-container">
        <div id="simMainView">
          <div class="app-header"><span class="app-title">My SIM</span></div>
          <div class="sim-card">
            <div class="sim-icon">${SVG_SIM}</div>
            <div><div style="font-size:12px;color:#8e8e93">Ваш номер:</div><div style="font-size:18px;font-weight:800" id="simNumberVal">—</div></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:12px">
            <div><div style="font-size:12px;color:#8e8e93">Ваш баланс:</div><div style="font-size:26px;font-weight:900" id="simBalanceVal">0 $</div></div>
            <button onclick="showSimTopUp()" style="padding:10px 18px;background:#30d158;border:none;border-radius:8px;color:#fff;font-weight:800;font-size:13px;cursor:pointer;display:flex;align-items:center;gap:4px">✏ Пополнить</button>
          </div>
          <div style="font-size:11px;color:#8e8e93;line-height:1.5;margin-bottom:18px">С отрицательным балансом Вы не сможете пользоваться звонками, SMS, интернет-банком</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            <div style="background:#1c1c1e;padding:14px 8px;border-radius:10px;text-align:center;border:1px solid #2c2c2e;cursor:pointer" onclick="showToast('Тариф SMS: 5$')"><div style="font-size:16px;font-weight:800">5$</div><div style="font-size:11px;color:#8e8e93;margin-top:2px">SMS</div></div>
            <div style="background:#1c1c1e;padding:14px 8px;border-radius:10px;text-align:center;border:1px solid #2c2c2e;cursor:pointer" onclick="showToast('Тариф Звонки: 10$/мин')"><div style="font-size:16px;font-weight:800">10$/мин</div><div style="font-size:11px;color:#8e8e93;margin-top:2px">звонки</div></div>
            <div style="background:#1c1c1e;padding:14px 8px;border-radius:10px;text-align:center;border:1px solid #2c2c2e;cursor:pointer" onclick="showToast('Тариф Интернет: 5$/час')"><div style="font-size:16px;font-weight:800">5$/час</div><div style="font-size:11px;color:#8e8e93;margin-top:2px">интернет</div></div>
          </div>
        </div>
        <div id="simTopUpView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideSimTopUp()">❮ Назад</span><span class="app-title" style="font-size:20px">Пополнение SIM</span><span></span></div>
          <div style="font-size:12px;color:#8e8e93;margin-bottom:6px">Сумма пополнения ($)</div>
          <input type="number" id="simTopUpInput" placeholder="500 $" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:16px" />
          <button onclick="executeSimTopUp()" style="width:100%;height:46px;background:#30d158;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:15px;cursor:pointer">Пополнить баланс</button>
        </div>
      </div>`;

    case 'bank': return `
      <div class="app-container">
        <div id="bankMainView">
          <div class="app-header"><span class="app-title">Fleeca bank</span></div>
          <div class="bank-balance-box"><div class="bank-balance-label">Ваш баланс:</div><div class="bank-balance-val" id="bankBalanceText">0 $</div></div>
          <button onclick="showBankTransfer()" style="width:100%;height:48px;background:#30d158;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:16px;cursor:pointer;margin-bottom:30px">Перевод</button>
          <div style="font-size:14px;font-weight:800;margin-bottom:12px">Оплатить:</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
            <div style="background:#1c1c1e;padding:16px 8px;border-radius:10px;text-align:center;cursor:pointer" onclick="showBankPay('Дом', 500)">${SVG_HOUSE}<div style="font-size:12px;font-weight:600;margin-top:8px">Дом</div></div>
            <div style="background:#1c1c1e;padding:16px 8px;border-radius:10px;text-align:center;cursor:pointer" onclick="showBankPay('Квартира', 350)">${SVG_BUILDING}<div style="font-size:12px;font-weight:600;margin-top:8px">Квартира</div></div>
            <div style="background:#1c1c1e;padding:16px 8px;border-radius:10px;text-align:center;cursor:pointer" onclick="showBankPay('Телефон', 50)">${SVG_PHONE_IC}<div style="font-size:12px;font-weight:600;margin-top:8px">Телефон</div></div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px">
            <div style="background:#1c1c1e;padding:16px 8px;border-radius:10px;text-align:center;cursor:pointer" onclick="showBankPay('Бизнес', 1200)">${SVG_BUSINESS}<div style="font-size:12px;font-weight:600;margin-top:8px">Бизнес</div></div>
          </div>
        </div>
        <div id="bankTransferView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideBankSubView()">❮ Назад</span><span class="app-title" style="font-size:20px">Перевод средств</span><span></span></div>
          <div style="font-size:12px;color:#8e8e93;margin-bottom:6px">UUID или Имя_Фамилия получателя</div>
          <input type="text" id="transferTarget" placeholder="Напр: 12345 или Ivan_Ivanov..." style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:12px" />
          <div style="font-size:12px;color:#8e8e93;margin-bottom:6px">Сумма перевода ($)</div>
          <input type="number" id="transferAmount" placeholder="0 $" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:18px" />
          <button onclick="executeBankTransfer()" style="width:100%;height:46px;background:#30d158;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:15px;cursor:pointer">Перевести</button>
        </div>
        <div id="bankPayView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideBankSubView()">❮ Назад</span><span class="app-title" style="font-size:20px">Оплата: <span id="payTargetTitle"></span></span><span></span></div>
          <div style="font-size:12px;color:#8e8e93;margin-bottom:6px">Сумма ($)</div>
          <input type="number" id="payDaysInput" value="1" style="width:100%;height:44px;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:10px;color:#fff;padding:0 14px;font-size:14px;margin-bottom:12px" />
          <div style="font-size:14px;font-weight:700;margin-bottom:16px">Итого (с комиссией 10%): <span id="payTotalCalc" style="color:#30d158"></span></div>
          <button onclick="executeBankPay()" style="width:100%;height:46px;background:#30d158;border:none;border-radius:10px;color:#fff;font-weight:800;font-size:15px;cursor:pointer">Оплатить</button>
        </div>
      </div>`;

    case 'gps': return `
      <div class="app-container">
        <div id="gpsMainView">
          <div class="app-header"><span class="app-title">GPS</span></div>
          <div class="search-bar"><span style="color:#8e8e93">🔍</span> Поиск...</div>
          <button onclick="openGpsCategory('Сохраненные локации', ['Моя квартира #124', 'Офис Семьи', 'Тир №1', 'Гараж №3'])" style="width:100%;padding:12px;background:#0a84ff;border:none;border-radius:10px;color:#fff;font-weight:700;font-size:13px;margin-bottom:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">🔍 Сохраненные локации</button>
          ${[
            ['Моя квартира', ['Квартира #124']],
            ['Найти банкомат', ['Банкомат #1 (Мэрия)', 'Банкомат #2 (Больница)', 'Банкомат #3 (Автосалон)']],
            ['Гос. учреждения', ['Мэрия ЛС', 'Полиция LSPD', 'Офис FIB', 'Больница EMS', 'Военная база']],
            ['Банки', ['Fleeca Bank №1', 'Central Bank LS', 'Maze Bank']],
            ['Досуг', ['Колесо удачи', 'Кинотеатр', 'Пляж Дель-Перро']],
            ['Клубы', ['Bahama Mamas', 'Tequila-la-la', 'Vanilla Unicorn']],
            ['Разное', ['Почта PostOP', 'Арена', 'Автошкола']],
            ['Магазины 24/7', ['24/7 #1 (Центр)', '24/7 #2 (Вайнвуд)', '24/7 #3 (Пляж)']],
            ['Магазины одежды', ['Suburban', 'Binco', 'Ponsonbys']]
          ].map(([cat, items]) =>
            `<div class="gps-btn" onclick='openGpsCategory(${JSON.stringify(cat)}, ${JSON.stringify(items)})'>${cat}</div>`
          ).join('')}
        </div>
        <div id="gpsSubView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideGpsSubView()">❮ Назад</span><span class="app-title" style="font-size:18px" id="gpsSubTitle"></span><span></span></div>
          <div id="gpsSubList" style="display:flex;flex-direction:column;gap:8px"></div>
        </div>
      </div>`;

    case 'auto': return `
      <div class="app-container" style="background:#000;padding-top:54px">
        <div id="autoListView" style="width:100%">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;position:relative">
            <div style="width:70px"></div>
            <h1 style="font-size:20px;font-weight:800;color:#fff;text-align:center">Транспорт</h1>
            <span style="color:#007aff;font-size:15px;font-weight:500;cursor:pointer;width:70px;text-align:right" onclick="loadAutoCars()">↻</span>
          </div>
          <div id="autoCarsMount" style="display:flex;flex-direction:column;gap:10px">
            <div style="color:#8e8e93;text-align:center;padding:24px 0;font-size:13px">Загрузка...</div>
          </div>
        </div>
      </div>`;

    case 'radio': return `
      <div class="app-container" style="text-align:center;align-items:center">
        <div style="width:100%"></div>
        <img class="radio-cover" src="https://i.imgur.com/8KsZx2Q.jpg" onerror="this.style.background='#1c1c1e';this.style.height='240px'" alt="cover" />
        <div class="radio-title">JONY - МАДАМ</div>
        <div class="radio-subtitle">JONY - МАДАМ</div>
        <div class="radio-live">ПРЯМОЙ ЭФИР</div>
        <button class="radio-play" onclick="showToast('▶')">▶</button>
        <div class="radio-volume">
          ${SVG_VOLUME_LOW}
          <div class="volume-track"><div class="volume-fill" style="width:65%"></div><div class="volume-thumb" style="left:calc(65% - 7px)"></div></div>
          ${SVG_VOLUME_HIGH}
        </div>
      </div>`;

    case 'lottery': return `
      <div class="app-container" style="text-align:center;justify-content:space-between">
        <div>
          <div class="lottery-title" style="margin-top:10px"><span class="lot">LOTTERY </span><span class="tick">TICKET</span></div>
          <div class="lottery-jackpot-label">Текущий джекпот:</div>
          <div class="lottery-jackpot">385 500$</div>
          <div class="lottery-icon">${SVG_TICKET}</div>
          <div class="lottery-timer-label">До розыгрыша осталось</div>
          <div class="lottery-timer" id="lotteryTimerText">50:59</div>
          <div class="lottery-price" style="margin-top:20px">🎫 1 500$</div>
          <div style="font-size:12px;color:#30d158;margin-top:4px" id="lotteryTicketsCount">Куплено билетов: 0</div>
        </div>
        <button class="lottery-buy" onclick="buyLotteryTicket()">Купить билет</button>
      </div>`;

    case 'race': return `
      <div class="app-container">
        <div style="text-align:right;font-size:12px;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span style="width:20px;height:20px;background:#333;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:10px">🖱</span> Создать точку</div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><span style="width:20px;height:20px;background:#333;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:10px">🖱</span> Удерживать для перемещения точки</div>
          <div style="display:flex;align-items:center;gap:6px"><span style="width:20px;height:20px;background:#333;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:10px">🖱</span> Удалить точку</div>
        </div>
        <div style="flex:1"></div>
        <div style="font-size:12px;text-align:right;margin-bottom:4px;color:#8e8e93">⛳ гонок</div>
        <div style="margin-bottom:8px"><div style="font-size:12px;margin-bottom:2px">Кол-во участников:</div><div style="background:#1c1c1e;padding:8px 12px;border-radius:6px;text-align:center;font-size:14px;font-weight:700">2</div></div>
        <div style="margin-bottom:8px"><div style="font-size:12px;margin-bottom:2px">Ставка:</div><div style="background:#1c1c1e;padding:8px 12px;border-radius:6px;text-align:center;font-size:14px;font-weight:700">0</div></div>
        <div style="font-size:12px;margin-bottom:12px">Расстояние: 0.00 км.</div>
        <button onclick="showToast('Подтверждено')" style="width:100%;height:40px;background:linear-gradient(90deg,#84cc16,#22c55e);border:none;border-radius:6px;color:#fff;font-weight:800;font-size:13px;cursor:pointer;margin-bottom:6px">Подтвердить</button>
        <button onclick="closeApp()" style="width:100%;height:40px;background:#7c3aed;border:none;border-radius:6px;color:#fff;font-weight:800;font-size:13px;cursor:pointer">Отмена</button>
      </div>`;

    case 'snake': return `
      <div class="app-container" style="text-align:center">
        <div style="font-size:14px;font-weight:700;margin-bottom:4px">Счёт: <span id="snakeScore">0</span></div>
        <div style="font-size:12px;color:#8e8e93;margin-bottom:8px">Игра окончена! Счёт: 0.<br>Нажмите R чтобы начать</div>
        <canvas id="snakeCanvas" width="320" height="400" class="snake-canvas"></canvas>
      </div>`;

    case 'cyber': return `
      <div class="app-container" style="align-items:center;justify-content:space-between;background:#050508;padding:50px 20px 30px">
        <div style="width:100%;text-align:center">
          <div style="font-size:28px;font-weight:900;color:#ef4444;letter-spacing:-0.5px;text-shadow:0 0 12px rgba(239,68,68,0.4)">CyberLizard</div>
          <div style="font-size:12px;color:#6b7280;margin-top:2px">Защищенное VPN соединение</div>
        </div>
        
        <div style="display:flex;flex-direction:column;align-items:center;gap:24px">
          <div style="filter:drop-shadow(0 0 20px rgba(239,68,68,0.35))">${SVG_LIZARD}</div>
          
          <div id="cyberToggleBtn" onclick="toggleCyberVPN()" style="width:80px;height:44px;background:${isCyberVPNActive?'#ef4444':'#374151'};border-radius:22px;position:relative;cursor:pointer;padding:4px;transition:background 0.3s ease">
            <div id="cyberToggleKnob" style="width:36px;height:36px;background:#fff;border-radius:50%;position:absolute;${isCyberVPNActive?'right:4px':'left:4px'};transition:all 0.3s ease;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>
          </div>

          <div id="cyberStatusText" style="font-size:14px;font-weight:800;color:${isCyberVPNActive?'#22c55e':'#ef4444'};letter-spacing:1px;background:${isCyberVPNActive?'rgba(34,197,94,0.1)':'rgba(239,68,68,0.1)'};padding:6px 16px;border-radius:20px;border:1px solid ${isCyberVPNActive?'rgba(34,197,94,0.2)':'rgba(239,68,68,0.2)'}">
            ${isCyberVPNActive?'● ПОДКЛЮЧЕНО':'○ ОТКЛЮЧЕНО'}
          </div>
        </div>

        <div style="font-size:11px;color:#4b5563;text-align:center;line-height:1.4">
          Сервер: USA (Los Santos #1)<br>
          IP: 185.220.101.5
        </div>
      </div>`;

    case 'neon': return `
      <div class="app-container" style="align-items:center">
        <div class="neon-logo">neon</div>
        <div class="neon-desc">Рядом с Вами нет принадлежащих Вам заведенных машин, у которых установлено управление светом</div>
      </div>`;

    case 'calc': return `
      <div class="app-container" style="justify-content:flex-end">
        <div class="calc-display" id="calcDisplay">0</div>
        <div class="calc-grid">
          <button class="calc-btn func" onclick="calcPress('AC')">AC</button>
          <button class="calc-btn func" onclick="calcPress('+/-')">+/-</button>
          <button class="calc-btn func" onclick="calcPress('%')">%</button>
          <button class="calc-btn op" onclick="calcPress('/')">÷</button>
          <button class="calc-btn num" onclick="calcPress('7')">7</button>
          <button class="calc-btn num" onclick="calcPress('8')">8</button>
          <button class="calc-btn num" onclick="calcPress('9')">9</button>
          <button class="calc-btn op" onclick="calcPress('*')">×</button>
          <button class="calc-btn num" onclick="calcPress('4')">4</button>
          <button class="calc-btn num" onclick="calcPress('5')">5</button>
          <button class="calc-btn num" onclick="calcPress('6')">6</button>
          <button class="calc-btn op" onclick="calcPress('-')">−</button>
          <button class="calc-btn num" onclick="calcPress('1')">1</button>
          <button class="calc-btn num" onclick="calcPress('2')">2</button>
          <button class="calc-btn num" onclick="calcPress('3')">3</button>
          <button class="calc-btn op" onclick="calcPress('+')">+</button>
          <button class="calc-btn num zero" onclick="calcPress('0')">0</button>
          <button class="calc-btn num" onclick="calcPress(',')">,</button>
          <button class="calc-btn op" onclick="calcPress('=')">=</button>
        </div>
      </div>`;

    case 'settings': return `
      <div class="app-container">
        <div id="settingsMainView">
          <div class="app-header"><span class="app-title">Настройки</span></div>
          <div class="settings-profile">
            <div class="settings-avatar">${SVG_PERSON_SETTINGS}</div>
            <div><div class="settings-name">John Legion</div><div class="settings-number">1970850</div></div>
          </div>
          <div class="settings-list">
            <div class="settings-row" onclick="showToast('Громкость вызова: 80%')">
              <div class="settings-row-left"><div class="settings-icon" style="background:#ff3b30"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07" fill="none" stroke="#fff" stroke-width="2"/></svg></div><span class="settings-label">Звуки</span></div>
              <span class="settings-chevron">❯</span>
            </div>
            <div class="settings-row" onclick="showToast('Яркость: 100%')">
              <div class="settings-row-left"><div class="settings-icon" style="background:#007aff"><span style="font-size:13px;font-weight:900;color:#fff">AA</span></div><span class="settings-label">Дисплей</span></div>
              <span class="settings-chevron">❯</span>
            </div>
            <div class="settings-row" onclick="showToast('Экран: Тёмная тема')">
              <div class="settings-row-left"><div class="settings-icon" style="background:#5856d6"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="18" r="1.5"/></svg></div><span class="settings-label">Экран «Домой»</span></div>
              <span class="settings-chevron">❯</span>
            </div>
            <div class="settings-row" onclick="openWallpaperPicker()">
              <div class="settings-row-left"><div class="settings-icon" style="background:#30d158"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4" fill="none" stroke="#30d158" stroke-width="2"/></svg></div><span class="settings-label">Обои</span></div>
              <span class="settings-chevron">❯</span>
            </div>
          </div>
        </div>
        <div id="settingsWallpaperView" style="display:none">
          <div class="app-header"><span style="color:#007aff;font-size:14px;cursor:pointer" onclick="hideWallpaperPicker()">❮ Назад</span><span class="app-title" style="font-size:18px">Выбор обоев</span><span></span></div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:10px">
            <div onclick="setWallpaper('redwood')" style="height:120px;border-radius:12px;background:conic-gradient(from 200deg,#c026d3,#db2777,#f59e0b,#84cc16,#22d3ee,#8b5cf6,#c026d3);cursor:pointer;display:flex;align-items:flex-end;padding:8px;font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 2px #000">Redwood (Default)</div>
            <div onclick="setWallpaper('dark')" style="height:120px;border-radius:12px;background:#0f172a;border:1px solid #334155;cursor:pointer;display:flex;align-items:flex-end;padding:8px;font-size:12px;font-weight:700;color:#fff">Dark OLED</div>
            <div onclick="setWallpaper('cyber')" style="height:120px;border-radius:12px;background:linear-gradient(135deg,#050515,#2a0845,#64147d);cursor:pointer;display:flex;align-items:flex-end;padding:8px;font-size:12px;font-weight:700;color:#fff">Neon Violet</div>
            <div onclick="setWallpaper('sunset')" style="height:120px;border-radius:12px;background:linear-gradient(135deg,#ff5e62,#ff9966);cursor:pointer;display:flex;align-items:flex-end;padding:8px;font-size:12px;font-weight:700;color:#fff">LS Sunset</div>
          </div>
        </div>
      </div>`;

    case 'stats': return `
      <div class="app-container">
        <div class="app-header"><span class="app-title">Medical Service</span></div>
        <div class="medical-empty">Список вызовов пуст</div>
      </div>`;

    default: return `
      <div class="app-container" style="align-items:center;justify-content:center">
        <div style="text-align:center">
          <div style="font-size:48px;margin-bottom:12px">📱</div>
          <div style="font-size:18px;font-weight:800">${app.name}</div>
          <div style="font-size:12px;color:#8e8e93;margin-top:6px">Приложение синхронизировано с GTA5RP</div>
        </div>
      </div>`;
  }
}

/* ---- Calculator ---- */
let calcVal = '0';
window.calcPress = function(v) {
  const d = document.getElementById('calcDisplay');
  if (!d) return;
  if (v === 'AC') { calcVal = '0'; }
  else if (v === '+/-') { calcVal = String(-parseFloat(calcVal || '0')); }
  else if (v === '%') { calcVal = String(parseFloat(calcVal || '0') / 100); }
  else if (v === '=') {
    try { calcVal = String(eval(calcVal.replace(',', '.'))); } catch(e) { calcVal = 'Ошибка'; }
  } else if (v === ',') {
    if (!calcVal.includes('.') && !calcVal.includes(',')) calcVal += '.';
  } else if (['+','-','*','/'].includes(v)) {
    calcVal += v;
  } else {
    if (calcVal === '0') calcVal = v; else calcVal += v;
  }
  d.textContent = calcVal;
};

/* ---- Toast → in-game notify only (no left phone toast) ----
   notify types: 0/3=info, 1=error(red), 2=success(green), 4=warning(yellow) */
window.showToast = function(msg, type) {
  var t = type;
  if (t !== 0 && t !== 1 && t !== 2 && t !== 3 && t !== 4) {
    var m = String(msg || '');
    if (/успеш|пополнен|сохран|отправлен|куплен|подтвержд|установлен|построен|завершен|создан|подключен|симпатия/i.test(m)) t = 2;
    else if (/недостаточно|введите|заполните|ошиб|неудач|минимальн|недоступ/i.test(m)) t = 1;
    else t = 4;
  }
  try {
    if (typeof window.mpTrigger === 'function') window.mpTrigger('notify', t, 9, String(msg || ''), 3000);
    else if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') mp.trigger('notify', t, 9, String(msg || ''), 3000);
  } catch (e) {}
};

/* ---- Snake ---- */
let snakeInterval = null;
function initSnake() {
  const c = document.getElementById('snakeCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height, S = 16;
  let snake = [{x:5,y:12}], food = newFood(), dir = {x:0,y:-1}, score = 0, alive = true;

  function newFood() {
    return {x: Math.floor(Math.random()*(W/S)), y: Math.floor(Math.random()*(H/S))};
  }

  document.onkeydown = function(e) {
    if (e.key === 'ArrowUp' && dir.y !== 1) dir = {x:0,y:-1};
    if (e.key === 'ArrowDown' && dir.y !== -1) dir = {x:0,y:1};
    if (e.key === 'ArrowLeft' && dir.x !== 1) dir = {x:-1,y:0};
    if (e.key === 'ArrowRight' && dir.x !== -1) dir = {x:1,y:0};
    if (e.key === 'r' || e.key === 'R') { snake = [{x:5,y:12}]; food = newFood(); dir = {x:0,y:-1}; score = 0; alive = true; }
  };

  if (snakeInterval) clearInterval(snakeInterval);
  snakeInterval = setInterval(() => {
    if (!alive) return;
    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
    if (head.x < 0 || head.x >= W/S || head.y < 0 || head.y >= H/S || snake.some(s => s.x === head.x && s.y === head.y)) {
      alive = false; return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) { score++; food = newFood(); const sc = document.getElementById('snakeScore'); if(sc) sc.textContent = score; }
    else snake.pop();

    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
    // Grid lines
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = .5;
    for (let i = 0; i < W; i += S) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke(); }
    for (let i = 0; i < H; i += S) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke(); }
    // Food
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(food.x*S+S/2, food.y*S+S/2, S/2-1, 0, Math.PI*2); ctx.fill();
    // Snake
    snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? '#4ade80' : '#22c55e';
      ctx.fillRect(p.x*S+1, p.y*S+1, S-2, S-2);
    });
  }, 180);
}

/* ---- Clock ---- */
function tick() {
  const d = new Date();
  const el = document.getElementById('clock');
  if (el) el.textContent = String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
}

/* ---- Phone Recent Calls Log ---- */
let recentCallsHistory = [
  { name: 'John_Legion', type: 'outgoing', text: 'Исходящий', time: '14:20', duration: '01:45' },
  { name: 'Alex_Rider', type: 'incoming', text: 'Входящий', time: '12:45', duration: '00:32' },
  { name: 'Полиция (911)', type: 'missed', text: 'Пропущенный', time: '10:15', duration: '—' },
  { name: 'Bandidos HQ', type: 'outgoing', text: 'Исходящий', time: 'Вчера', duration: '03:10' }
];

window.renderRecentCalls = function() {
  const list = document.getElementById('recentCallsList');
  if (!list) return;
  list.innerHTML = recentCallsHistory.map(item => `
    <div style="padding:12px 14px;background:#1c1c1e;border-radius:10px;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;border:1px solid #2c2c2e" onclick="callContact('${item.name}')">
      <div style="display:flex;align-items:center;gap:12px">
        <span style="font-size:18px">${item.type === 'missed' ? '🔴' : item.type === 'outgoing' ? '↗️' : '↙️'}</span>
        <div>
          <div style="font-size:15px;font-weight:700;color:${item.type === 'missed' ? '#ff3b30' : '#fff'}">${item.name}</div>
          <div style="font-size:12px;color:#8e8e93;margin-top:2px">${item.text} • ${item.duration}</div>
        </div>
      </div>
      <div style="font-size:12px;color:#8e8e93">${item.time}</div>
    </div>
  `).join('');
};

/* ---- Phone Tabs ---- */
window.showPhoneTab = function(tab) {
  const main = document.getElementById('phoneMainView');
  const add = document.getElementById('phoneAddView');
  const dial = document.getElementById('phoneDialView');
  const rec = document.getElementById('phoneRecentView');
  if (!main) return;

  main.style.display = tab === 'contacts' ? 'block' : 'none';
  add.style.display = 'none';
  dial.style.display = tab === 'dial' ? 'block' : 'none';
  if (rec) rec.style.display = tab === 'recent' ? 'block' : 'none';

  if (tab === 'recent') renderRecentCalls();

  // Update active tab styling
  document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
  if (tab === 'contacts') document.getElementById('tabContacts')?.classList.add('active');
  if (tab === 'dial') document.getElementById('tabDial')?.classList.add('active');
  if (tab === 'recent') document.getElementById('tabRecent')?.classList.add('active');
};

window.showAddContact = function() {
  const m = document.getElementById('phoneMainView');
  const a = document.getElementById('phoneAddView');
  if (m) m.style.display = 'none';
  if (a) a.style.display = 'block';
};

window.hideAddContact = function() {
  const m = document.getElementById('phoneMainView');
  const a = document.getElementById('phoneAddView');
  if (m) m.style.display = 'block';
  if (a) a.style.display = 'none';
};

let dialNumber = '';
window.dialPress = function(n) {
  dialNumber += String(n);
  const d = document.getElementById('dialDisplay');
  if (d) d.textContent = dialNumber;
};

window.makeCall = function() {
  if (!dialNumber) { showToast('Введите номер'); return; }
  showToast('Звонок на ' + dialNumber + '...');
  dialNumber = '';
  const d = document.getElementById('dialDisplay');
  if (d) d.textContent = '';
};

window.callContact = function(name) {
  showToast('📞 Вызов: ' + name + '...');
};

/* ---- Messages ---- */
window.showComposeMsg = function() {
  const l = document.getElementById('msgListView');
  const c = document.getElementById('msgComposeView');
  if (l) l.style.display = 'none';
  if (c) c.style.display = 'block';
};

window.hideComposeMsg = function() {
  const l = document.getElementById('msgListView');
  const c = document.getElementById('msgComposeView');
  if (l) l.style.display = 'block';
  if (c) c.style.display = 'none';
};

/* ---- Brawl (server channels + walkie frequency) ---- */
window.joinBrawlChannel = function() {
  const inp = document.getElementById('brawlChannelInput');
  const ch = inp && inp.value ? inp.value.trim() : '';
  if (!ch) { showToast('Введите номер канала'); return; }
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'brawlJoin', ch);
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'brawlJoin', ch);
};

window.createBrawlChannel = function() {
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'brawlCreate');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'brawlCreate');
};

window.leaveBrawlChannel = function() {
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'brawlLeave');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'brawlLeave');
};

window.phoneApplyBrawl = function(data) {
  if (!data) return;
  const ch = data.channel;
  const list = Array.isArray(data.participants) ? data.participants : [];
  const main = document.getElementById('brawlMain');
  const chat = document.getElementById('brawlChat');
  const settings = document.getElementById('brawlSettingsView');
  const name = document.getElementById('brawlChName');
  const count = document.getElementById('brawlCount');
  const mount = document.getElementById('brawlParticipantsList');
  if (main) main.style.display = 'none';
  if (settings) settings.style.display = 'none';
  if (chat) chat.style.display = 'flex';
  if (name) name.textContent = String(ch);
  if (count) count.textContent = String(list.length);
  if (mount) {
    mount.innerHTML = list.map(function (p) {
      const n = String((p && (p.name || p.Name)) || ('#' + (p && p.id)));
      return '<div style="background:#191b22;border:1px solid #252732;padding:10px 14px;border-radius:9px;display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;border-radius:50%;background:#3a3a3c;display:flex;align-items:center;justify-content:center;font-size:14px">👤</div><span style="font-size:14px;font-weight:600;color:#fff">' + n.replace(/</g, '&lt;') + '</span></div>';
    }).join('') || '<div style="color:#8e8e93;font-size:13px;padding:12px 0;text-align:center">Нет участников</div>';
  }
};

window.phoneBrawlError = function(text) {
  showToast(String(text || 'Ошибка канала'));
};

window.phoneBrawlLeft = function() {
  const main = document.getElementById('brawlMain');
  const chat = document.getElementById('brawlChat');
  const settings = document.getElementById('brawlSettingsView');
  if (main) main.style.display = 'flex';
  if (chat) chat.style.display = 'none';
  if (settings) settings.style.display = 'none';
};

window.openBrawlSettings = function() {
  const chatView = document.getElementById('brawlChat');
  const settingsView = document.getElementById('brawlSettingsView');
  if (chatView) chatView.style.display = 'none';
  if (settingsView) settingsView.style.display = 'flex';
};

window.closeBrawlSettings = function() {
  const chatView = document.getElementById('brawlChat');
  const settingsView = document.getElementById('brawlSettingsView');
  if (settingsView) settingsView.style.display = 'none';
  if (chatView) chatView.style.display = 'flex';
};

window.saveBrawlSettings = function() {
  closeBrawlSettings();
  showToast('Настройки сохранены');
};

window.filterBrawlParticipants = function(query) {
  const list = document.getElementById('brawlParticipantsList');
  if (!list) return;
  const items = list.children;
  const q = String(query || '').toLowerCase().trim();
  let count = 0;
  for (let i = 0; i < items.length; i++) {
    const text = items[i].textContent.toLowerCase();
    const show = !q || text.indexOf(q) >= 0;
    items[i].style.display = show ? 'flex' : 'none';
    if (show) count++;
  }
  const countEl = document.getElementById('brawlCount');
  if (countEl) countEl.textContent = count;
};

let isBrawlMicMuted = false;
window.toggleBrawlMic = function() {
  isBrawlMicMuted = !isBrawlMicMuted;
  const btn = document.getElementById('brawlMicBtn');
  const roomBtn = document.getElementById('brawlMicRoomBtn');
  if (btn) {
    btn.textContent = isBrawlMicMuted ? '🔇 Заглушен' : '🎙️ Микрофон';
    btn.style.background = isBrawlMicMuted ? '#ff3b30' : '#30d158';
  }
  if (roomBtn) {
    roomBtn.textContent = isBrawlMicMuted ? '🔇 Выкл' : '🎙️ Микрофон';
    roomBtn.style.background = isBrawlMicMuted ? '#ff3b30' : '#30d158';
  }
  showToast(isBrawlMicMuted ? 'Микрофон выключен' : 'Микрофон включен');
};

/* ---- AUTO (real cars from server) ---- */
var __phoneCars = [];
window.loadAutoCars = function() {
  const mount = document.getElementById('autoCarsMount');
  if (mount) mount.innerHTML = '<div style="color:#8e8e93;text-align:center;padding:24px 0;font-size:13px">Загрузка...</div>';
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'carsLoad');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'carsLoad');
};

window.phoneApplyCarList = function(raw) {
  var list = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch (e) { list = []; }
  }
  __phoneCars = Array.isArray(list) ? list : [];
  const mount = document.getElementById('autoCarsMount');
  if (!mount) return;
  if (!__phoneCars.length) {
    mount.innerHTML = '<div style="color:#8e8e93;text-align:center;padding:24px 0;font-size:13px">У вас нет транспорта</div>';
    return;
  }
  mount.innerHTML = __phoneCars.map(function (car, idx) {
    const name = String(car.name || car.modelName || car.model || car.number || 'Авто');
    const num = String(car.number || car.id || '');
    return '<div style="background:#13192e;border:1px solid #1f2b48;border-radius:12px;overflow:hidden">' +
      '<div style="padding:14px 18px;display:flex;align-items:center;justify-content:space-between;cursor:pointer" onclick="togglePhoneCar(' + idx + ')">' +
      '<div><div style="font-size:15px;font-weight:800;color:#fff">' + name.replace(/</g,'&lt;') + '</div>' +
      '<div style="font-size:11px;color:#8e8e93;margin-top:2px">' + num.replace(/</g,'&lt;') + '</div></div>' +
      '<span style="color:#5a6b8c;font-size:14px;font-weight:700" id="carArrow' + idx + '">∨</span></div>' +
      '<div id="carControls' + idx + '" style="display:none;flex-direction:column;gap:8px;padding:0 12px 12px">' +
      '<button onclick="markPhoneCar(' + idx + ')" style="width:100%;height:42px;background:#0f1528;border:1px solid #1f2b48;border-radius:10px;color:#fff;font-weight:700;font-size:13px;cursor:pointer">📍 Отметить на карте</button>' +
      '<button onclick="callPhoneCar(' + idx + ')" style="width:100%;height:42px;background:#0f1528;border:1px solid #1f2b48;border-radius:10px;color:#fff;font-weight:700;font-size:13px;cursor:pointer">🚨 Эвакуировать</button>' +
      '</div></div>';
  }).join('');
};

window.togglePhoneCar = function(idx) {
  const el = document.getElementById('carControls' + idx);
  const ar = document.getElementById('carArrow' + idx);
  if (!el) return;
  const open = el.style.display === 'flex';
  el.style.display = open ? 'none' : 'flex';
  if (ar) ar.textContent = open ? '∨' : '∧';
};

window.markPhoneCar = function(idx) {
  const car = __phoneCars[idx];
  if (!car) return;
  const pos = car.position || {};
  if (!pos.x && !pos.y) { showToast('Машина не в мире'); return; }
  if (typeof window.mpTrigger === 'function') window.mpTrigger('createWaypoint', pos.x, pos.y);
  showToast('Метка установлена на GPS');
};

window.callPhoneCar = function(idx) {
  const car = __phoneCars[idx];
  if (!car) return;
  const num = car.number || car.id;
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'carMark', num);
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'carMark', num);
};

/* ---- Weazel News ---- */
var __newsAdPrice = 25;
window.loadNewsData = function() {
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'newsLoad');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'newsLoad');
};

window.loadBankData = function() {
  try {
    if (typeof window.bankBalance === 'number') {
      var el = document.getElementById('bankBalanceText');
      if (el) el.textContent = Number(window.bankBalance || 0).toLocaleString('ru-RU') + ' $';
    }
  } catch (e) {}
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'bankLoad');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'bankLoad');
};

window.loadMySimData = function() {
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'simLoad');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'simLoad');
};

window.loadGovNewsData = function() {
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'govNewsLoad');
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'govNewsLoad');
};

window.phoneApplySim = function (raw) {
  try {
    var data = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
    var num = data.phone != null ? String(data.phone) : (data.number != null ? String(data.number) : '—');
    var bal = Number(data.balance);
    if (!Number.isFinite(bal)) bal = 0;
    var nEl = document.getElementById('simNumberVal');
    if (nEl) nEl.textContent = num && num !== '-1' ? num : '—';
    var bEl = document.getElementById('simBalanceVal');
    if (bEl) bEl.textContent = bal.toLocaleString('ru-RU') + ' $';
  } catch (e) {}
};

window.phoneApplyGovNews = function (list) {
  try {
    var root = document.getElementById('govNewsList');
    if (!root) return;
    if (!Array.isArray(list) || !list.length) {
      root.innerHTML = '<div style="font-size:13px;color:#8e8e93;padding:20px;text-align:center">Эфир пуст — объявления Weazel News появятся здесь после публикации</div>';
      return;
    }
    root.innerHTML = list.map(function (row) {
      var text = typeof row === 'string' ? row : String((row && (row.text || row.body)) || '');
      text = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<div class="gov-item"><div class="body">' + text + '</div></div>';
    }).join('');
  } catch (e) {}
};

window.lifeHudPhoneSetNewsPrice = function(price) {
  __newsAdPrice = Math.max(25, Number(price) || 25);
  updateNewsAdPrice();
};

window.phoneApplyNewsData = function(data) {
  if (!data) return;
  if (data.price != null) __newsAdPrice = Math.max(25, Number(data.price) || 25);
  const mount = document.getElementById('newsCardsMount');
  const list = Array.isArray(data.list) ? data.list : [];
  if (mount) {
    if (!list.length) {
      mount.innerHTML = '<div style="color:#8e8e93;text-align:center;padding:20px 0;font-size:13px">Нет объявлений</div>';
    } else {
      mount.innerHTML = list.map(function (n) {
        const author = String(n.author || '');
        const text = String(n.text || '');
        return '<div class="news-card">' +
          (author ? '<div class="sender">' + author.replace(/</g,'&lt;') + '</div>' : '') +
          '<div class="body">' + text.replace(/</g,'&lt;') + '</div></div>';
      }).join('');
    }
  }
  updateNewsAdPrice();
};

window.showNewsForm = function() {
  const l = document.getElementById('newsListView');
  const f = document.getElementById('newsFormView');
  const b = document.getElementById('newsSubmitBtn');
  if (l) l.style.display = 'none';
  if (f) f.style.display = 'block';
  if (b) b.style.display = 'none';
  updateNewsAdPrice();
};

window.hideNewsForm = function() {
  const l = document.getElementById('newsListView');
  const f = document.getElementById('newsFormView');
  const b = document.getElementById('newsSubmitBtn');
  if (l) l.style.display = 'block';
  if (f) f.style.display = 'none';
  if (b) b.style.display = 'flex';
};

window.updateNewsAdPrice = function() {
  const text = (document.getElementById('newsText') && document.getElementById('newsText').value) || '';
  const total = text.length * __newsAdPrice;
  const per = document.getElementById('newsPricePerSymbol');
  const tot = document.getElementById('newsTotalPrice');
  const btn = document.getElementById('newsSendBtn');
  if (per) per.textContent = String(__newsAdPrice);
  if (tot) tot.textContent = String(total);
  if (btn) btn.textContent = 'Отправить (' + total + '$)';
};

window.submitNewsAd = function() {
  const text = document.getElementById('newsText') && document.getElementById('newsText').value
    ? document.getElementById('newsText').value.trim() : '';
  if (!text) { showToast('Введите текст объявления'); return; }
  if (typeof window.triggerClient === 'function') window.triggerClient('client.lifehud.phone.cef', 'newsSubmit', text);
  else if (typeof window.mpTrigger === 'function') window.mpTrigger('client.lifehud.phone.cef', 'newsSubmit', text);
  hideNewsForm();
};

/* ---- Fleeca Bank ---- */
/* ponytail: `var` (not `let`) so phone.js lifeHudPhoneSetBankBalance can update
   this via window.bankBalance — real balance pushed from server on charStore.BankMoney. */
var bankBalance = 0;
let currentPayRate = 0;
let currentPayName = '';

window.showBankTransfer = function() {
  const m = document.getElementById('bankMainView');
  const t = document.getElementById('bankTransferView');
  if (m) m.style.display = 'none';
  if (t) t.style.display = 'block';
};

window.showBankPay = function(name, rate) {
  currentPayName = name;
  currentPayRate = rate;
  const m = document.getElementById('bankMainView');
  const p = document.getElementById('bankPayView');
  const title = document.getElementById('payTargetTitle');
  const total = document.getElementById('payTotalCalc');
  if (m) m.style.display = 'none';
  if (p) p.style.display = 'block';
  if (title) title.textContent = name;
  if (total) total.textContent = Math.round(rate * 1.1) + ' $';

  const inp = document.getElementById('payDaysInput');
  if (inp) {
    inp.value = rate;
    inp.oninput = function() {
      const v = Math.max(1, parseInt(inp.value) || 1);
      if (total) total.textContent = Math.round(v * 1.1) + ' $';
    };
  }
};

window.hideBankSubView = function() {
  const m = document.getElementById('bankMainView');
  const t = document.getElementById('bankTransferView');
  const p = document.getElementById('bankPayView');
  if (m) m.style.display = 'block';
  if (t) t.style.display = 'none';
  if (p) p.style.display = 'none';
};

window.executeBankTransfer = function() {
  const target = document.getElementById('transferTarget')?.value?.trim();
  const amt = parseInt(document.getElementById('transferAmount')?.value) || 0;
  if (!target || amt <= 0) { showToast('Заполните все поля'); return; }
  if (amt < 1000) { showToast('Минимальная сумма перевода 1000$'); return; }
  try {
    if (typeof window.triggerClient === 'function') {
      window.triggerClient('client.lifehud.phone.cef', 'bankTransfer', String(target), amt);
    } else if (typeof window.mpTrigger === 'function') {
      window.mpTrigger('client.lifehud.phone.cef', 'bankTransfer', String(target), amt);
    }
  } catch (e) {}
  showToast('Перевод ' + amt + '$ — обработка...');
  hideBankSubView();
};

window.executeBankPay = function() {
  const sum = Math.max(1, parseInt(document.getElementById('payDaysInput')?.value) || 0);
  if (sum <= 0) { showToast('Введите сумму'); return; }
  const modeMap = { 'Дом': 'home', 'Квартира': 'apt', 'Телефон': 'phone', 'Бизнес': 'biz' };
  const mode = modeMap[currentPayName] || '';
  if (!mode) { showToast('Неизвестный тип оплаты'); return; }
  if (Math.round(sum * 1.1) > bankBalance) { showToast('Недостаточно средств (с учётом комиссии 10%)'); return; }
  try {
    if (typeof window.triggerClient === 'function') {
      window.triggerClient('client.lifehud.phone.cef', 'bankPay', mode, sum);
    } else if (typeof window.mpTrigger === 'function') {
      window.mpTrigger('client.lifehud.phone.cef', 'bankPay', mode, sum);
    }
  } catch (e) {}
  showToast('Оплата (' + currentPayName + ') — обработка...');
  hideBankSubView();
};

/* ---- Auto ---- */
window.openCarDetails = function(name) {
  const l = document.getElementById('autoListView');
  const d = document.getElementById('autoDetailView');
  if (l) l.style.display = 'none';
  if (d) d.style.display = 'block';
};

window.hideCarDetails = function() {
  const l = document.getElementById('autoListView');
  const d = document.getElementById('autoDetailView');
  if (l) l.style.display = 'block';
  if (d) d.style.display = 'none';
};

/* ---- My SIM ---- */
let simBalance = 3570;
window.showSimTopUp = function() {
  const m = document.getElementById('simMainView');
  const t = document.getElementById('simTopUpView');
  if (m) m.style.display = 'none';
  if (t) t.style.display = 'block';
};

window.hideSimTopUp = function() {
  const m = document.getElementById('simMainView');
  const t = document.getElementById('simTopUpView');
  if (m) m.style.display = 'block';
  if (t) t.style.display = 'none';
};

window.executeSimTopUp = function() {
  const val = parseInt(document.getElementById('simTopUpInput')?.value) || 0;
  if (val <= 0) { showToast('Введите сумму пополнения'); return; }
  try {
    if (typeof window.triggerClient === 'function') {
      window.triggerClient('client.lifehud.phone.cef', 'bankPay', 'phone', val);
    } else if (typeof window.mpTrigger === 'function') {
      window.mpTrigger('client.lifehud.phone.cef', 'bankPay', 'phone', val);
    }
  } catch (e) {}
  showToast('Пополнение SIM — обработка...');
  hideSimTopUp();
};

/* ---- GPS ---- */
window.openGpsCategory = function(title, items) {
  const m = document.getElementById('gpsMainView');
  const s = document.getElementById('gpsSubView');
  const t = document.getElementById('gpsSubTitle');
  const list = document.getElementById('gpsSubList');
  if (m) m.style.display = 'none';
  if (s) s.style.display = 'block';
  if (t) t.textContent = title;
  if (list) {
    list.innerHTML = items.map(item =>
      `<div class="gps-btn" onclick="setGpsRoute('${item}')">${item}</div>`
    ).join('');
  }
};

window.hideGpsSubView = function() {
  const m = document.getElementById('gpsMainView');
  const s = document.getElementById('gpsSubView');
  if (m) m.style.display = 'block';
  if (s) s.style.display = 'none';
};

window.setGpsRoute = function(locationName) {
  showToast('📍 Маршрут построен: ' + locationName);
  hideGpsSubView();
};

/* ---- Match ---- */
const MATCH_PROFILES = [
  { name: 'Ksenia, 22', bio: '«Люблю гонки на Вайнвуде и вечерний дрифт 🚗💨»', dist: '1.2 км от вас', img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop' },
  { name: 'Alina, 21', bio: '«Ищу компании в казино Diamond и хорошего драйвера»', dist: '3.5 км от вас', img: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=400&auto=format&fit=crop' },
  { name: 'Polina, 23', bio: '«Катаюсь по штату, делаю красивое фото 📸»', dist: '0.8 км от вас', img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=400&auto=format&fit=crop' }
];
let matchIdx = 0;

window.startMatchSearch = function() {
  const i = document.getElementById('matchInterestsView');
  const s = document.getElementById('matchSwiperView');
  if (i) i.style.display = 'none';
  if (s) s.style.display = 'flex';
  matchIdx = 0;
  updateMatchCard();
};

window.hideMatchSwiper = function() {
  const i = document.getElementById('matchInterestsView');
  const s = document.getElementById('matchSwiperView');
  if (i) i.style.display = 'block';
  if (s) s.style.display = 'none';
};

function updateMatchCard() {
  const p = MATCH_PROFILES[matchIdx % MATCH_PROFILES.length];
  const el = document.getElementById('matchNameAge');
  if (el) {
    el.textContent = p.name;
    el.parentElement.nextElementSibling.textContent = p.bio;
    el.nextElementSibling.textContent = '📍 ' + p.dist;
    el.closest('[style*="background-image"]').style.backgroundImage = `url('${p.img}')`;
  }
}

window.swipeMatch = function(liked) {
  const p = MATCH_PROFILES[matchIdx % MATCH_PROFILES.length];
  if (liked) {
    showToast('❤️ Симпатия отправлена ' + p.name.split(',')[0] + '!');
  }
  matchIdx++;
  updateMatchCard();
};

/* ---- Settings ---- */
window.openWallpaperPicker = function() {
  const m = document.getElementById('settingsMainView');
  const w = document.getElementById('settingsWallpaperView');
  if (m) m.style.display = 'none';
  if (w) w.style.display = 'block';
};

window.hideWallpaperPicker = function() {
  const m = document.getElementById('settingsMainView');
  const w = document.getElementById('settingsWallpaperView');
  if (m) m.style.display = 'block';
  if (w) w.style.display = 'none';
};

window.setWallpaper = function(type) {
  const wp = document.querySelector('.wallpaper');
  if (!wp) return;
  if (type === 'redwood') {
    wp.style.background = `
      radial-gradient(120% 80% at 15% 8%,#ff2db8 0%,rgba(255,45,184,0) 40%),
      radial-gradient(120% 90% at 90% 12%,#a020f0 0%,rgba(160,32,240,0) 45%),
      radial-gradient(130% 100% at 95% 55%,#b6ff2f 0%,rgba(182,255,47,0) 42%),
      radial-gradient(120% 90% at 10% 80%,#ffb02f 0%,rgba(255,176,47,0) 45%),
      radial-gradient(140% 120% at 55% 50%,#ff5ec7 0%,rgba(255,94,199,0) 55%),
      conic-gradient(from 200deg at 60% 45%,#c026d3,#db2777,#f59e0b,#84cc16,#22d3ee,#8b5cf6,#c026d3)`;
  } else if (type === 'dark') {
    wp.style.background = '#090d16';
  } else if (type === 'cyber') {
    wp.style.background = 'linear-gradient(135deg,#050515,#2a0845,#64147d)';
  } else if (type === 'sunset') {
    wp.style.background = 'linear-gradient(135deg,#ff5e62,#ff9966)';
  }
  showToast('Обои установлены!');
  hideWallpaperPicker();
};

/* ---- Lottery ---- */
let purchasedTickets = 0;
let lotterySeconds = 3059;

window.buyLotteryTicket = function() {
  if (bankBalance < 1500) { showToast('Недостаточно денег в банке (1 500$)'); return; }
  bankBalance -= 1500;
  purchasedTickets++;
  const bEl = document.getElementById('bankBalanceText');
  if (bEl) bEl.textContent = bankBalance.toLocaleString('ru-RU') + ' $';
  const tEl = document.getElementById('lotteryTicketsCount');
  if (tEl) tEl.textContent = 'Куплено билетов: ' + purchasedTickets;
  const ticketNum = Math.floor(100000 + Math.random() * 900000);
  showToast('🎫 Куплен билет #' + ticketNum + '!');
};

setInterval(() => {
  if (lotterySeconds > 0) lotterySeconds--;
  const m = String(Math.floor(lotterySeconds / 60)).padStart(2, '0');
  const s = String(lotterySeconds % 60).padStart(2, '0');
  const el = document.getElementById('lotteryTimerText');
  if (el) el.textContent = m + ':' + s;
}, 1000);

/* ---- Auto Vehicle Spawn Location Manager ---- */
const SPAWN_LOCATIONS_LIST = [
  { name: 'Штрафстоянка', color: '#3b82f6' },
  { name: 'Дом',          color: '#30d158' },
  { name: 'Парковка',     color: '#ff9500' },
  { name: 'Квартира',     color: '#af52de' }
];

window.cycleVehicleSpawn = function(cardEl, carName) {
  if (!cardEl) return;
  const badge = cardEl.querySelector('.spawn-badge');
  if (!badge) return;
  let currentLoc = badge.textContent.trim();
  let currentIdx = SPAWN_LOCATIONS_LIST.findIndex(l => l.name === currentLoc);
  if (currentIdx === -1) currentIdx = 0;
  let nextObj = SPAWN_LOCATIONS_LIST[(currentIdx + 1) % SPAWN_LOCATIONS_LIST.length];
  badge.textContent = nextObj.name;
  badge.style.color = nextObj.color;
  showToast(carName + ' ➔ спавн: ' + nextObj.name);
};

window.toggleCarAccordion = function() {
  const ctrl = document.getElementById('carAccordionControls');
  const arrow = document.getElementById('carAccordionArrow');
  if (!ctrl) return;
  const isHidden = ctrl.style.display === 'none' || !ctrl.style.display;
  ctrl.style.display = isHidden ? 'flex' : 'none';
  if (arrow) arrow.textContent = isHidden ? '∧' : '∨';
};

window.openAutoSettings = function() {
  const l = document.getElementById('autoListView');
  const s = document.getElementById('autoSettingsView');
  if (l) l.style.display = 'none';
  if (s) s.style.display = 'block';
};

window.closeAutoSettings = function() {
  const l = document.getElementById('autoListView');
  const s = document.getElementById('autoSettingsView');
  if (l) l.style.display = 'block';
  if (s) s.style.display = 'none';
};

/* ---- Active Phone Call Handlers ---- */
let callTimerInterval = null;
let callSeconds = 0;

window.callContact = function(name) {
  startCallScreen(name);
};

window.makeCall = function() {
  const dialDisplay = document.getElementById('dialDisplay');
  const num = dialDisplay ? dialDisplay.textContent.trim() || 'John_Legion' : 'John_Legion';
  startCallScreen(num);
};

window.startCallScreen = function(nameOrNum) {
  const callView = document.getElementById('phoneCallingView');
  const targetEl = document.getElementById('callTargetName');
  const timerEl = document.getElementById('callStatusTimer');
  if (!callView) return;
  if (targetEl) targetEl.textContent = nameOrNum;
  if (timerEl) timerEl.textContent = 'Вызов...';
  callView.style.display = 'flex';
  
  // Record call into Recent Calls History
  const now = new Date();
  const timeStr = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  recentCallsHistory.unshift({
    name: nameOrNum,
    type: 'outgoing',
    text: 'Исходящий',
    time: timeStr,
    duration: '00:01'
  });
  
  callSeconds = 0;
  if (callTimerInterval) clearInterval(callTimerInterval);
  
  setTimeout(() => {
    if (callView && callView.style.display === 'flex') {
      callTimerInterval = setInterval(() => {
        callSeconds++;
        const m = String(Math.floor(callSeconds / 60)).padStart(2, '0');
        const s = String(callSeconds % 60).padStart(2, '0');
        if (timerEl) timerEl.textContent = m + ':' + s;
        if (recentCallsHistory.length > 0) {
          recentCallsHistory[0].duration = m + ':' + s;
        }
      }, 1000);
    }
  }, 1600);
};

window.endCall = function() {
  const callView = document.getElementById('phoneCallingView');
  if (callView) callView.style.display = 'none';
  if (callTimerInterval) clearInterval(callTimerInterval);
  showToast('Вызов завершен');
};

/* ---- CyberLizard Handlers ---- */
let isCyberVPNActive = false; // VPN is OFF by default

const DARKVITO_ICON_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 68 68"><rect width="68" height="68" rx="16" fill="%23141416"/><text x="34" y="32" fill="%23cc1111" font-size="14" font-weight="900" text-anchor="middle" font-family="sans-serif" letter-spacing="1">DARK</text><text x="34" y="48" fill="%23880000" font-size="14" font-weight="900" text-anchor="middle" font-family="sans-serif" letter-spacing="1">VITO</text></svg>`;

window.updateVitoHomeIcon = function() {
  const vitoApp = document.querySelector('[data-appid="vito"]');
  if (!vitoApp) return;
  const label = vitoApp.querySelector('.label');
  const icon = vitoApp.querySelector('.icon');
  const iconSize = getComputedStyle(document.documentElement).getPropertyValue('--icon-size').trim() || '56px';
  if (isCyberVPNActive) {
    if (label) { label.textContent = 'DARKVITO'; label.style.color = '#ef4444'; }
    if (icon) {
      icon.innerHTML = `<div style="width:${iconSize};height:${iconSize};background:#18181c;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.5);border:1px solid #28282e;box-sizing:border-box">
        <span style="font-size:11px;font-weight:900;color:#e53935;letter-spacing:0.5px;line-height:1.1">DARK</span>
        <span style="font-size:11px;font-weight:900;color:#b71c1c;letter-spacing:0.5px;line-height:1.1">VITO</span>
      </div>`;
    }
  } else {
    if (label) { label.textContent = '5VITO'; label.style.color = '#ffffff'; }
    if (icon) {
      icon.innerHTML = `<img src="${ICONS}5vito.png" alt="5VITO">`;
    }
  }
};

window.__isCyberVPNActive = function () {
  return !!isCyberVPNActive;
};

window.toggleCyberVPN = function() {
  isCyberVPNActive = !isCyberVPNActive;
  const btn = document.getElementById('cyberToggleBtn');
  const knob = document.getElementById('cyberToggleKnob');
  const txt = document.getElementById('cyberStatusText');
  const badge = document.getElementById('vpnBadge');

  if (btn && knob && txt) {
    if (isCyberVPNActive) {
      btn.style.background = '#ef4444';
      knob.style.right = '4px';
      knob.style.left = 'auto';
      txt.textContent = '● ПОДКЛЮЧЕНО';
      txt.style.color = '#22c55e';
      txt.style.background = 'rgba(34,197,94,0.1)';
      txt.style.borderColor = 'rgba(34,197,94,0.2)';
      if (badge) badge.classList.remove('hidden');
      showToast('CyberLizard VPN включен! 5VITO ➔ DARKVITO');
    } else {
      btn.style.background = '#374151';
      knob.style.right = 'auto';
      knob.style.left = '4px';
      txt.textContent = '○ ОТКЛЮЧЕНО';
      txt.style.color = '#ef4444';
      txt.style.background = 'rgba(239,68,68,0.1)';
      txt.style.borderColor = 'rgba(239,68,68,0.2)';
      if (badge) badge.classList.add('hidden');
      showToast('CyberLizard VPN отключен');
    }
    updateVitoHomeIcon();
  }
};

/* ---- Init ---- */
buildHome();
updateVitoHomeIcon();
tick();
setInterval(tick, 1000);
