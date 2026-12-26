(function () {
    const GTA_CHAT_COLORS = {
        r: 'FF0000',
        g: '00FF00',
        b: '0b9cf1',
        y: 'FFFF00',
        w: 'FFFFFF',
        o: 'FF8C00',
        p: 'AA54FF',
        c: 'AAAAAA',
        m: '848484',
        s: 'FFFFFF',
        u: '000000',
        h: 'FFFFFF',
    };

    function stripLegacyAdminChatFormat(message) {
        let text = String(message || '');
        const wrapped = text.match(/^\(\(([\s\S]+)\)\)\s*$/);
        if (!wrapped) return text;

        let inner = wrapped[1]
            .replace(/[\uFFFD\uFFFE\uFFFF]/g, '')
            .replace(/\?+/g, '')
            .replace(/\s+/g, ' ')
            .trim();

        if (!/^Администратор\s+/i.test(inner)) return text;

        return inner.replace(/^Администратор\s+/i, '');
    }

    function formatLifeHudChatMessage(message) {
        let text = stripLegacyAdminChatFormat(message);

        text = text.replace(/[<>]+/g, '');
        text = text.replace(/!\{#([a-fA-F0-9]{3,6})\}/g, "<font color='#$1'>");
        text = text.replace(/!{([a-fA-F0-9]{6}|[a-fA-F0-9]{3})}/g, "<font color='#$1'>");
        text = text.replace(/~([a-z])~/gi, function (_match, code) {
            const hex = GTA_CHAT_COLORS[String(code || '').toLowerCase()];
            return hex ? "<font color='#" + hex + "'>" : _match;
        });

        return text;
    }

    window.formatLifeHudChatMessage = formatLifeHudChatMessage;
})();
