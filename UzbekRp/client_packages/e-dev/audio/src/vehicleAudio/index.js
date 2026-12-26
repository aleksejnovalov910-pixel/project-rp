var AudioPlayerUI = new Vue({
    el: "#audioplayer",
    data: {
        Opened: !true,
        Page: "All",

        List: [],

        Favorites: [],

        CurrentAudio: {
            Id: -1,
            GlobalSoundId: "",
            SoundName: "???",
            SoundDescription: "Неизвестно",
        },

        TimeData: { Current: 0, Max: 1 },

        Volume: {
            Opened: false,
            Value: 12
        },

        IsPlaying: false,
        Looped: false,

        SVG: {
            "close": '<svg width="24px" height="24px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g data-name="Layer 2"><g data-name="close"><rect width="24" height="24" transform="rotate(180 12 12)" opacity="0"/><path d="M13.41 12l4.3-4.29a1 1 0 1 0-1.42-1.42L12 10.59l-4.29-4.3a1 1 0 0 0-1.42 1.42l4.3 4.29-4.3 4.29a1 1 0 0 0 0 1.42 1 1 0 0 0 1.42 0l4.29-4.3 4.29 4.3a1 1 0 0 0 1.42 0 1 1 0 0 0 0-1.42z"/></g></g></svg>',
        }
    },
    watch: {
        "Volume.Value": (value, oldValue) => {
            setTimeout(() => {
                if (AudioPlayerUI.Volume.Value != value)
                    return;

                RAGE.Server("server.vehicleAudio.volume.change", AudioPlayerUI.CurrentAudio.GlobalSoundId, AudioPlayerUI.Volume.Value);
            }, 500);
        }
    },
    methods: {
        KeyUp(event) {
            if (!this.Opened) 
                return;

            switch(event.keyCode) {
                case 27: 
                    return this.Close();
            }
        },

        Open(soundId, url, volume, pausing, isLooped) {
            var sound = this.GetSoundByUrl(url);
            if (sound != null) {
                this.CurrentAudio.Id = sound.id;
            }
            else {
                this.CurrentAudio.Id = -1;
            }

            this.CurrentAudio.GlobalSoundId = soundId

            this.Volume.Value = volume;
            this.IsPlaying = !pausing;
            this.Looped = isLooped;

            if (!this.Opened)
                this.Page = "All";

            this.Opened = true;
            this.$forceUpdate();
        },
        
        Close() {
            RAGE.Client("client.vehicleAudio.close");
        },
        
        Reset() {
            this.Opened = false;
        },

        SetPage(page) {
            this.Page = page;
            this.$forceUpdate();
        },

        GetSoundByID(id) {
            return this.List.find(x => x.id == id);
        },

        GetSoundByUrl(url) {
            return this.List.find(x => x.url == url);
        },

        GetList() {
            var list = this.List;
            if (this.Page == 'Favorites') 
                list = list.filter(x => this.Favorites.includes(x.id));
            
            return list;
        },

        FavoriteAction(id) {
            var sound = this.GetSoundByID(id);
            if (sound == null) return;

            if (this.Favorites.includes(id)) {
                // remove
                this.Favorites.splice(this.Favorites.indexOf(id), 1);
            }
            else {
                this.Favorites.push(id);
            }
        },

        StateVolume() {
            this.Volume.Opened = !this.Volume.Opened;
        },

        AudioPlayOrPause(id) {
            if (id == -1) return;
            
            var sound = this.GetSoundByID(id);
            if (!sound) return;

            RAGE.Server("server.vehicleAudio.playOrPause", sound.url, this.Looped);
        },

        Worker() {
            if (this.CurrentAudio.GlobalSoundId != "") {
                this.TimeData = SoundManager.GetTimeData3D(this.CurrentAudio.GlobalSoundId);
                var soundData = this.GetSoundByID(this.CurrentAudio.Id);
                if (soundData) {
                    this.CurrentAudio.SoundName = soundData.name;
                    this.CurrentAudio.SoundDescription = soundData.description;
                }

                this.$forceUpdate();
            }
            else {
                if (this.CurrentAudio.SoundName != "???") {
                    this.CurrentAudio.SoundName = "???";
                    this.CurrentAudio.SoundDescription = "Неизвестно";
                    this.$forceUpdate();
                }
            }
        }
    }
});

setInterval(() => AudioPlayerUI.Worker(), 50);
document.addEventListener("keyup", AudioPlayerUI.KeyUp);