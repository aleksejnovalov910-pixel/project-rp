'use strict';
(() => {
  const ui = window.phoneUI;
  if (!ui) return;

  if (!ui.hideSilent) {
    ui.hideSilent = () => {
      const phone = document.querySelector('#phone');
      if (phone) phone.hidden = true;
      if (window.phoneMarket && window.phoneMarket.hide) window.phoneMarket.hide();
    };
  }

  const instant = {
    camera: 'camera',
    casino: 'casino',
    arena: 'arena',
    compass: 'compass'
  };

  const origLaunch = ui.launch.bind(ui);
  ui.launch = (id) => {
    const game = instant[id];
    if (game && typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
      const vpn = !!(window.PhoneRuntime && window.PhoneRuntime.read('cyberlizard', {}).enabled);
      mp.trigger('phone:game', game === 'vito' && vpn ? 'darkvito' : game);
      return true;
    }
    return origLaunch(id);
  };

  const side = document.querySelector('.side-button');
  if (side) {
    side.title = 'Беззвучный режим';
    side.addEventListener('click', () => {
      side.classList.toggle('muted');
      if (window.PhoneRuntime && window.PhoneRuntime.request) {
        window.PhoneRuntime.request('settings.save', { air: side.classList.contains('muted') }).catch(() => {});
      }
    });
  }

  if (window.PhoneRuntime && window.PhoneRuntime.subscribe) {
    window.PhoneRuntime.subscribe(() => {
      const vpn = window.PhoneRuntime.read('cyberlizard', {}) || {};
      const btn = document.querySelector('[data-app="5vito"]');
      if (btn) {
        btn.classList.toggle('darkvito', !!vpn.enabled);
        const label = btn.querySelector('.app-label');
        if (label) label.textContent = vpn.enabled ? 'DARKVITO' : '5VITO';
      }
      const settings = window.PhoneRuntime.read('settings', {}) || {};
      const screen = document.querySelector('#screen');
      if (screen && Number.isFinite(settings.wallpaper)) {
        screen.classList.remove('wall-0', 'wall-1', 'wall-2', 'wall-3');
        screen.classList.add('wall-' + (settings.wallpaper || 0));
      }
      if (screen && Number.isFinite(settings.brightness)) {
        screen.style.filter = 'brightness(' + (settings.brightness / 100) + ')';
      }
    });
  }
})();
