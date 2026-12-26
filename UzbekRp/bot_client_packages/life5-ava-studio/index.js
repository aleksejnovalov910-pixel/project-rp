/**
 * Studio avatar render-bot. Loaded only after playerReady via bot-index.js when life5AvaBot is set.
 */
(function () {
  'use strict';

  // Match site GAME_AVATAR_SECRET + game GameAvatarSecret.
  const SITE = 'https://life5rp.ru';
  const SECRET = 'life5rp-prod-secret-change-me';
  const DIM = 910001;
  const POLL = 2500;
  const STUDIO = { x: 0.0, y: 0.0, z: -200.0, h: 180.0 };

  const EMPTY = {
    1: { 1: 0, 3: 15, 4: 14, 5: 0, 6: 34, 7: 0, 8: 15, 9: 0, 10: 0, 11: 15 },
    0: { 1: 0, 3: 4, 4: 15, 5: 0, 6: 35, 7: 0, 8: 2, 9: 0, 10: 0, 11: 18 },
  };

  let busy = false;
  let ped = null;
  let cam = null;
  let httpBrowser = null;
  let httpTicket = 0;
  const httpWait = {};

  function ensureHttp() {
    if (httpBrowser && mp.browsers.exists(httpBrowser)) return;
    httpBrowser = mp.browsers.new('package://life5-ava-studio/bridge.html');
  }

  function http(method, path, body) {
    return new Promise((resolve) => {
      ensureHttp();
      const ticket = String(++httpTicket);
      const t = setTimeout(() => {
        delete httpWait[ticket];
        resolve(null);
      }, 15000);
      httpWait[ticket] = (ok, text) => {
        clearTimeout(t);
        if (!ok) return resolve(null);
        try { resolve(JSON.parse(text)); }
        catch (e) { resolve(null); }
      };
      const url = SITE + path;
      const headers = { 'x-game-secret': SECRET };
      const payload = body == null ? 'null' : JSON.stringify(body);
      const exec = `window.__avaHttp && window.__avaHttp(${JSON.stringify(method)},${JSON.stringify(url)},${JSON.stringify(headers)},${payload === 'null' ? 'null' : JSON.stringify(payload)},${JSON.stringify(ticket)})`;
      setTimeout(() => {
        try { httpBrowser.execute(exec); } catch (e) { resolve(null); }
      }, 80);
    });
  }

  mp.events.add('ava.http.result', (ticket, ok, text) => {
    const cb = httpWait[String(ticket)];
    if (cb) {
      delete httpWait[String(ticket)];
      cb(Number(ok) === 1, String(text || ''));
    }
  });

  function wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function clearClothes(target, gender) {
    const e = EMPTY[gender ? 1 : 0];
    [0, 1, 2, 6, 7].forEach((p) => { try { target.clearProp(p); } catch (x) {} });
    Object.keys(e).forEach((slot) => {
      target.setComponentVariation(Number(slot), e[slot], 0, 0);
    });
  }

  function applyPayload(target, p) {
    const gender = Number(p.gender) ? 1 : 0;
    clearClothes(target, gender);

    const hair = p.hair || {};
    target.setComponentVariation(2, Number(hair.Hair) || 0, 0, 0);
    try { target.setHairColor(Number(hair.Color) || 0, Number(hair.HighlightColor) || 0); } catch (e) {}

    const parents = p.parents || {};
    target.setHeadBlendData(
      Number(parents.Mother) || 0,
      Number(parents.Father) || 0,
      0,
      Number(parents.Mother) || 0,
      Number(parents.Father) || 0,
      0,
      Number(parents.Similarity) || 0,
      Number(parents.SkinSimilarity) || 0,
      0.0,
      true
    );

    const features = p.features || [];
    for (let i = 0; i < features.length; i++) target.setFaceFeature(i, Number(features[i]) || 0);
    try { target.setEyeColor(Number(p.eyec) || 0); } catch (e) {}

    const appearance = p.appearance || [];
    for (let i = 0; i < appearance.length; i++) {
      const h = appearance[i] || {};
      const val = Number(h.Value);
      if (val === 255 || Number.isNaN(val)) continue;
      target.setHeadOverlay(i, val, Number(h.Opacity) || 0, 1, 1);
      const c = Number(h.Color) || 0;
      if ([1, 2, 10].includes(i)) target.setHeadOverlayColor(i, 1, c, 0);
      else if ([5, 8].includes(i)) target.setHeadOverlayColor(i, 2, c, 0);
      else if (i === 0) target.setHeadOverlayColor(i, 0, c, 0);
    }

    const tattoos = p.tattoos || {};
    Object.keys(tattoos).forEach((k) => {
      (tattoos[k] || []).forEach((t) => {
        if (!t || !t.Dictionary || !t.Hash) return;
        try { target.setDecoration(mp.game.joaat(t.Dictionary), mp.game.joaat(t.Hash)); } catch (e) {}
      });
    });

    const clothes = p.clothes || {};
    Object.keys(clothes).forEach((slot) => {
      const c = clothes[slot];
      if (!c) return;
      target.setComponentVariation(Number(slot), Number(c.d) || 0, Number(c.t) || 0, 0);
    });

    const props = p.props || {};
    Object.keys(props).forEach((slot) => {
      const c = props[slot];
      if (!c) return;
      try { target.setPropIndex(Number(slot), Number(c.d) || 0, Number(c.t) || 0, true); } catch (e) {}
    });
  }

  function destroyStudio() {
    if (cam) {
      try {
        mp.game.cam.renderScriptCams(false, false, 0, true, false);
        mp.game.cam.destroyCam(cam, false);
      } catch (e) {}
      cam = null;
    }
    if (ped && mp.peds.exists(ped)) {
      try { ped.destroy(); } catch (e) {}
    }
    ped = null;
  }

  function setupCam(target) {
    const pos = target.position;
    const heading = target.getHeading();
    const rad = (heading * Math.PI) / 180;
    // full-body front
    const dist = 2.6;
    const cx = pos.x - Math.sin(rad) * dist;
    const cy = pos.y + Math.cos(rad) * dist;
    const cz = pos.z + 0.35;
    cam = mp.game.cam.createCamWithParams('DEFAULT_SCRIPTED_CAMERA', cx, cy, cz, 0, 0, 0, 50, true, 2);
    mp.game.cam.pointCamAtCoord(cam, pos.x, pos.y, pos.z + 0.2);
    mp.game.cam.setCamActive(cam, true);
    mp.game.cam.renderScriptCams(true, false, 0, true, false);
  }

  function takeShotBase64() {
    return new Promise((resolve) => {
      const name = `ava_${Date.now()}.jpg`;
      mp.gui.takeScreenshot(name, 0, 90, 0);
      let browser = null;
      const onReady = (b) => {
        if (browser !== b) return;
        mp.events.remove('browserDomReady', onReady);
        try {
          b.execute(`
            (function(){
              var img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = function(){
                var c = document.createElement('canvas');
                c.width = img.width; c.height = img.height;
                var x = c.getContext('2d');
                x.fillStyle = '#121212';
                x.fillRect(0,0,c.width,c.height);
                x.drawImage(img,0,0);
                var data = c.toDataURL('image/jpeg', 0.92);
                mp.trigger('ava.shot.done', data);
              };
              img.onerror = function(){ mp.trigger('ava.shot.done', ''); };
              img.src = 'http://screenshots/${name}';
            })();
          `);
        } catch (e) {
          resolve('');
        }
      };
      const onDone = (data) => {
        mp.events.remove('ava.shot.done', onDone);
        try { if (browser && mp.browsers.exists(browser)) browser.destroy(); } catch (e) {}
        resolve(String(data || ''));
      };
      mp.events.add('ava.shot.done', onDone);
      mp.events.add('browserDomReady', onReady);
      setTimeout(() => {
        browser = mp.browsers.new(`http://screenshots/${name}`);
      }, 120);
      setTimeout(() => {
        mp.events.remove('browserDomReady', onReady);
        mp.events.remove('ava.shot.done', onDone);
        try { if (browser && mp.browsers.exists(browser)) browser.destroy(); } catch (e) {}
        resolve('');
      }, 12000);
    });
  }

  async function enterStudio() {
    const lp = mp.players.local;
    lp.dimension = DIM;
    lp.setCoordsNoOffset(STUDIO.x, STUDIO.y, STUDIO.z, false, false, false);
    lp.setHeading(STUDIO.h);
    lp.setAlpha(0);
    lp.freezePosition(true);
    try {
      mp.game.graphics.setBlackout(true);
      mp.game.clock.setTime(0, 0, 0);
      mp.game.gameplay.setWeatherTypeNowPersist('FOGGY');
      mp.game.ui.displayRadar(false);
      mp.gui.chat.show(false);
    } catch (e) {}
  }

  async function processJob(job) {
    const payload = job.payload || {};
    const gender = Number(payload.gender) ? 1 : 0;
    const model = gender ? mp.game.joaat('mp_m_freemode_01') : mp.game.joaat('mp_f_freemode_01');

    destroyStudio();
    await enterStudio();

    ped = mp.peds.new(model, new mp.Vector3(STUDIO.x, STUDIO.y + 1.2, STUDIO.z), STUDIO.h, DIM);
    await wait(400);
    if (!ped || !mp.peds.exists(ped)) return false;
    applyPayload(ped, payload);
    await wait(500);
    setupCam(ped);
    await wait(350);

    const image = await takeShotBase64();
    destroyStudio();
    if (!image || image.length < 64) return false;

    const resp = await http('POST', '/api/game/char-avatar', {
      uuid: job.uuid,
      hash: job.hash,
      jobId: job.id,
      image,
    });
    return Boolean(resp && resp.ok);
  }

  async function tick() {
    if (busy || !SECRET || !SITE) return;
    busy = true;
    try {
      const res = await http('GET', '/api/game/avatar-job/next', null);
      const job = res && res.job;
      if (job && job.hash) {
        await processJob(job);
      }
    } catch (e) {
      // keep polling
    } finally {
      busy = false;
    }
  }

  // Already past playerReady when deferred-required from bot-index.
  ensureHttp();
  enterStudio();
  setInterval(tick, POLL);
  try { mp.gui.chat.push('life5-ava-studio: render bot online'); } catch (e) {}
})();

