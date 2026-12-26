(function () {
  const WHEEL_SIZE_X = 1000;
  const WHEEL_SIZE_Y = 1000;
  const WHEEL_RADIUS = 250;
  const WHEEL_SPREADER_RADIUS = 167;
  const WHEEL_SUBMENU_RADIUS = 357;
  const WHEEL_DONUT_SIZE = 0.6;
  const WHEEL_SUBMENU_DONUT_SIZE = 0.7;
  const WHEEL_NAV_ANGLE = 270;

  let isOpen = false;
  let menuObject = null;
  let lastSubMenu = null;

  function setStatus(title, desc) {
    document.getElementById("playerTargetMenuHeader").textContent = title || "";
    document.getElementById("playerTargetMenuDesc").textContent = desc || "";
  }

  function iconPath(name) {
    return "imgsrc:" + window.GMenuConfig.iconPath + name;
  }

  function resetStatusIfNotHover() {
    setTimeout(() => {
      if (!document.querySelector("#playerTargetMenuBlock svg path:hover")) {
        setStatus("Закрыть меню", "");
      }
    }, 0);
  }

  function closeTargetMenu() {
    isOpen = false;
    if (menuObject) {
      menuObject.removeWheel();
      menuObject = null;
    }
    if (lastSubMenu) {
      lastSubMenu.removeWheel();
      lastSubMenu = null;
    }
    document.getElementById("playerTargetMenuBackground").style.display = "none";
  }

  function finishMenuAction() {
    if (typeof window.closeGMenu === "function") {
      window.closeGMenu();
      return;
    }
    closeTargetMenu();
  }

  function invokeMenuClick(onClick) {
    if (!onClick) return;
    if (typeof onClick === "function") {
      onClick(window.GMenuContext);
    }
  }

  function openTargetMenu(items) {
    closeTargetMenu();
    if (!items || !items.length) {
      setStatus("Нет пунктов", "Проверь параметры справа");
      return;
    }
    isOpen = true;

    menuObject = new wheelnav("playerTargetMenu", null, WHEEL_SIZE_X, WHEEL_SIZE_Y);
    menuObject.wheelRadius = WHEEL_RADIUS;
    menuObject.navAngle = WHEEL_NAV_ANGLE;
    menuObject.animatetime = 0;
    menuObject.clickModeRotate = false;
    menuObject.selectedNavItemIndex = null;
    menuObject.sliceTransformFunction = sliceTransform().CustomTitleTransform;
    menuObject.sliceTransformCustom = new sliceTransformCustomization();
    menuObject.sliceTransformCustom.scaleString = "s1.98";
    menuObject.spreaderEnable = true;
    menuObject.spreaderRadius = WHEEL_SPREADER_RADIUS;
    menuObject.spreaderInTitle = "";
    menuObject.spreaderOutTitle = "";
    menuObject.spreaderPathInAttr = { fill: "rgba(14, 18, 28, 0)", "stroke-width": 0 };
    menuObject.spreaderPathOutAttr = { fill: "rgba(14, 18, 28, 0)", "stroke-width": 0 };
    menuObject.slicePathAttr = { fill: "rgb(7, 22, 45)", "fill-opacity": 0, "stroke-width": 0 };
    menuObject.sliceHoverAttr = { fill: "90-#FF5C00-#FFC702", "fill-opacity": 1, "stroke-width": 0 };
    menuObject.sliceSelectedAttr = { fill: "90-#FF5C00-#FFC702", "fill-opacity": 1, "stroke-width": 0 };
    menuObject.titleAttr = { fill: "#FFF" };
    menuObject.titleSelectedAttr = { fill: "#FFF" };
    menuObject.titleHoverAttr = { fill: "#FFF" };
    menuObject.slicePathFunction = slicePath().DonutSlice;
    menuObject.slicePathCustom = slicePath().DonutSliceCustomization();
    menuObject.slicePathCustom.minRadiusPercent = WHEEL_DONUT_SIZE;
    menuObject.slicePathCustom.maxRadiusPercent = 1;
    menuObject.sliceSelectedPathFunction = slicePath().DonutSlice;
    menuObject.sliceSelectedPathCustom = slicePath().DonutSliceCustomization();
    menuObject.sliceSelectedPathCustom.minRadiusPercent = WHEEL_DONUT_SIZE;
    menuObject.sliceSelectedPathCustom.maxRadiusPercent = 1;
    menuObject.initWheel(items.map((item) => iconPath(item.ico)));
    menuObject.createWheel();

    let i = 0;
    for (const menuItem of items) {
      const rootItem = menuObject.navItems[i];
      let rootHovered = false;

      rootItem.navItem[0].node.onmouseover = () => {
        rootHovered = true;
        setTimeout(() => setStatus(menuItem.title, menuItem.desc || ""), 1);

        if (!menuItem.subItems) {
          rootItem.navItem[0].node.onmouseout = () => {
            rootHovered = false;
            resetStatusIfNotHover();
          };
          return;
        }

        if (lastSubMenu && lastSubMenu.__navItem === rootItem) return;
        if (lastSubMenu) lastSubMenu.removeWheel();

        const sub = new wheelnav("playerTargetMenuSub", null, WHEEL_SIZE_X, WHEEL_SIZE_Y);
        sub.animatetime = 0;
        sub.clickModeRotate = false;
        sub.selectedNavItemIndex = null;
        sub.sliceTransformFunction = sliceTransform().CustomTitleTransform;
        sub.sliceTransformCustom = new sliceTransformCustomization();
        sub.sliceTransformCustom.scaleString = "s1.98";
        sub.slicePathFunction = slicePath().DonutSlice;
        sub.slicePathCustom = slicePath().DonutSliceCustomization();
        sub.slicePathCustom.minRadiusPercent = WHEEL_SUBMENU_DONUT_SIZE;
        sub.slicePathCustom.maxRadiusPercent = 1;
        sub.sliceSelectedPathFunction = slicePath().DonutSlice;
        sub.sliceSelectedPathCustom = slicePath().DonutSliceCustomization();
        sub.sliceSelectedPathCustom.minRadiusPercent = WHEEL_SUBMENU_DONUT_SIZE;
        sub.sliceSelectedPathCustom.maxRadiusPercent = 1;
        sub.slicePathAttr = { fill: "#122542", "fill-opacity": 0.8, "stroke-width": 0 };
        sub.sliceHoverAttr = { fill: "#264279", "fill-opacity": 0.8, "stroke-width": 0 };
        sub.sliceSelectedAttr = { fill: "#264279", "fill-opacity": 0.8, "stroke-width": 0 };

        let subTitles = menuItem.subItems.map((subItem) => iconPath(subItem.ico));
        sub.navAngle =
          menuItem.subItems.length % 2 === 0
            ? WHEEL_NAV_ANGLE +
              (360 / items.length) * rootItem.wheelItemIndex -
              360 / (2 * items.length) / 2 -
              (360 / (2 * items.length)) * ((menuItem.subItems.length - 2) / 2)
            : WHEEL_NAV_ANGLE +
              (360 / items.length) * rootItem.wheelItemIndex -
              (360 / (2 * items.length)) * Math.floor(menuItem.subItems.length / 2);
        sub.wheelRadius = WHEEL_SUBMENU_RADIUS;

        for (let pad = 0; pad < 2 * items.length - menuItem.subItems.length; pad++) subTitles.push(null);
        sub.initWheel(subTitles);
        sub.createWheel();

        let subHovered = false;
        let k = 0;
        for (const subItem of menuItem.subItems) {
          const subNavItem = sub.navItems[k];
          subNavItem.navItem[0].node.onmouseover = () => {
            subHovered = true;
            setStatus(menuItem.title, subItem.desc);
          };
          subNavItem.navItem[0].node.onmouseout = () => {
            subHovered = false;
            setTimeout(() => {
              if (!subHovered && !rootHovered) {
                if (lastSubMenu === sub) lastSubMenu = null;
                sub.removeWheel();
              }
              resetStatusIfNotHover();
            }, 0);
          };
          if (subItem.onClick) {
            subNavItem.navigateFunction = () => {
              invokeMenuClick(subItem.onClick);
              finishMenuAction();
            };
          }
          k++;
        }

        lastSubMenu = sub;
        lastSubMenu.__navItem = rootItem;
        rootItem.navItem[0].node.onmouseout = () => {
          rootHovered = false;
          setTimeout(() => {
            if (!subHovered && !rootHovered) {
              if (lastSubMenu === sub) lastSubMenu = null;
              sub.removeWheel();
            }
            resetStatusIfNotHover();
          }, 0);
        };
      };

      if (menuItem.onClick) {
        rootItem.navigateFunction = () => {
          invokeMenuClick(menuItem.onClick);
          finishMenuAction();
        };
      }
      i++;
    }

    const spreader = document.getElementById("wheelnav-playerTargetMenu-spreader");
    const spreaderTitle = document.getElementById("wheelnav-playerTargetMenu-spreadertitle");
    if (spreader) spreader.onmousedown = () => finishMenuAction();
    if (spreaderTitle) spreaderTitle.onmousedown = () => finishMenuAction();

    document.getElementById("playerTargetMenuBackground").style.display = "block";
    setStatus("Закрыть меню", "");
  }

  window.openGMenu = function (ctx) {
    if (ctx) window.applyGMenuContext(ctx);
    openTargetMenu(window.buildGMenu(window.GMenuContext));
  };

  window.closeGMenu = closeTargetMenu;
})();
