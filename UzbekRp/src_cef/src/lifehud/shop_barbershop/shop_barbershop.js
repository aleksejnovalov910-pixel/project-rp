const BARBER_PREVIEW_CDN = 'https://files.gta5rp.com/UI/hair/';

function barberBuyRemote(payload) {
    const args = Array.isArray(payload) ? payload : [payload];
    if (typeof mp !== 'undefined' && typeof mp.trigger === 'function') {
        mp.trigger('client.lifehud.barber.buy', ...args);
        return Promise.resolve(true);
    }
    if (typeof window.__lifeHudBridgeCall === 'function') {
        return window.__lifeHudBridgeCall('server_business_buy', args);
    }
    if (typeof rpc !== 'undefined' && typeof rpc.callServer === 'function') {
        return rpc.callServer('server_business_buy', args);
    }
    return Promise.reject('Клиент не готов');
}

const shopBarberShopMenu = new MenuManager("shop_barbershop", {
    data: {
        selectedTab: -1,
        isMan: true,
        hairList: [],
        hairStyleCount: 0,
        hairColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedHair: 0,
        selectedHairStyle: 0,
        selectedHairStyleMax: 0,
        selectedHairColor: 0,
        selectedHairColor2: 0,
        hairTattoList: [],
        selectedHairTatto: 0,
        beardList: [],
        beardColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedBeard: 0,
        selectedBeardColor: 0,
        beardCustomList: [],
        selectedBeardCustom: null,
        selectedBeardCustomColor: 0,
        chestList: [],
        chestColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedChest: 0,
        selectedChestColor: 0,
        eyeList: [],
        selectedEye: 0,
        makeupList: [],
        selectedMakeup: 0,
        lipsList: [],
        lipsColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedLips: 0,
        selectedLipsColor: 0,
        eyebList: [],
        eyebColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedEyeb: 0,
        selectedEyebColor: 0,
        blushList: [],
        blushColorList: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
        selectedBlush: 0,
        selectedBlushColor: 0,
        selectedOpacity: 100,
        removedOverlay: false,
        opacitySliderReady: false,
        mainColorRGBList: ["#1B1B1B", "#232323", "#312C2C", "#352319", "#482816", "#673012", "#814524", "#735443", "#746754", "#877862", "#A9977B", "#BAB19C", "#D2C7AB", "#AD9150", "#C6AB6C", "#D7C497", "#947D68", "#714039", "#693030", "#661010", "#791414", "#8F211A", "#992A07", "#CF3200", "#BC502D", "#DD572C", "#555555", "#717171", "#8E8E8E", "#DCDCDC", "#695B7B", "#724D88", "#7D3B88", "#D617DA", "#EC1971", "#FF96CF", "#009099", "#016F9E", "#005AAD", "#45BB58", "#00A37C", "#054743", "#7AA500", "#5A9214", "#32AF06", "#E3CB49", "#F3C00B", "#F6A300", "#FF5C00", "#FF3D00", "#FF5E1A", "#FF3002", "#FF1102", "#E00000", "#980009", "#322121", "#493232", "#543B3B", "#664949", "#452E2E", "#2E2323", "#000000", "#81756A", "#A19285", "#151515", "#1D1D1D", "#292828", "#3D2A22", "#623C2B", "#8A4C30", "#955F40"],
        listColorRGBList: ["#B70000", "#E83289", "#DF4DA5", "#DB77AD", "#C3478A", "#CE363F", "#5C1414", "#BF6969", "#D99A9A", "#E9B8B8", "#E9B8CA", "#C97E7E", "#CF6E4F", "#B64623", "#C07088", "#D98AB5", "#EFA6CE", "#F470B8", "#ED008E", "#C31F82", "#600E30", "#330A20", "#D61919", "#FF0000", "#D60000", "#F8294E", "#DD00D4", "#B900B1", "#7700AF", "#440064", "#560064", "#3B0045", "#5400BE", "#182386", "#163AB8", "#006DD2", "#00A4EB", "#00E0FF", "#00FFC2", "#4FDD77", "#00A925", "#27850F", "#96DC00", "#D7FA00", "#E6EB00", "#FFD600", "#FFC700", "#F6A300", "#FF5C00", "#B24421", "#D9B55A", "#EDE5BC", "#FFFFFF", "#D6D6D6", "#7A7A7A", "#454545", "#101010", "#34C0B8", "#4684BD", "#001D65", "#CEAD8F", "#9C735C", "#785542", "#352424"],
        customBeardColorRGBList: ["#282828", "#41312C", "#757575", "#C2C2C2", "#D8CCAD", "#D17152", "#A49791", "#755649", "#7F39C5", "#FF9797", "#FF2222", "#38EBE0", "#DEB4FF", "#5036F3", "#FF0E82", "#06EC1D", "#0F6868", "#0033E7", "#F3B7E6", "#148EFF", "#9D0000", "#AFD80C", "#FF8A00", "#FFE600", "#E9F3FF", "#D3FFF2"],
        shopStartRotate: false,
        shopMousePositionX: 0,
        shopMousePositionY: 0,
        shopMouseCounter: 0
    },
    methods: {
        hasTab(tab) {
            switch (tab) {
                case 0: return this.hairList.length > 0;
                case 1: return this.beardList.length > 0;
                case 2: return this.chestList.length > 0;
                case 3: return this.eyeList.length > 0;
                case 4: return this.lipsList.length > 0;
                case 5: return this.eyebList.length > 0;
                case 6: return this.makeupList.length > 0;
                case 8: return this.hairTattoList.length > 0;
                case 9: return this.beardCustomList.length > 0;
                default: return false;
            }
        },

        selectTab(tab) {
            if (this.selectedTab === tab) return;
            if (!this.hasTab(tab)) return;

            this.selectedTab = tab;
            this.selectedOpacity = 100;
            this.removedOverlay = false;
            this.opacitySliderReady = false;
            try { mp.trigger('__client_barbershop_setCamera', tab); } catch (e) {}

            switch (tab) {
                case 0:
                    this.selectedHairStyle = 0;
                    this.updateHair(0, 0, 0);
                    break;
                case 1:
                    this.updateBeard(0, 0);
                    break;
                case 2:
                    this.updateChest(0, 0);
                    break;
                case 3:
                    this.updateEye(0);
                    break;
                case 4:
                    this.updateLips(0, 0);
                    break;
                case 5:
                    this.updateEyeb(0, 0);
                    break;
                case 6:
                    this.updateMakeup(0);
                    break;
                case 7:
                    this.updateBlush(0, 0);
                    break;
                case 8:
                    this.selectedHairTatto = 0;
                    if (this.hairTattoList.length) {
                        mp.trigger("__client_barbershop_setHairTatto", this.hairTattoList[0].collection, this.hairTattoList[0].overlay);
                    }
                    break;
                case 9:
                    if (!this.selectedBeardCustom) this.selectedBeardCustom = this.beardCustomList[0];
                    if (this.selectedBeardCustom) this.selectBeardCustom(this.selectedBeardCustom, this.selectedBeardCustomColor);
                    break;
            }

            this.$nextTick(() => this.initOpacitySlider());
        },

        hasRemoveOption() {
            return [1, 2, 4, 5, 6].includes(this.selectedTab);
        },

        showOpacityPanel() {
            return [1, 2, 4, 5, 6].includes(this.selectedTab);
        },

        showColorPanel() {
            return [0, 1, 2, 4, 5, 9].includes(this.selectedTab);
        },

        getColorList() {
            if (this.selectedTab === 4) return this.listColorRGBList;
            if (this.selectedTab === 9) return this.customBeardColorRGBList;
            return this.mainColorRGBList;
        },

        getVariantLabel(item, index) {
            if (item === null) return "Убрать";
            if (item && item.name && String(item.name).trim()) return item.name;
            return "Вариант " + (index + 1);
        },

        getHairPreviewUrl(hair) {
            if (!hair) return '';
            const gender = this.isMan ? 'm' : 'f';
            return BARBER_PREVIEW_CDN + gender + '/' + hair.hairId + '.png';
        },

        getBeardPreviewUrl(beard) {
            if (!beard) return '';
            return BARBER_PREVIEW_CDN + 'beard/' + beard.beardId + '.png';
        },

        onPreviewImageError(event) {
            const img = event && event.target;
            if (!img) return;
            img.style.display = 'none';
            const fallback = img.nextElementSibling;
            if (fallback) {
                fallback.style.display = 'block';
                return;
            }
            const placeholder = document.createElement('div');
            placeholder.className = img.className.replace('barberShop-item-image', 'barberShop-item-fallback yk-text w-4 s-16');
            placeholder.textContent = '?';
            img.parentNode.insertBefore(placeholder, img.nextSibling);
        },

        isVariantActive(item, index) {
            if (item === null) return this.removedOverlay;
            switch (this.selectedTab) {
                case 1: return !this.removedOverlay && this.selectedBeard === index;
                case 2: return !this.removedOverlay && this.selectedChest === index;
                case 4: return !this.removedOverlay && this.selectedLips === index;
                case 5: return !this.removedOverlay && this.selectedEyeb === index;
                case 6: return !this.removedOverlay && this.selectedMakeup === index;
                case 7: return !this.removedOverlay && this.selectedBlush === index;
                case 8: return this.selectedHairTatto === index;
                case 3: return this.selectedEye === index;
                default: return false;
            }
        },

        getVariantItems() {
            switch (this.selectedTab) {
                case 1: return this.beardList;
                case 2: return this.chestList;
                case 3: return this.eyeList;
                case 4: return this.lipsList;
                case 5: return this.eyebList;
                case 6: return this.makeupList;
                case 7: return this.blushList;
                case 8: return this.hairTattoList;
                default: return [];
            }
        },

        selectVariant(item, index) {
            this.removedOverlay = false;
            switch (this.selectedTab) {
                case 1: this.selectBeard(index, this.selectedBeardColor); break;
                case 2: this.selectChest(index, this.selectedChestColor); break;
                case 3: this.selectEye(index); break;
                case 4: this.selectLips(index, this.selectedLipsColor); break;
                case 5: this.selectEyeb(index, this.selectedEyebColor); break;
                case 6: this.selectMakelup(index); break;
                case 7: this.selectBlush(index, this.selectedBlushColor); break;
                case 8: this.selectHairTatto(index); break;
            }
        },

        selectRemove() {
            this.removedOverlay = true;
            const opacity = this.selectedOpacity;
            switch (this.selectedTab) {
                case 1: mp.trigger("__client_barbershop_setHeadOverlayWithColor", 1, 255, opacity, 0, 0); break;
                case 2: mp.trigger("__client_barbershop_setHeadOverlayWithColor", 10, 255, opacity, 0, 0); break;
                case 4: mp.trigger("__client_barbershop_setHeadOverlay", 8, 255, opacity, 0); break;
                case 5: mp.trigger("__client_barbershop_setHeadOverlayWithColor", 2, 255, opacity, 0, 0); break;
                case 6: mp.trigger("__client_barbershop_setHeadOverlay", 4, 255, opacity, 0); break;
                case 7: mp.trigger("__client_barbershop_setHeadOverlay", 5, 255, opacity, 0); break;
            }
        },

        getCurrentPrice() {
            try {
                switch (this.selectedTab) {
                    case 0: return this.hairList[this.selectedHair].price;
                    case 1: return this.removedOverlay ? 0 : this.beardList[this.selectedBeard].price;
                    case 2: return this.removedOverlay ? 0 : this.chestList[this.selectedChest].price;
                    case 3: return this.eyeList[this.selectedEye].price;
                    case 4: return this.removedOverlay ? 0 : this.lipsList[this.selectedLips].price;
                    case 5: return this.removedOverlay ? 0 : this.eyebList[this.selectedEyeb].price;
                    case 6: return this.removedOverlay ? 0 : this.makeupList[this.selectedMakeup].price;
                    case 7: return this.removedOverlay ? 0 : this.blushList[this.selectedBlush].price;
                    case 8: return this.hairTattoList[this.selectedHairTatto].price;
                    case 9: return this.selectedBeardCustom ? this.selectedBeardCustom.price : 0;
                    default: return 0;
                }
            } catch (e) {
                return 0;
            }
        },

        buyCurrent(payType) {
            switch (this.selectedTab) {
                case 0: return this.buyHair(payType);
                case 1: return this.buyBeard(payType);
                case 2: return this.buyChest(payType);
                case 3: return this.buyEye(payType);
                case 4: return this.buyLips(payType);
                case 5: return this.buyEyeb(payType);
                case 6: return this.buyMakeup(payType);
                case 7: return this.buyBlush(payType);
                case 8: return this.buyHairTatto(payType);
                case 9: return this.buyBeardCustom(payType);
            }
        },

        initOpacitySlider() {
            if (!this.showOpacityPanel()) return;
            const input = this.$refs.opacitySlider;
            if (!input) return;

            input.value = this.selectedOpacity;

            const $input = window.jQuery ? window.jQuery(input) : null;
            if ($input && typeof $input.rangeslider === 'function') {
                if ($input.data('rangeslider')) {
                    $input.rangeslider('destroy');
                }
                $input.rangeslider({
                    polyfill: false,
                    onSlide: (pos, value) => {
                        shopBarberShopMenu.vue.selectedOpacity = value;
                        shopBarberShopMenu.vue.applyOpacity();
                    }
                });
                $input.rangeslider('update', true);
            }

            this.opacitySliderReady = true;
        },

        onOpacityInput(event) {
            const value = Number(event && event.target ? event.target.value : this.selectedOpacity) || 0;
            this.selectedOpacity = value;
            this.applyOpacity();
        },

        applyOpacity() {
            if (this.removedOverlay) return;
            switch (this.selectedTab) {
                case 1: this.updateBeard(this.selectedBeard, this.selectedBeardColor); break;
                case 2: this.updateChest(this.selectedChest, this.selectedChestColor); break;
                case 4: this.updateLips(this.selectedLips, this.selectedLipsColor); break;
                case 5: this.updateEyeb(this.selectedEyeb, this.selectedEyebColor); break;
                case 6: this.updateMakeup(this.selectedMakeup); break;
                case 7: this.updateBlush(this.selectedBlush, this.selectedBlushColor); break;
            }
        },

        async selectHair(a, b, c) {
            this.selectedHair = a;
            this.selectedHairColor = b;
            this.selectedHairColor2 = c;
            this.updateHair(this.selectedHair, this.selectedHairColor, this.selectedHairColor2);
        },

        updateHair(a, b, c) {
            if (!this.hairList.length) return;
            this.selectedHair = a;
            this.selectedHairColor = b;
            this.selectedHairColor2 = c;
            this.updateHairClient();
        },

        selectHairStyle(a) {
            if (this.selectedHairStyle + a >= this.selectedHairStyleMax) this.selectedHairStyle = 0;
            else if (this.selectedHairStyle + a < 0) this.selectedHairStyle = this.selectedHairStyleMax - 1;
            else this.selectedHairStyle += a;
            this.updateHairClient();
        },

        updateHairClient() {
            if (!this.hairList.length || !this.hairList[this.selectedHair]) return;
            mp.trigger("__client_barbershop_setHair", this.hairList[this.selectedHair].hairId, this.selectedHairStyle, this.hairColorList[this.selectedHairColor], this.hairColorList[this.selectedHairColor2]);
        },

        async buyHair(a) {
            try {
                const item = this.hairList[this.selectedHair];
                if (!item) return;
                const b = await barberBuyRemote([
                    'hair',
                    a,
                    item.id,
                    this.hairColorList[this.selectedHairColor],
                    this.hairColorList[this.selectedHairColor2],
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectBeard(a, b) {
            this.selectedBeard = a;
            this.selectedBeardColor = b;
            this.updateBeard(this.selectedBeard, this.selectedBeardColor);
        },

        updateBeard(a, b) {
            if (!this.beardList.length || !this.beardList[a]) return;
            this.selectedBeard = a;
            this.selectedBeardColor = b;
            mp.trigger("__client_barbershop_setHeadOverlayWithColor", 1, this.beardList[a].beardId, this.selectedOpacity, b, this.beardColorList[b]);
        },

        async buyBeard(a) {
            try {
                const item = this.beardList[this.selectedBeard];
                if (!item) return;
                const b = await barberBuyRemote([
                    'beard',
                    a,
                    item.id,
                    this.beardColorList[this.selectedBeardColor],
                    0,
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectBeardCustom(a, b) {
            this.selectedBeardCustom = a;
            this.selectedBeardCustomColor = b;
            mp.trigger("__client_barbershop_setCustomBeard", this.selectedBeardCustom.beardId, this.selectedBeardCustomColor);
        },

        async buyBeardCustom(a) {
            try {
                const b = await rpc.callServer("server_business_buy", ["beardс", a, this.selectedBeardCustom.id, this.selectedBeardCustomColor]);
                if (b) {
                    serverAPI.notifySuccess("Готово");
                    mp.trigger("__client_barbershop_saveCustomBeard", this.selectedBeardCustom.beardId, this.selectedBeardCustomColor);
                }
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectChest(a, b) {
            this.selectedChest = a;
            this.selectedChestColor = b;
            this.updateChest(this.selectedChest, this.selectedChestColor);
        },

        updateChest(a, b) {
            if (!this.chestList.length || !this.chestList[a]) return;
            this.selectedChest = a;
            this.selectedChestColor = b;
            mp.trigger("__client_barbershop_setHeadOverlayWithColor", 10, this.chestList[a].chestId, this.selectedOpacity, b, this.chestColorList[b]);
        },

        async buyChest(a) {
            try {
                const item = this.chestList[this.selectedChest];
                if (!item) return;
                const b = await barberBuyRemote([
                    'chest',
                    a,
                    item.id,
                    this.chestColorList[this.selectedChestColor],
                    0,
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectEye(a) {
            this.selectedEye = a;
            this.updateEye(this.selectedEye);
        },

        updateEye(a) {
            if (!this.eyeList.length || !this.eyeList[a]) return;
            this.selectedEye = a;
            mp.trigger("__client_barbershop_setEyeColor", this.eyeList[a].eId);
        },

        async buyEye(a) {
            try {
                const item = this.eyeList[this.selectedEye];
                if (!item) return;
                const b = await barberBuyRemote(['eye', a, item.id, 0, 0, this.selectedOpacity]);
                if (b) return;
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectMakelup(a) {
            this.selectedMakeup = a;
            this.updateMakeup(this.selectedMakeup);
        },

        updateMakeup(a) {
            if (!this.makeupList.length || !this.makeupList[a]) return;
            this.selectedMakeup = a;
            mp.trigger("__client_barbershop_setHeadOverlay", 4, this.makeupList[a].mId, this.selectedOpacity, 0);
        },

        async buyMakeup(a) {
            try {
                const item = this.makeupList[this.selectedMakeup];
                if (!item) return;
                const b = await barberBuyRemote(['makeup', a, item.id, 0, 0, this.selectedOpacity]);
                if (b) return;
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectLips(a, b) {
            this.selectedLips = a;
            this.selectedLipsColor = b;
            this.updateLips(this.selectedLips, this.selectedLipsColor);
        },

        updateLips(a, b) {
            if (!this.lipsList.length || !this.lipsList[a]) return;
            this.selectedLips = a;
            this.selectedLipsColor = b;
            mp.trigger("__client_barbershop_setHeadOverlay", 8, this.lipsList[a].lId, this.selectedOpacity, this.lipsColorList[b]);
        },

        async buyLips(a) {
            try {
                const item = this.lipsList[this.selectedLips];
                if (!item) return;
                const b = await barberBuyRemote([
                    'lips',
                    a,
                    item.id,
                    this.lipsColorList[this.selectedLipsColor],
                    0,
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectEyeb(a, b) {
            this.selectedEyeb = a;
            this.selectedEyebColor = b;
            this.updateEyeb(this.selectedEyeb, this.selectedEyebColor);
        },

        updateEyeb(a, b) {
            if (!this.eyebList.length || !this.eyebList[a]) return;
            this.selectedEyeb = a;
            this.selectedEyebColor = b;
            mp.trigger("__client_barbershop_setHeadOverlayWithColor", 2, this.eyebList[a].ebId, this.selectedOpacity, b, this.eyebColorList[b]);
        },

        async buyEyeb(a) {
            try {
                const item = this.eyebList[this.selectedEyeb];
                if (!item) return;
                const b = await barberBuyRemote([
                    'eyeb',
                    a,
                    item.id,
                    this.eyebColorList[this.selectedEyebColor],
                    0,
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectBlush(a, b) {
            this.selectedBlush = a;
            this.selectedBlushColor = b;
            this.updateBlush(this.selectedBlush, this.selectedBlushColor);
        },

        updateBlush(a, b) {
            if (!this.blushList.length || !this.blushList[a]) return;
            this.selectedBlush = a;
            this.selectedBlushColor = b;
            mp.trigger("__client_barbershop_setHeadOverlay", 5, this.blushList[a].bId, this.selectedOpacity, this.blushColorList[b]);
        },

        async buyBlush(a) {
            try {
                const item = this.blushList[this.selectedBlush];
                if (!item) return;
                const b = await barberBuyRemote([
                    'blush',
                    a,
                    item.id,
                    this.blushColorList[this.selectedBlushColor],
                    0,
                    this.selectedOpacity,
                ]);
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        selectHairTatto(a) {
            this.selectedHairTatto = a;
            mp.trigger("__client_barbershop_setHairTatto", this.hairTattoList[this.selectedHairTatto].collection, this.hairTattoList[this.selectedHairTatto].overlay);
        },

        async buyHairTatto(a) {
            try {
                const b = await rpc.callServer("server_business_buy", ["hairTatto", a, this.hairTattoList[this.selectedHairTatto].id]);
                if (b) {
                    mp.trigger("__client_barbershop_addHairTatto", this.hairTattoList[this.selectedHairTatto].collection, this.hairTattoList[this.selectedHairTatto].overlay);
                    serverAPI.notifySuccess("Готово");
                }
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        async removeHairTatto() {
            try {
                const a = await rpc.callServer("server_business_buy", ["removeHairTatto"]);
                if (a) {
                    mp.trigger("__client_barbershop_clearHairTatto");
                    serverAPI.notifySuccess("Готово");
                }
            } catch (a) {
                serverAPI.notifyError(a + "");
            }
        },

        mouseDown(a) {
            if (a.target !== document.body) return;
            this.shopMouseCounter = 0;
            this.shopStartRotate = true;
            this.shopMousePositionX = a.clientX;
            this.shopMousePositionY = a.clientY;
        },

        mouseUp() {
            this.shopStartRotate = false;
        },

        mouseMove(a) {
            if (!this.shopStartRotate) return;
            const b = a.clientX - this.shopMousePositionX;
            this.shopMouseCounter++;
            if (b !== 0) mp.trigger("__shopClotehs_rotatePlayer", b);
            this.shopMousePositionX = a.clientX;
            this.shopMousePositionY = a.clientY;
        },

        keyHandler(a) {
            if (a.which === 27) this.currentMenu.close();
        },

        formatMoney(a) {
            return serverAPI.currencyFormatSpace(a);
        }
    },

    load(a) {
        this.isMan = a.isMan;
        this.hairList = a.hairList.map(a => ({ id: a[0], name: a[1], hairId: a[2], price: a[3] }));
        this.hairTattoList = a.hairTattoList.map(a => ({ id: a[0], name: a[1], collection: a[2], overlay: a[3], price: a[4] }));
        this.beardList = a.beardList.map(a => ({ id: a[0], name: a[1], beardId: a[2], price: a[3] }));
        this.beardCustomList = a.beardCustomList.map(a => ({ id: a[0], name: a[1], beardId: a[2], price: a[3] }));
        this.chestList = a.chestList.map(a => ({ id: a[0], name: a[1], chestId: a[2], price: a[3] }));
        this.eyeList = a.eyeList.map(a => ({ id: a[0], name: a[1], eId: a[2], price: a[3] }));
        this.eyebList = a.eyebList.map(a => ({ id: a[0], name: a[1], ebId: a[2], price: a[3] }));
        this.lipsList = a.lipsList.map(a => ({ id: a[0], name: a[1], lId: a[2], price: a[3] }));
        this.makeupList = a.makeupList.map(a => ({ id: a[0], name: a[1], mId: a[2], price: a[3] }));
        this.blushList = a.blushList.map(a => ({ id: a[0], name: a[1], bId: a[2], price: a[3] }));
        this.selectedTab = -1;
        [0, 8, 5, 1, 9, 2, 3, 4, 6].some((tab) => {
            if (this.hasTab(tab)) {
                this.selectTab(tab);
                return true;
            }
            return false;
        });
        if (!this.loaded) {
            document.addEventListener("mousedown", this.mouseDown);
            document.addEventListener("mouseup", this.mouseUp);
            document.addEventListener("mousemove", this.mouseMove);
            document.addEventListener("keyup", this.keyHandler);
        }
    },

    close() {
        document.removeEventListener("mousedown", this.mouseDown);
        document.removeEventListener("mouseup", this.mouseUp);
        document.removeEventListener("mousemove", this.mouseMove);
        document.removeEventListener("keyup", this.keyHandler);
    },

    mounted() {}
});
