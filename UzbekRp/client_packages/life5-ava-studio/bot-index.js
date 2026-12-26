// Deferred load — never touch mp.storage during package handshake (crashes Finishing Handshake).
// Enable on render PC (F8, then reconnect): mp.storage.data.life5AvaBot = true; mp.storage.flush();
mp.events.add('playerReady', () => {
  try {
    if (!mp.storage || !mp.storage.data || !mp.storage.data.life5AvaBot) return;
    require('./index.js');
  } catch (e) {
    // ignore
  }
});
