const tracklist = ["./assets/audio/intro/INTERWORLD_METAMORPHOSIS.mp3", "./assets/audio/intro/drake_feat_wizkid_and_kyla_-_one_dance_muztune.me.mp3"];

let music;
let lastTrack
function playMusic() {
    lastTrack = getRandomTrack(lastTrack);

    music = new Howl({
        src: [lastTrack],
		html5: true,
        loop: false,
        volume: .01,

        onload: function() {
            music.handleId = this.play();
            this.once('fade', () => { this.stop(); this.unload(); music = null; });
			return;
        },

        onend: function () {
            playMusic();
        },
    });
};

function stopMusic() {
    if (!music) return;
    music.fade(music.volume(), 0, 5000);
};

function getRandomTrack(element) {
    let list = [...tracklist];
    if (element != null)
        list.splice(list.indexOf(element), 1);

    return list[Math.floor(Math.random()*list.length)]
};