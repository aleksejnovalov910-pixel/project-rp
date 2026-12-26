// 5VITO GTA5RP Application Script
document.addEventListener('DOMContentLoaded', () => {

    // --- MOCK DATABASE ---
    let catalogData = [];

    window.__setCatalogData = function (rows) {
        catalogData = Array.isArray(rows) ? rows : [];
        try {
            if (typeof filterCatalog === 'function') filterCatalog();
            else if (typeof renderGrid === 'function') renderGrid(document.getElementById('itemsGrid'), catalogData);
        } catch (e) {}
    };

    // --- DARKVITO (unused in this shell; DarkVito opens separately) ---
    let darkvitoData = [];

    let isDarkVito = false;
    let currentCategory = 'items';
    let currentSubcategory = 'useful';
    let activeItem = null;
    let favoritesList = [];
    let viewedHistory = [];
    let playerMe = { name: '', uuid: 0, sim: '' };
    window.__vitoSetMe = function (profile) {
        if (profile) playerMe = profile;
    };

    // DOM Elements
    const vitoHeader = document.getElementById('vitoHeader');
    const viewContainer = document.getElementById('viewContainer');
    const breadcrumbs = document.getElementById('breadcrumbs');
    const btnBack = document.getElementById('btnBack');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const itemsGrid = document.getElementById('itemsGrid');
    
    const headerDefaultActions = document.getElementById('headerDefaultActions');
    const headerDetailActions = document.getElementById('headerDetailActions');

    // Navigation buttons in sidebar
    const navMyAds = document.getElementById('navMyAds');
    const navFavorites = document.getElementById('navFavorites');
    const navDealsHistory = document.getElementById('navDealsHistory');
    const navViewsHistory = document.getElementById('navViewsHistory');

    // Views
    const viewCatalog = document.getElementById('viewCatalog');
    const viewItemDetail = document.getElementById('viewItemDetail');
    const viewCreationWizard = document.getElementById('viewCreationWizard');
    const viewSellerListings = document.getElementById('viewSellerListings');
    const viewDealsHistory = document.getElementById('viewDealsHistory');
    const viewViewsHistory = document.getElementById('viewViewsHistory');

    // --- RENDER CATALOG ---
    function renderGrid(container, items) {
        container.innerHTML = '';
        if (!items || items.length === 0) {
            container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #ffffff; font-weight: 600;">Нет объявлений для отображения.</div>';
            return;
        }

        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'item-card';
            card.innerHTML = `
                <div class="card-top-link">↗</div>
                <div class="card-img-wrapper">
                    <img src="${item.img}" alt="${item.title}" />
                </div>
                <div class="card-details">
                    <div class="card-title">${item.title}</div>
                    <div class="card-price-row">
                        <span class="card-price-symbol">$</span>
                        <span class="card-price">${item.price.toLocaleString('ru-RU')} $</span>
                        <span class="card-price-desc">${item.unitDesc}</span>
                    </div>
                    <div class="card-subtext">${item.subText}</div>
                    <div class="card-footer">
                        <span class="card-meta-left">${item.expires}</span>
                        <div class="card-meta-right">
                            <span class="meta-icon-item">👁 ${item.views}</span>
                            <span class="meta-icon-item">♡ ${item.likes}</span>
                        </div>
                    </div>
                </div>
            `;

            card.addEventListener('click', () => openItemDetail(item));
            container.appendChild(card);
        });
    }

    function filterCatalog() {
        const sourceData = isDarkVito ? darkvitoData : catalogData;
        const filtered = sourceData.filter(item => {
            if (currentCategory && item.category !== currentCategory) return false;
            if (currentSubcategory && item.subcategory && item.subcategory !== currentSubcategory) return false;
            return true;
        });
        renderGrid(itemsGrid, filtered);
    }

    function checkDarkVitoMode() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('mode') === 'darkvito' || window.location.hash === '#darkvito') {
            isDarkVito = true;
            document.body.classList.add('darkvito-mode');
            const logoH1 = document.querySelector('.vito-logo h1');
            if (logoH1) logoH1.textContent = 'DARKVITO';

            const normalCats = document.querySelector('.categories-nav:not(.darkvito-categories)');
            const darkCats = document.getElementById('darkvitoCategories');
            const mapOverlay = document.getElementById('sidebarMapOverlay');

            if (normalCats) normalCats.style.display = 'none';
            if (darkCats) darkCats.style.display = 'flex';
            if (mapOverlay) mapOverlay.style.display = 'block';

            currentCategory = 'armor';
            currentSubcategory = '';
            breadcrumbs.textContent = '■ Главная / Броня';
            filterCatalog();
        }
    }

    // --- SWITCH VIEW ---
    function switchView(viewName, theme = 'theme-brown') {
        document.querySelectorAll('.view-panel').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

        vitoHeader.className = `vito-header ${theme}`;
        viewContainer.className = `vito-view-container ${theme}`;

        if (viewName === 'viewCatalog') {
            viewCatalog.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.add('hidden');
            updateBreadcrumbs();
            filterCatalog();
        } else if (viewName === 'viewMyAds') {
            viewSellerListings.classList.add('active');
            navMyAds.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            breadcrumbs.textContent = '■ Главная / Мои объявления';
            const myName = (playerMe && playerMe.name) || '';
            const myId = (playerMe && playerMe.uuid) ? String(playerMe.uuid) : '';
            if (typeof window.__vitoApi !== 'undefined' && window.__vitoApi.refreshMyAds) {
                window.__vitoApi.refreshMyAds();
            } else {
                openSellerListings(myName || 'Вы', myId);
            }
        } else if (viewName === 'viewFavorites') {
            viewCatalog.classList.add('active');
            navFavorites.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            breadcrumbs.textContent = '■ Главная / Избранное';
            const favItems = catalogData.filter(i => favoritesList.includes(i.id));
            renderGrid(itemsGrid, favItems);
        } else if (viewName === 'viewDealsHistory') {
            viewDealsHistory.classList.add('active');
            navDealsHistory.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            breadcrumbs.textContent = '■ Главная / История сделок';
            renderDeals();
        } else if (viewName === 'viewViewsHistory') {
            viewViewsHistory.classList.add('active');
            navViewsHistory.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            breadcrumbs.textContent = '■ Главная / История просмотров';
            renderGrid(document.getElementById('viewsHistoryGrid'), viewedHistory);
        } else if (viewName === 'viewItemDetail') {
            viewItemDetail.classList.add('active');
            headerDefaultActions.classList.add('hidden');
            headerDetailActions.classList.remove('hidden');
            btnBack.classList.remove('hidden');
        } else if (viewName === 'viewCreationWizard') {
            viewCreationWizard.classList.add('active');
            headerDefaultActions.classList.add('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            breadcrumbs.textContent = '■ Главная / Создание объявления';
            vitoHeader.className = 'vito-header theme-gray';
            viewContainer.className = 'vito-view-container theme-gray';
        } else if (viewName === 'viewUserListings') {
            viewSellerListings.classList.add('active');
            headerDefaultActions.classList.remove('hidden');
            headerDetailActions.classList.add('hidden');
            btnBack.classList.remove('hidden');
            vitoHeader.className = 'vito-header theme-pink';
            viewContainer.className = 'vito-view-container theme-pink';
        }
    }

    function updateBreadcrumbs() {
        const catMap = {
            'items': 'Предметы',
            'clothes': 'Одежда и аксессуары',
            'bags': 'Сумки и рюкзаки',
            'transport': 'Транспорт',
            'apartments': 'Квартиры',
            'houses': 'Дома',
            'businesses': 'Бизнесы',
            'services': 'Услуги',
            'dash': 'DASH'
        };
        const subMap = {
            'useful': 'Полезное',
            'fishing': 'Рыбалка',
            'tuning': 'Тюнинг',
            'toys': 'Игрушки',
            'skins': 'Скины',
            'pets': 'Питомцы'
        };

        let txt = `■ Главная / ${catMap[currentCategory] || 'Предметы'}`;
        if (currentSubcategory && subMap[currentSubcategory]) {
            txt += ` / ${subMap[currentSubcategory]}`;
        }
        breadcrumbs.textContent = txt;
    }

    // --- SIDEBAR TOP BUTTON CLICKS ---
    navMyAds.addEventListener('click', () => switchView('viewMyAds', 'theme-pink'));
    navFavorites.addEventListener('click', () => switchView('viewFavorites', 'theme-brown'));
    navDealsHistory.addEventListener('click', () => switchView('viewDealsHistory', 'theme-brown'));
    navViewsHistory.addEventListener('click', () => switchView('viewViewsHistory', 'theme-brown'));

    // --- ITEM DETAIL PAGE ---
    function openItemDetail(item) {
        activeItem = item;
        window.__vitoActiveItem = item;
        item.views++;

        if (!viewedHistory.some(i => i.id === item.id)) {
            viewedHistory.push(item);
        }

        const theme = item.category === 'clothes' ? 'theme-pink' : 'theme-brown';
        switchView('viewItemDetail', theme);

        document.getElementById('detailAdId').textContent = `■ Объявление #${item.id} от ${item.seller}[${item.passportId}]`;
        document.getElementById('detailViews').textContent = item.views;
        document.getElementById('detailLikes').textContent = item.likes;
        document.getElementById('detailTimeRange').textContent = item.expires;
        document.getElementById('detailImg').src = item.img;
        document.getElementById('detailTitle').textContent = item.title;
        document.getElementById('detailPrice').textContent = `${item.price.toLocaleString('ru-RU')} $`;
        document.getElementById('detailPriceLabel').textContent = item.unitDesc;
        document.getElementById('detailSubTitle').textContent = item.subText;

        breadcrumbs.textContent = `■ Главная / ${item.title}`;

        const detailHeartBtn = document.getElementById('detailHeartBtn');
        if (favoritesList.includes(item.id)) {
            detailHeartBtn.classList.add('active');
            detailHeartBtn.textContent = '♥';
        } else {
            detailHeartBtn.classList.remove('active');
            detailHeartBtn.textContent = '♡';
        }

        const bidInput = document.getElementById('bidInput');
        const currencySymbol = document.getElementById('currencySymbol');
        const btnMainBuyBid = document.getElementById('btnMainBuyBid');
        const detailGavel = document.getElementById('detailGavel');

        if (item.priceType === 'auction') {
            bidInput.classList.remove('hidden');
            currencySymbol.classList.remove('hidden');
            btnMainBuyBid.textContent = 'Сделать ставку';
            detailGavel.classList.remove('hidden');
        } else {
            bidInput.classList.add('hidden');
            currencySymbol.classList.add('hidden');
            btnMainBuyBid.textContent = `Купить за ${item.price.toLocaleString('ru-RU')} $`;
            detailGavel.classList.add('hidden');
        }

        renderBidsHistory(item);
        renderMarketChart(item.history);
    }

    document.getElementById('detailHeartBtn').addEventListener('click', () => {
        if (!activeItem) return;
        const idx = favoritesList.indexOf(activeItem.id);
        if (idx > -1) {
            favoritesList.splice(idx, 1);
            activeItem.likes = Math.max(0, activeItem.likes - 1);
            showToast('Удалено из Избранного');
        } else {
            favoritesList.push(activeItem.id);
            activeItem.likes++;
            showToast('Добавлено в Избранное');
        }
        openItemDetail(activeItem);
    });

    function renderBidsHistory(item) {
        const bidsList = document.getElementById('bidsList');
        bidsList.innerHTML = '';
        if (item.bids && item.bids.length > 0) {
            item.bids.forEach(b => {
                const row = document.createElement('div');
                row.className = 'bid-row';
                row.innerHTML = `<span class="bider-name">${b.name}</span><span class="bid-amount">${b.amount.toLocaleString('ru-RU')} $</span>`;
                bidsList.appendChild(row);
            });
        } else {
            bidsList.innerHTML = '<div style="padding: 10px; color: #666; font-size: 11px;">Ставок пока нет.</div>';
        }
    }

    // --- MARKET CHART RENDER ---
    function renderMarketChart(historyData) {
        const canvas = document.getElementById('marketChartCanvas');
        const chartNoData = document.getElementById('chartNoData');
        const ctx = canvas.getContext('2d');

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!historyData || historyData.length === 0) {
            chartNoData.classList.remove('hidden');
            return;
        }

        chartNoData.classList.add('hidden');

        ctx.strokeStyle = '#dddddd';
        ctx.lineWidth = 1;
        for (let y = 20; y < canvas.height; y += 35) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        const minVal = Math.min(...historyData) * 0.9;
        const maxVal = Math.max(...historyData) * 1.1;
        const range = maxVal - minVal || 1;

        const points = historyData.map((val, idx) => {
            const x = (idx / (historyData.length - 1 || 1)) * (canvas.width - 40) + 20;
            const y = canvas.height - 20 - ((val - minVal) / range) * (canvas.height - 40);
            return { x, y, val };
        });

        ctx.fillStyle = 'rgba(100, 149, 237, 0.25)';
        ctx.beginPath();
        ctx.moveTo(points[0].x, canvas.height - 10);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, canvas.height - 10);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        points.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
    }

    function renderStep2Chart() {
        const canvas = document.getElementById('step2ChartCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const data = [14000, 18000, 24000, 30000, 50000];
        const minVal = 10000;
        const maxVal = 55000;
        const range = maxVal - minVal;

        const points = data.map((val, idx) => {
            const x = (idx / (data.length - 1)) * (canvas.width - 30) + 15;
            const y = canvas.height - 15 - ((val - minVal) / range) * (canvas.height - 30);
            return { x, y };
        });

        ctx.fillStyle = 'rgba(100, 149, 237, 0.25)';
        ctx.beginPath();
        ctx.moveTo(points[0].x, canvas.height - 10);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, canvas.height - 10);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        points.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
    }

    // --- SELLER LISTINGS PAGE ---
    function openSellerListings(sellerName, passportId) {
        switchView('viewUserListings', 'theme-pink');
        const titleEl = document.getElementById('userListingsTitle');
        titleEl.textContent = `■ Объявления от ${sellerName}`;

        const sellerItems = catalogData.filter(i => i.passportId === passportId || i.seller === sellerName);
        renderGrid(document.getElementById('userItemsGrid'), sellerItems);

        if (window.__vitoApi && typeof window.__vitoApi.call === 'function') {
            window.__vitoApi.call('server_vito_sellerstats', [sellerName]).then(stats => {
                if (stats) titleEl.textContent = `■ Объявления от ${sellerName} (продаж за месяц - ${Number(stats.sold30) || 0})`;
            }).catch(() => {});
        }
    }

    // --- DEALS HISTORY (live from server) ---
    function renderDeals() {
        const body = document.getElementById('dealsTableBody');
        if (!body) return;
        body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#999;">Загрузка...</td></tr>';
        if (!window.__vitoApi || typeof window.__vitoApi.call !== 'function') {
            body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#999;">Сделок пока нет</td></tr>';
            return;
        }
        window.__vitoApi.call('server_vito_deals', []).then(rows => {
            body.innerHTML = '';
            (Array.isArray(rows) ? rows : []).forEach(d => {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${d.date || ''}</td>` +
                    `<td>${d.title || ''}</td>` +
                    `<td>${d.type || ''}</td>` +
                    `<td>${Number(d.price || 0).toLocaleString('ru-RU')} $</td>` +
                    `<td>${d.partner || ''}</td>` +
                    `<td><span class="badge-success">Завершено</span></td>`;
                body.appendChild(tr);
            });
            if (!body.children.length) {
                body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#999;">Сделок пока нет</td></tr>';
            }
        }).catch(() => {
            body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#999;">Не удалось загрузить историю</td></tr>';
        });
    }

    // --- SEARCH CONTROLS ---
    function handleSearch() {
        const query = searchInput.value.trim();
        if (!query) return;

        if (query.startsWith('@')) {
            const passId = query.substring(1);
            const sellerItems = catalogData.filter(i => String(i.passportId) === passId || String(i.seller) === passId);
            if (sellerItems.length) openSellerListings(sellerItems[0].seller, passId);
            else showToast('Продавец не найден');
        } else {
            const filtered = catalogData.filter(i => 
                i.title.toLowerCase().includes(query.toLowerCase()) || 
                i.description.toLowerCase().includes(query.toLowerCase())
            );
            switchView('viewCatalog');
            renderGrid(itemsGrid, filtered);
        }
    }

    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') handleSearch();
    });

    // --- CREATION WIZARD STEPS ---
    const btnNewAd = document.getElementById('btnNewAd');
    const wizHeader1 = document.getElementById('wizHeader1');
    const wizHeader2 = document.getElementById('wizHeader2');
    const wizHeader3 = document.getElementById('wizHeader3');
    const wizBody1 = document.getElementById('wizBody1');
    const wizBody2 = document.getElementById('wizBody2');
    const wizBody3 = document.getElementById('wizBody3');

    btnNewAd.addEventListener('click', () => {
        showWizardStep(1);
        switchView('viewCreationWizard');
    });

    function showWizardStep(step) {
        wizBody1.classList.add('hidden');
        wizBody2.classList.add('hidden');
        wizBody3.classList.add('hidden');

        if (step === 1) {
            wizBody1.classList.remove('hidden');
        } else if (step === 2) {
            wizBody2.classList.remove('hidden');
            setTimeout(renderStep2Chart, 100);
        } else if (step === 3) {
            wizBody3.classList.remove('hidden');
        }
    }

    wizHeader1.addEventListener('click', () => showWizardStep(1));
    wizHeader2.addEventListener('click', () => showWizardStep(2));
    wizHeader3.addEventListener('click', () => showWizardStep(3));

    // Category pills in Step 1
    const categoryLotsLegal = {
        'items': ['Skateboard Retro', 'VIP Chip Set', 'Маска Вайфу'],
        'transport': ['Cheval Picador', 'Zentorno', 'Karin Sultan RS'],
        'apts': ['Lady Race APTS #24', 'Eclipse APTS #12'],
        'rent-trans': ['Karin Kuruma Rent', 'Enus Windsor Rent'],
        'rent-apts': ['Penthouse Rent #4'],
        'services': ['Услуги автомеханика', 'Личный водитель'],
        'domains': ['dash.gta5rp', 'crypto.gta5rp'],
        'sites': ['vito.com', 'forum.gta5rp']
    };

    const categoryLotsDark = {
        'items': ['Heavy Pistol (Тяжелый пистолет)', 'Патроны 9mm (1000 шт.)', 'Патроны 7.62mm (500 шт.)'],
        'weapons': ['Heavy Pistol', 'AP Pistol', 'Special Carbine', '9mm (1000 шт.)'],
        'armor': ['Броня Ballas (100%)', 'Броня Families (100%)', 'Тяжелый бронежилет'],
        'substances': ['Кокаин (50г)', 'Метамфетамин (100г)', 'Чёрный косяк', 'Аптечка 100%'],
        'hacking': ['Отмычка для авто', 'Турбодекодер', 'Сканер частот', 'ПО "DarkKey"'],
        'blackmarket-cars': ['Угнанный Zentorno', 'Донор Sultan RS', 'Запчасти без номеров'],
        'dark-services': ['Фальшивый паспорт', 'Снять розыск (LSPD)', 'Анонимная доставка']
    };

    window.isDarkVitoActive = false;

    document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            /* In-game: only real sellables from server — never mock lot names */
            if (typeof mp !== 'undefined' && window.__vitoApi && window.__vitoApi.refreshSellables) {
                window.__vitoApi.refreshSellables();
                return;
            }

            const cat = btn.getAttribute('data-wizcat');
            const sourceLots = window.isDarkVitoActive ? categoryLotsDark : categoryLotsLegal;
            const lots = sourceLots[cat] || sourceLots['items'] || ['Предмет 1', 'Предмет 2'];
            const wizLotContainer = document.getElementById('wizLotContainer');
            if (wizLotContainer) {
                wizLotContainer.innerHTML = '';
                lots.forEach((lotName, idx) => {
                    const lotBtn = document.createElement('button');
                    lotBtn.className = `lot-item-btn ${idx === 0 ? 'active' : ''}`;
                    lotBtn.textContent = lotName;
                    lotBtn.addEventListener('click', () => {
                        document.querySelectorAll('#wizLotContainer .lot-item-btn').forEach(l => l.classList.remove('active'));
                        lotBtn.classList.add('active');
                    });
                    wizLotContainer.appendChild(lotBtn);
                });
            }
        });
    });

    document.querySelectorAll('#wizLotContainer .lot-item-btn').forEach(lotBtn => {
        lotBtn.addEventListener('click', () => {
            document.querySelectorAll('#wizLotContainer .lot-item-btn').forEach(l => l.classList.remove('active'));
            lotBtn.classList.add('active');
        });
    });

    // Deal type toggle in Step 2
    const dealTypeBuyout = document.getElementById('dealTypeBuyout');
    const dealTypeAuction = document.getElementById('dealTypeAuction');

    dealTypeBuyout.addEventListener('click', () => {
        dealTypeBuyout.classList.add('active');
        dealTypeAuction.classList.remove('active');
    });
    dealTypeAuction.addEventListener('click', () => {
        dealTypeAuction.classList.add('active');
        dealTypeBuyout.classList.remove('active');
    });

    document.getElementById('btnAddPhotoSlot').addEventListener('click', () => {
        showToast('Фотография прикреплена к объявлению!');
    });

    document.getElementById('btnConfirmStep1').addEventListener('click', () => showWizardStep(2));
    document.getElementById('btnConfirmStep2').addEventListener('click', () => showWizardStep(3));

    document.getElementById('btnPublishAd').addEventListener('click', () => {
        showToast('Объявление успешно опубликовано!');
        switchView('viewCatalog');
    });

    // Duration slider in Step 3
    const durationSlider = document.getElementById('durationSlider');
    const totalPublicationCost = document.getElementById('totalPublicationCost');
    durationSlider.addEventListener('input', () => {
        const days = parseInt(durationSlider.value, 10);
        const cost = days * 500;
        totalPublicationCost.textContent = `${cost.toLocaleString('ru-RU')} $`;
    });

    // --- COMPLAINT MODAL ---
    const btnComplain = document.getElementById('btnComplain');
    const complaintModal = document.getElementById('complaintModal');
    const btnCloseComplaint = document.getElementById('btnCloseComplaint');
    const btnSubmitComplaint = document.getElementById('btnSubmitComplaint');

    btnComplain.addEventListener('click', () => {
        complaintModal.classList.remove('hidden');
    });
    btnCloseComplaint.addEventListener('click', () => {
        complaintModal.classList.add('hidden');
    });
    btnSubmitComplaint.addEventListener('click', () => {
        complaintModal.classList.add('hidden');
        showToast('Жалоба успешно отправлена!');
    });

    btnBack.addEventListener('click', () => switchView('viewCatalog'));

    document.getElementById('btnMainBuyBid').addEventListener('click', () => {
        if (!activeItem) return;
        if (activeItem.priceType === 'auction') {
            const bidVal = parseInt(document.getElementById('bidInput').value, 10);
            if (bidVal && bidVal > activeItem.price) {
                activeItem.price = bidVal;
                if (!activeItem.bids) activeItem.bids = [];
                activeItem.bids.unshift({ name: 'Вы', amount: bidVal });
                openItemDetail(activeItem);
                showToast(`Ставка ${bidVal.toLocaleString('ru-RU')} $ принята!`);
            } else {
                showToast('Ставка должна быть выше текущей!');
            }
        } else {
            showToast(`Предмет "${activeItem.title}" куплен!`);
        }
    });

    // Right Pane Tab Toggles
    const tabBidHistory = document.getElementById('tabBidHistory');
    const tabMarketAnalysis = document.getElementById('tabMarketAnalysis');
    const contentBidHistory = document.getElementById('contentBidHistory');
    const contentMarketAnalysis = document.getElementById('contentMarketAnalysis');

    tabBidHistory.addEventListener('click', () => {
        tabBidHistory.classList.add('active');
        tabMarketAnalysis.classList.remove('active');
        contentBidHistory.classList.add('active');
        contentMarketAnalysis.classList.remove('active');
    });

    tabMarketAnalysis.addEventListener('click', () => {
        tabMarketAnalysis.classList.add('active');
        tabBidHistory.classList.remove('active');
        contentMarketAnalysis.classList.add('active');
        contentBidHistory.classList.remove('active');
        if (activeItem) renderMarketChart(activeItem.history);
    });

    // Sidebar Category Clicks
    document.querySelectorAll('.folder-header').forEach(header => {
        header.addEventListener('click', () => {
            const cat = header.getAttribute('data-cat');
            currentCategory = cat;
            currentSubcategory = '';

            document.querySelectorAll('.category-folder').forEach(f => f.classList.remove('active'));
            header.parentElement.classList.add('active');
            
            const theme = cat === 'clothes' ? 'theme-pink' : 'theme-brown';
            switchView('viewCatalog', theme);
        });
    });

    document.querySelectorAll('.sub-nav-item').forEach(subItem => {
        subItem.addEventListener('click', (e) => {
            e.stopPropagation();
            const subcat = subItem.getAttribute('data-subcat');
            currentSubcategory = subcat;

            document.querySelectorAll('.sub-nav-item').forEach(i => i.classList.remove('active'));
            subItem.classList.add('active');

            switchView('viewCatalog');
        });
    });

    // Toast Utility
    function showToast(msg) {
        if (window.__vitoApi && typeof window.__vitoApi.notify === 'function') {
            window.__vitoApi.notify(msg, 2);
            return;
        }
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        container.appendChild(toast);
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    function checkDarkVitoMode() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('mode') === 'darkvito') {
            window.isDarkVitoActive = true;
            document.body.classList.add('darkvito-mode');
            const vitoCategories = document.getElementById('vitoCategories');
            const darkvitoCategories = document.getElementById('darkvitoCategories');
            if (vitoCategories) vitoCategories.style.display = 'none';
            if (darkvitoCategories) darkvitoCategories.style.display = 'block';
            const overlay = document.getElementById('sidebarMapOverlay');
            if (overlay) overlay.style.display = 'block';

            // Update Wizard Lot Tabs for DarkVito
            const wizCategoryTabs = document.getElementById('wizCategoryTabs');
            if (wizCategoryTabs) {
                wizCategoryTabs.innerHTML = `
                    <button class="wiz-tab-btn active" data-wizcat="items">Оружие & Патроны</button>
                    <button class="wiz-tab-btn" data-wizcat="armor">Броня & Защита</button>
                    <button class="wiz-tab-btn" data-wizcat="substances">Нелегальные вещества</button>
                    <button class="wiz-tab-btn" data-wizcat="hacking">Спецсредства & Взлом</button>
                    <button class="wiz-tab-btn" data-wizcat="blackmarket-cars">Черный рынок авто</button>
                    <button class="wiz-tab-btn" data-wizcat="dark-services">Заказные услуги</button>
                `;
                // Re-bind click events
                document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');

                        const cat = btn.getAttribute('data-wizcat');
                        if (typeof mp !== 'undefined' && window.__vitoApi && window.__vitoApi.refreshSellables) {
                            window.__vitoApi.refreshSellables();
                            return;
                        }
                        const lots = categoryLotsDark[cat] || categoryLotsDark['items'];
                        const wizLotContainer = document.getElementById('wizLotContainer');
                        if (wizLotContainer) {
                            wizLotContainer.innerHTML = '';
                            lots.forEach((lotName, idx) => {
                                const lotBtn = document.createElement('button');
                                lotBtn.className = `lot-item-btn ${idx === 0 ? 'active' : ''}`;
                                lotBtn.textContent = lotName;
                                lotBtn.addEventListener('click', () => {
                                    document.querySelectorAll('#wizLotContainer .lot-item-btn').forEach(l => l.classList.remove('active'));
                                    lotBtn.classList.add('active');
                                });
                                wizLotContainer.appendChild(lotBtn);
                            });
                        }
                    });
                });
            }

            if (typeof darkvitoData !== 'undefined') {
                const itemsGrid = document.getElementById('itemsGrid');
                if (itemsGrid) renderGrid(itemsGrid, darkvitoData);
            }
        }
    }

    window.switchView = switchView;
    window.openItemDetail = typeof openItemDetail === 'function' ? openItemDetail : window.openItemDetail;

    // Initial Start — empty until server injects catalog
    switchView('viewCatalog');
    if (itemsGrid) itemsGrid.innerHTML = '';
});
