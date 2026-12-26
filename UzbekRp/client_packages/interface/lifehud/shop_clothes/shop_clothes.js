function triggerShopClient(event, value) {
  if (typeof mp !== "undefined" && typeof mp.trigger === "function") {
    mp.trigger(event, value);
    return;
  }
  if (typeof rpc !== "undefined" && typeof rpc.triggerClient === "function") {
    rpc.triggerClient(event, value);
  }
}

function applyShopClothesNames(names, colorNames) {
  if (!shopClothesMenu || !shopClothesMenu.vue) {
    window.__shopClothesPendingNames = names || {};
    window.__shopClothesPendingColorNames = colorNames || {};
    return;
  }

  const vm = shopClothesMenu.vue;
  vm.clothes.forEach((item) => {
    if (names[item.index]) item.name = names[item.index];
    if (colorNames && colorNames[item.index]) {
      item.colorNames = colorNames[item.index].slice();
    }
  });
  if (vm.selectedBodyPart !== -99) {
    vm.currentClothesList = vm.clothes.filter(
      (item) => item.bodyPart === vm.selectedBodyPart
    );
  }
  if (vm.selectedClothesObject) {
    if (names[vm.selectedClothesObject.index]) {
      vm.selectedClothesObject.name = names[vm.selectedClothesObject.index];
    }
    if (colorNames && colorNames[vm.selectedClothesObject.index]) {
      vm.selectedClothesObject.colorNames = colorNames[vm.selectedClothesObject.index].slice();
    }
  }
}

window.__shopClothesApplyNames = function (json, colorJson) {
  try {
    const names = typeof json === "string" ? JSON.parse(json) : json;
    const colorNames = typeof colorJson === "string" ? JSON.parse(colorJson) : colorJson;
    applyShopClothesNames(names || {}, colorNames || {});
  } catch (e) {}
};

const shopClothesMenu = new MenuManager("shop_clothes", {
  data: {
    сurrency: "",
    clothes: [],
    currentClothesList: [],
    searchForm: "",
    selectedBodyPart: -1,
    selectedClothes: -1,
    selectedColorIndex: -1,
    selectedClothesObject: null,
    lastSelectMap: [],
    isPlayerMan: true,
    isMaskShop: false,
    isCanBeUsed: false,
    shopStartRotate: false,
    shopMousePositionX: 0,
    shopMousePositionY: 0,
    shopMouseCounter: 0,
  },
  computed: {
    displayClothesList() {
      const q = (this.searchForm || "").trim().toLowerCase();
      if (!q) return this.currentClothesList;
      return this.currentClothesList.filter((item) =>
        (item.name || "").toLowerCase().includes(q)
      );
    },
    priceText() {
      const entry = (window.__shopClothesCatalog || [])[this.selectedClothes];
      const suffix = entry && entry.isDonate ? " DP" : "$";
      return (
        serverAPI.currencyFormatSpace(this.selectedClothesObject.price) +
        suffix
      );
    },
  },
  methods: {
    selectBodyPart(bodyPart) {
      if (!this.hasBodyPart(bodyPart)) return;

      if (this.selectedBodyPart !== -1) {
        this.lastSelectMap[this.selectedBodyPart] = [
          this.selectedClothes,
          this.selectedColorIndex,
        ];
      }

      this.isCanBeUsed = false;
      this.selectedBodyPart = bodyPart;
      this.searchForm = "";
      this.currentClothesList = this.clothes.filter(
        (item) => item.bodyPart === bodyPart
      );

      if (this.lastSelectMap[bodyPart]) {
        const savedIndex = this.lastSelectMap[bodyPart][0];
        this.selectedClothesObject = this.clothes.find(
          (item) => item.index === savedIndex
        );
        this.selectedClothes = savedIndex;
        this.selectedColorIndex = this.lastSelectMap[bodyPart][1];
      } else {
        this.selectedClothesObject = this.clothes.find(
          (item) => item.bodyPart === bodyPart
        );
        this.selectedClothes = this.selectedClothesObject.index;
        this.selectedColorIndex = 0;
      }

      triggerShopClient("__shopClotehs_cam", bodyPart);
      this.updateClient();
    },
    selectClothes(listIndex) {
      this.selectedClothesObject = this.displayClothesList[listIndex];
      this.selectedClothes = this.selectedClothesObject.index;
      this.selectedColorIndex = 0;
      this.isCanBeUsed = false;

      if (this.isPlayerMan) {
        if (this.selectedClothesObject.bodyPart === 11) {
          this.isCanBeUsed =
            [
              68, 69, 74, 75, 99, 100, 126, 127, 339, 184, 185, 187, 204, 188,
              189, 202, 205, 207, 206, 210, 211, 212, 217, 218, 251, 253, 229,
              230, 256, 261, 260, 347, 262, 263, 265, 267, 268, 279, 296, 297,
              301, 302, 303, 305, 306, 330, 331, 340, 344, 341, 352, 355, 360,
              362, 363, 364, 365, 372, 373, 374, 375, 402, 404, 409,
            ].indexOf(this.selectedClothesObject.topsIndex) !== -1;
        } else if (this.selectedClothesObject.bodyPart === 7) {
          this.isCanBeUsed =
            [158].indexOf(this.selectedClothesObject.accIndex) !== -1;
        } else if (this.selectedClothesObject.bodyPart === -0) {
          this.isCanBeUsed =
            [
              50, 68, 51, 69, 82, 67, 73, 74, 78, 79, 80, 81, 9, 10, 65, 66,
              135, 136, 76, 77, 109, 110, 130, 131, 139, 140, 142, 143, 44, 45,
              153, 160, 169,
            ].indexOf(this.selectedClothesObject.hatIndex) !== -1;
        }
      } else if (this.selectedClothesObject.bodyPart === 11) {
        this.isCanBeUsed =
          [
            62, 63, 90, 91, 120, 121, 354, 186, 187, 206, 189, 190, 191, 205,
            202, 207, 204, 227, 228, 239, 240, 259, 261, 271, 272, 269, 365,
            265, 270, 274, 275, 292, 293, 305, 306, 307, 308, 312, 313, 314,
            316, 317, 339, 340, 345, 346, 355, 356, 362, 363, 371, 374, 380,
            384, 385, 386, 387, 390, 392, 391, 393, 398, 399, 401, 400, 428,
            435,
          ].indexOf(this.selectedClothesObject.topsIndex) !== -1;
      } else if (this.selectedClothesObject.bodyPart === -0) {
        this.isCanBeUsed =
          [
            50, 68, 51, 69, 81, 66, 72, 73, 77, 78, 79, 80, 64, 65, 134, 135,
            75, 76, 108, 109, 129, 130, 138, 139, 141, 142, 150, 43, 44, 155,
            171,
          ].indexOf(this.selectedClothesObject.hatIndex) !== -1;
      }

      this.updateClient();
    },
    selectColor(colorIndex) {
      this.selectedColorIndex = colorIndex;
      this.updateClientColor();
    },
    getColorLabel(colorIndex) {
      if (!this.selectedClothesObject) return "Вариант " + (colorIndex + 1);
      const labels = this.selectedClothesObject.colorNames;
      if (Array.isArray(labels) && labels[colorIndex] && String(labels[colorIndex]).trim()) {
        return labels[colorIndex];
      }
      return "Вариант " + (colorIndex + 1);
    },
    hasBodyPart(bodyPart) {
      return this.clothes.find((item) => item.bodyPart === bodyPart) != null;
    },
    updateClient() {
      this.updateClientColor();
    },
    updateClientColor() {
      const entry = (window.__shopClothesCatalog || [])[this.selectedClothes];
      if (!entry) return;
      triggerShopClient("__shopClothes_preview", JSON.stringify({
        entry: entry,
        colorIndex: this.selectedColorIndex,
      }));
    },
    async buyClothes(payType) {
      const entry = (window.__shopClothesCatalog || [])[this.selectedClothes];
      if (!entry) return;
      const textures = entry.textures || [0];
      const texture = textures[this.selectedColorIndex] != null
        ? textures[this.selectedColorIndex]
        : (textures[0] || 0);
      triggerShopClient("__shopClothes_buy", JSON.stringify({
        payType: payType,
        dictionary: entry.dictionary,
        id: entry.id,
        texture: texture,
        isDonate: !!entry.isDonate,
      }));
    },
    isClothesUiTarget(target) {
      if (!target || !target.closest) return false;
      return !!target.closest(
        "#shop_clothes .yk-shadow-block-right, #shop_clothes .yk-btn, #shop_clothes .yk-btn-circle, #shop_clothes .yk-shadow-block-item, #shop_clothes .yk-input-block, #shop_clothes input, #shop_clothes button, #shop_clothes .list-mt-10"
      );
    },
    mouseDown(event) {
      if (event.button !== 0) return;
      if (this.isClothesUiTarget(event.target)) return;
      this.shopMouseCounter = 0;
      this.shopStartRotate = true;
      this.shopMousePositionX = event.clientX;
      this.shopMousePositionY = event.clientY;
    },
    mouseUp() {
      this.shopStartRotate = false;
    },
    mouseMove(event) {
      if (!this.shopStartRotate) return;
      const delta = event.clientX - this.shopMousePositionX;
      this.shopMouseCounter++;
      if (delta !== 0) triggerShopClient("__shopClotehs_rotatePlayer", delta);
      this.shopMousePositionX = event.clientX;
      this.shopMousePositionY = event.clientY;
    },
    keyHandler(event) {
      if (event.which === 27) this.currentMenu.close();
    },
  },
  load(payload) {
    if (payload && !Array.isArray(payload.list) && typeof window.buildClothesShopPayload === "function") {
      try {
        payload = window.buildClothesShopPayload(
          payload.gender,
          payload.menuList,
          payload.priceList,
          payload.priceType
        );
      } catch (e) {
        payload = payload || {};
      }
    }
    payload = payload || {};
    this.searchForm = "";
    this.сurrency = payload.сurrency === "" ? "$" : payload.сurrency;
    this.isPlayerMan = payload.isMan;
    this.isMaskShop = false;
    this.clothes = [];
    this.currentClothesList = [];
    this.lastSelectMap = [];
    this.selectedBodyPart = -99;
    this.selectedClothes = -1;
    this.selectedColorIndex = -1;
    this.selectedClothesObject = null;
    this.isCanBeUsed = false;

    window.__shopClothesCatalog = payload.catalog || [];
    triggerShopClient("__shopClothes_setCatalog", JSON.stringify(payload.catalog || []));

    const sourceList = Array.isArray(payload.list) ? payload.list : [];
    for (const entry of sourceList) {
      if (!entry || !Array.isArray(entry.clothes)) continue;
      const parts = Array.isArray(entry.clothes[3]) ? entry.clothes[3] : [];
      const textures = Array.isArray(entry.clothes[2]) && entry.clothes[2].length ? entry.clothes[2] : [0];
      const tops = parts.find((part) => part[0] === 11);
      const acc = parts.find((part) => part[0] === 7);
      const hat = parts.find((part) => part[0] === -0);
      this.clothes.push({
        index: entry.i,
        price: entry.price,
        bodyPart: entry.clothes[0],
        colorsCount: textures.length,
        name: entry.clothes[4] || ("Одежда #" + entry.i),
        colorNames: [],
        topsIndex: tops ? tops[1] : -1,
        accIndex: acc ? acc[1] : -1,
        hatIndex: hat ? hat[1] : -1,
      });
    }
    this.isMaskShop = this.clothes.length > 0 && this.clothes.every((item) => item.bodyPart === 1);

    if (window.__shopClothesPendingNames) {
      applyShopClothesNames(
        window.__shopClothesPendingNames,
        window.__shopClothesPendingColorNames || {}
      );
      window.__shopClothesPendingNames = null;
      window.__shopClothesPendingColorNames = null;
    }

    const menu = this;
    setTimeout(function () {
      const preferred = [11, 1, 5, 8, 4, 6, 0, 7, -6, -1, 3, -2, -7];
      let firstBodyPart = -1;
      for (let i = 0; i < preferred.length; i++) {
        if (menu.hasBodyPart(preferred[i])) {
          firstBodyPart = preferred[i];
          break;
        }
      }
      if (firstBodyPart === -1 && menu.clothes[0]) {
        firstBodyPart = menu.clothes[0].bodyPart;
      }
      if (firstBodyPart !== -1 && menu.hasBodyPart(firstBodyPart)) {
        menu.selectBodyPart(firstBodyPart);
      } else {
        triggerShopClient("__shopClotehs_cam", 11);
      }
    }, 50);

    if (!this.loaded) {
      this._onClothesMouseDown = this.mouseDown.bind(this);
      this._onClothesMouseUp = this.mouseUp.bind(this);
      this._onClothesMouseMove = this.mouseMove.bind(this);
      this._onClothesKeyUp = this.keyHandler.bind(this);
      document.addEventListener("mousedown", this._onClothesMouseDown);
      document.addEventListener("mouseup", this._onClothesMouseUp);
      document.addEventListener("mousemove", this._onClothesMouseMove);
      document.addEventListener("keyup", this._onClothesKeyUp);
    }
  },
  close() {
    if (this._onClothesMouseDown) {
      document.removeEventListener("mousedown", this._onClothesMouseDown);
      document.removeEventListener("mouseup", this._onClothesMouseUp);
      document.removeEventListener("mousemove", this._onClothesMouseMove);
      document.removeEventListener("keyup", this._onClothesKeyUp);
    }
  },
  mounted() {},
});
