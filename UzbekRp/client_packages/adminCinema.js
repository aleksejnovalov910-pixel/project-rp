let cinemaBrowser = null;

const closeCinema = () => {
    try {
        if (cinemaBrowser) {
            cinemaBrowser.destroy();
            cinemaBrowser = null;
        }
    } catch (e) {}
};

const openCinema = (url, hidden) => {
    try {
        closeCinema();
        if (!url) return;
        let embed = String(url);
        const m = embed.match(/(?:youtu\.be\/|v=)([\w-]{6,})/);
        if (m) embed = `https://www.youtube.com/embed/${m[1]}?autoplay=1`;
        cinemaBrowser = mp.browsers.new(embed);
        if (hidden) mp.gui.chat.push('~y~[Cinema] скрытый просмотр');
    } catch (e) {}
};

mp.events.add('client.admin.cinema.open', openCinema);
mp.events.add('client.admin.cinema.close', closeCinema);
mp.events.add('client.admin.cinema.sync', (url) => {
    if (cinemaBrowser) openCinema(url, true);
});
