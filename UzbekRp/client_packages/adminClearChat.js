mp.events.add('client.admin.clearChat', () => {
    try {
        if (mp.gui && mp.gui.chat && typeof mp.gui.chat.clear === 'function')
            mp.gui.chat.clear();
    } catch (e) {}
});
