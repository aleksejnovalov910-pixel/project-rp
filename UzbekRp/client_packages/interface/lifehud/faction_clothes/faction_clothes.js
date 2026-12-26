// LifeHud port of Damp "faction_clothes" (раздевалка гос-фракций).

function mpTrigger(event) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (typeof window.mp !== 'undefined' && typeof window.mp.trigger === 'function') {
        window.mp.trigger.apply(window.mp, [event].concat(args));
        return true;
    }
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger.apply(mp, [event].concat(args));
        return true;
    }
    return false;
}

const factionClothesMenu = new MenuManager('faction_clothes', {
    data: {
        clothesTypeList: [],
        clothesList: [],
        currentTypeIndex: -1,
        defaultSelect: [],
        currentSelect: [],
        outfitSets: [],
    },
    methods: {
        selectClothesType(a) {
            this.clothesList = this.clothesTypeList[a].clothes;
            this.currentTypeIndex = a;
            mpTrigger('__client_faction_selectClothes_type', a);
        },
        selectClothes(a, b) {
            if (Number(b) < 0) return;
            this.currentSelect[a] = b;
            this.$set(this.currentSelect, a, b);
            mpTrigger('__client_faction_selectClothes_select', a, b);
        },
        onClothesWheel(e) {
            var el = document.getElementById('factionClothesMainList');
            if (!el) return;
            el.scrollTop += e.deltaY;
        },
        reset(a) {
            this.currentSelect[a] = -1;
            this.$set(this.currentSelect, a, -1);
        },
        select(a) {
            mpTrigger('__client_faction_selectClothes_end', JSON.stringify(a));
        },
        saveOutfitSet(setIndex) {
            mpTrigger(
                '__client_faction_selectClothes_saveSetPrompt',
                setIndex,
                JSON.stringify(this.currentSelect || [])
            );
        },
        loadOutfitSet(setIndex) {
            mpTrigger('__client_faction_selectClothes_loadSet', setIndex);
        },
        applySavedSelection(selection) {
            if (!Array.isArray(selection)) return;
            var i;
            for (i = 0; i < selection.length; i++) {
                var pick = Number(selection[i]);
                if (pick === -1 || Number.isNaN(pick)) continue;
                this.selectClothes(i, pick);
            }
            if (this.currentTypeIndex >= 0) {
                this.clothesList = this.clothesTypeList[this.currentTypeIndex].clothes;
            }
        },
        updateOutfitSetsMeta(sets) {
            this.outfitSets = Array.isArray(sets) ? sets : [];
        },
        keyHandler(a) {
            if (a.which === 27) {
                mpTrigger('__client_faction_selectClothes_cancel');
            } else if (a.which === 38) {
                if (this.currentTypeIndex === -1) return;
                let b = this.currentSelect[this.currentTypeIndex] - 1;
                if (b < 0) b = this.clothesList.length - 1;
                this.selectClothes(this.currentTypeIndex, b);
                document.getElementById('factionClothesMainList').scroll(0, 42 * b);
                a.returnValue = false;
                a.preventDefault();
                return false;
            } else if (a.which === 40) {
                if (this.currentTypeIndex === -1) return;
                let b = this.currentSelect[this.currentTypeIndex] + 1;
                if (b >= this.clothesList.length) b = 0;
                this.selectClothes(this.currentTypeIndex, b);
                document.getElementById('factionClothesMainList').scroll(
                    0,
                    42 * b - document.getElementById('factionClothesMainList').clientHeight + 42
                );
                a.returnValue = false;
                a.preventDefault();
                return false;
            } else if (a.which === 9) {
                let b = this.currentTypeIndex + 1;
                if (b >= this.clothesTypeList.length) b = 0;
                this.selectClothesType(b);
                a.returnValue = false;
                a.preventDefault();
                return false;
            } else if (a.which === 13) {
                this.select(this.currentSelect);
                a.returnValue = false;
                a.preventDefault();
                return false;
            }
        },
    },
    load(a) {
        this.clothesTypeList = a.clothesTypeList || [];
        this.outfitSets = a.outfitSets || [];
        this.clothesList = [];
        this.currentTypeIndex = -1;
        this.defaultSelect = [...(a.currentSelect || [])];
        this.currentSelect = a.currentSelect || [];
        this.currentSelect.forEach((val, idx) => {
            if (val !== -1) this.selectClothes(idx, val);
        });
        if (this.clothesTypeList.length > 0) {
            this.selectClothesType(0);
        }
        document.addEventListener('keyup', this.keyHandler);
    },
    close() {
        document.removeEventListener('keyup', this.keyHandler);
    },
    mounted() {},
});

window.factionClothesMenu = factionClothesMenu;

window.lifeHud_applyFactionClothesSavedSet = function (json) {
    var selection = json;
    if (typeof json === 'string') {
        try {
            selection = JSON.parse(json);
        } catch (e) {
            return false;
        }
    }
    if (typeof factionClothesMenu !== 'undefined' && factionClothesMenu.vue) {
        factionClothesMenu.vue.applySavedSelection(selection);
        return true;
    }
    return false;
};

window.lifeHud_updateFactionClothesOutfitSets = function (json) {
    var payload = json;
    if (typeof json === 'string') {
        try {
            payload = JSON.parse(json);
        } catch (e) {
            return false;
        }
    }
    if (typeof factionClothesMenu !== 'undefined' && factionClothesMenu.vue) {
        factionClothesMenu.vue.updateOutfitSetsMeta(payload && payload.outfitSets ? payload.outfitSets : payload);
        return true;
    }
    return false;
};
