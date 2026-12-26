// DARKVITO Standalone Application Script
document.addEventListener('DOMContentLoaded', () => {

    // --- MOCK DATABASE WITH TEST ITEMS FOR ALL CATEGORIES ---
    const darkvitoData = [
        // 1. WEAPONS
        {
            id: '7001',
            seller: '@7OCB',
            passportId: 'ANON',
            title: 'Heavy Pistol (Тяжелый пистолет)',
            category: 'weapons',
            price: 15000,
            priceType: 'buyout',
            unitDesc: 'цена выкупа',
            subText: 'Тяжелый пистолет (Калибр .45)',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 14,
            likes: 2,
            subs: 1,
            expires: '03/05 18:00 (до 05/05 18:00)',
            description: 'Мощный нелегальный пистолет без серийных номеров.',
            isFavorite: true
        },
        {
            id: '7002',
            seller: '@9XKL',
            passportId: 'ANON',
            title: 'AP Pistol (Автоматический пистолет)',
            category: 'weapons',
            price: 22000,
            priceType: 'buyout',
            unitDesc: 'цена выкупа',
            subText: 'AP Pistol (Скорострельный)',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 29,
            likes: 4,
            subs: 1,
            expires: '03/05 19:30 (до 06/05 19:30)',
            description: 'Автоматический пистолет высокой скорострельности.'
        },
        {
            id: '7003',
            seller: '@ANON_SELLER',
            passportId: 'ANON',
            title: 'Патроны 9mm (1000 шт.)',
            category: 'weapons',
            price: 8000,
            priceType: 'buyout',
            unitDesc: 'цена за комплект',
            subText: 'Патроны 9mm в цинке',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 45,
            likes: 8,
            subs: 1,
            expires: '03/05 12:00 (до 10/05 12:00)',
            description: 'Армейские патроны калибра 9mm в цинковом ящике.',
            isMyAd: true
        },
        {
            id: '7003B',
            seller: '@VITO_GUNS',
            passportId: 'ANON',
            title: 'Special Carbine (Штурмовая винтовка)',
            category: 'weapons',
            price: 45000,
            priceType: 'buyout',
            unitDesc: 'цена выкупа',
            subText: 'Special Carbine (5.56mm)',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 68,
            likes: 12,
            subs: 1,
            expires: '03/05 14:00 (до 08/05 14:00)',
            description: 'Компактная штурмовая винтовка с глушителем.'
        },

        // 2. ARMOR
        {
            id: '7004',
            seller: '@SHADOW_BALLAS',
            passportId: 'ANON',
            title: 'Броня Ballas (100%)',
            category: 'armor',
            price: 650,
            priceType: 'buyout',
            unitDesc: 'цена за штуку (50 шт.)',
            subText: 'Фиолетовый бронежилет Ballas',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 18,
            likes: 1,
            subs: 1,
            expires: '03/05 17:34 (до 04/05 17:34)',
            description: 'Усиленная броня банды Ballas.',
            isFavorite: true
        },
        {
            id: '7005',
            seller: '@ANON_SELLER',
            passportId: 'ANON',
            title: 'Броня Families (100%)',
            category: 'armor',
            price: 600,
            priceType: 'buyout',
            unitDesc: 'цена за штуку (30 шт.)',
            subText: 'Зеленый бронежилет Families',
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 12,
            likes: 3,
            subs: 1,
            expires: '03/05 14:20 (до 05/05 14:20)',
            description: 'Тактический бронежилет Families.',
            isMyAd: true
        },

        // 3. SUBSTANCES
        {
            id: '7006',
            seller: '@DARK_CHEMIST',
            passportId: 'ANON',
            title: 'Кокаин (50г)',
            category: 'substances',
            price: 12000,
            priceType: 'buyout',
            unitDesc: 'цена за 50г',
            subText: 'Очищенный продукт 99%',
            img: 'https://cdn-icons-png.flaticon.com/512/2558/2558087.png',
            views: 33,
            likes: 6,
            subs: 1,
            expires: '03/05 21:00 (до 06/05 21:00)',
            description: 'Высококачественный продукт высшей пробы.'
        },

        // 4. HACKING
        {
            id: '7007',
            seller: '@CYBER_LOCK',
            passportId: 'ANON',
            title: 'Отмычка для авто (Турбодекодер)',
            category: 'hacking',
            price: 14000,
            priceType: 'buyout',
            unitDesc: 'цена за штуку',
            subText: 'Электронный сканер зажигания',
            img: 'https://cdn-icons-png.flaticon.com/512/2558/2558087.png',
            views: 52,
            likes: 11,
            subs: 1,
            expires: '03/05 22:15 (до 07/05 22:15)',
            description: 'Профессиональный турбодекодер для взлома замков.'
        },

        // 5. BLACKMARKET CARS
        {
            id: '7008',
            seller: '@GHOST_AUTOS',
            passportId: 'ANON',
            title: 'Угнанный Zentorno (без номеров)',
            category: 'blackmarket-cars',
            price: 450000,
            priceType: 'buyout',
            unitDesc: 'цена выкупа',
            subText: 'Донор / Под перебивку',
            img: 'https://cdn-icons-png.flaticon.com/512/2558/2558087.png',
            views: 84,
            likes: 19,
            subs: 1,
            expires: '03/05 16:00 (до 08/05 16:00)',
            description: 'Спортивный гиперкар Zentorno без спиленных номеров.'
        },

        // 6. DARK SERVICES
        {
            id: '7009',
            seller: '@DOC_MASTER',
            passportId: 'ANON',
            title: 'Фальшивый паспорт (Полный комплект)',
            category: 'dark-services',
            price: 25000,
            priceType: 'buyout',
            unitDesc: 'цена за услугу',
            subText: 'Чистая история / Прописка',
            img: 'https://cdn-icons-png.flaticon.com/512/2558/2558087.png',
            views: 61,
            likes: 14,
            subs: 1,
            expires: '03/05 15:40 (до 10/05 15:40)',
            description: 'Изготовление полного пакета поддельных документов.'
        }
    ];

    let currentCategory = 'all';
    let searchQuery = '';
    let activeItem = null;

    const itemsGrid = document.getElementById('itemsGrid');
    const myAdsGrid = document.getElementById('myAdsGrid');
    const favoritesGrid = document.getElementById('favoritesGrid');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');

    function createCardElement(item) {
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
            <div class="card-top-link">↗</div>
            <div class="card-img-wrapper">
                <img src="${item.img}" alt="${item.title}">
            </div>
            <div class="card-details">
                <div>
                    <div class="card-title">${item.title}</div>
                    <div class="card-price-row">
                        <span class="card-price">${item.price.toLocaleString('ru-RU')} $</span>
                        <span class="card-price-desc">${item.unitDesc}</span>
                    </div>
                    <div class="card-subtext">${item.subText}</div>
                </div>
                <div class="card-footer">
                    <span>${item.seller}</span>
                    <div class="card-meta-right">
                        <span>👁 ${item.views}</span>
                        <span>❤️ ${item.likes}</span>
                    </div>
                </div>
            </div>
        `;
        card.addEventListener('click', (e) => {
            e.stopPropagation();
            openItemDetail(item);
        });
        return card;
    }

    // Render Main Catalog Grid
    function renderGrid() {
        if (!itemsGrid) return;
        itemsGrid.innerHTML = '';

        let list = darkvitoData.filter(item => {
            if (currentCategory !== 'all' && item.category !== currentCategory) return false;
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                return item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.seller.toLowerCase().includes(q);
            }
            return true;
        });

        if (list.length === 0) {
            itemsGrid.innerHTML = '<div style="grid-column:span 2;text-align:center;padding:50px;color:#999;font-weight:700;font-size:14px">В этой категории нет объявлений</div>';
            return;
        }

        list.forEach(item => itemsGrid.appendChild(createCardElement(item)));
    }

    // Render My Ads Grid
    function renderMyAdsGrid() {
        if (!myAdsGrid) return;
        myAdsGrid.innerHTML = '';
        const list = darkvitoData.filter(item => item.isMyAd || item.seller === '@ANON_SELLER');
        if (list.length === 0) {
            myAdsGrid.innerHTML = '<div style="grid-column:span 2;text-align:center;padding:50px;color:#999;font-weight:700;font-size:14px">У вас пока нет активных объявлений</div>';
            return;
        }
        list.forEach(item => myAdsGrid.appendChild(createCardElement(item)));
    }

    // Render Favorites Grid
    function renderFavoritesGrid() {
        if (!favoritesGrid) return;
        favoritesGrid.innerHTML = '';
        const list = darkvitoData.filter(item => item.isFavorite);
        if (list.length === 0) {
            favoritesGrid.innerHTML = '<div style="grid-column:span 2;text-align:center;padding:50px;color:#999;font-weight:700;font-size:14px">Список избранного пуст</div>';
            return;
        }
        list.forEach(item => favoritesGrid.appendChild(createCardElement(item)));
    }

    // Open Item Detail View
    function openItemDetail(item) {
        activeItem = item;
        item.views++;

        const titleEl = document.getElementById('detailTitle');
        const imgEl = document.getElementById('detailImg');
        const priceEl = document.getElementById('detailPrice');
        const priceDescEl = document.getElementById('detailPriceDesc');
        const subTextEl = document.getElementById('detailSubTitle');
        const sellerEl = document.getElementById('detailSeller');
        const passportEl = document.getElementById('detailPassport');
        const viewsEl = document.getElementById('detailViews');
        const likesEl = document.getElementById('detailLikes');
        const expiresEl = document.getElementById('detailTimeRange');
        const descEl = document.getElementById('detailDesc');

        if (titleEl) titleEl.textContent = item.title;
        if (imgEl) imgEl.src = item.img;
        if (priceEl) priceEl.textContent = `${item.price.toLocaleString('ru-RU')} $`;
        if (priceDescEl) priceDescEl.textContent = item.unitDesc;
        if (subTextEl) subTextEl.textContent = item.subText;
        if (sellerEl) sellerEl.textContent = item.seller;
        if (passportEl) passportEl.textContent = `ID ${item.passportId}`;
        if (viewsEl) viewsEl.textContent = item.views;
        if (likesEl) likesEl.textContent = item.likes;
        if (expiresEl) expiresEl.textContent = item.expires;
        if (descEl) descEl.textContent = item.description;

        const catalogHeaderActions = document.getElementById('catalogHeaderActions');
        const headerDetailActions = document.getElementById('headerDetailActions');
        const btnBack = document.getElementById('btnBack');

        if (catalogHeaderActions) catalogHeaderActions.classList.add('hidden');
        if (headerDetailActions) headerDetailActions.classList.remove('hidden');
        if (btnBack) btnBack.classList.remove('hidden');

        switchView('viewDetail');
    }

    // View Switcher
    function switchView(viewId) {
        document.querySelectorAll('.view-panel').forEach(panel => panel.classList.remove('active'));
        const target = document.getElementById(viewId);
        if (target) target.classList.add('active');

        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        if (viewId === 'viewMyAds') {
            document.getElementById('navMyAds')?.classList.add('active');
            renderMyAdsGrid();
        }
        if (viewId === 'viewFavorites') {
            document.getElementById('navFavorites')?.classList.add('active');
            renderFavoritesGrid();
        }
    }

    // Back Button Handler
    const btnBack = document.getElementById('btnBack');
    if (btnBack) {
        btnBack.addEventListener('click', () => {
            const catalogHeaderActions = document.getElementById('catalogHeaderActions');
            const headerDetailActions = document.getElementById('headerDetailActions');
            if (catalogHeaderActions) catalogHeaderActions.classList.remove('hidden');
            if (headerDetailActions) headerDetailActions.classList.add('hidden');
            btnBack.classList.add('hidden');

            switchView('viewCatalog');
        });
    }

    document.getElementById('btnBackFromDetail')?.addEventListener('click', () => {
        if (btnBack) btnBack.click();
        else switchView('viewCatalog');
    });

    // Sidebar Category Clicks
    document.querySelectorAll('.folder-header').forEach(header => {
        header.addEventListener('click', (e) => {
            e.stopPropagation();
            const cat = header.getAttribute('data-cat');
            currentCategory = cat;

            document.querySelectorAll('.category-folder').forEach(f => f.classList.remove('active'));
            header.parentElement.classList.add('active');

            const catalogHeaderActions = document.getElementById('catalogHeaderActions');
            const headerDetailActions = document.getElementById('headerDetailActions');
            if (catalogHeaderActions) catalogHeaderActions.classList.remove('hidden');
            if (headerDetailActions) headerDetailActions.classList.add('hidden');
            if (btnBack) btnBack.classList.add('hidden');

            switchView('viewCatalog');
            renderGrid();
        });
    });

    // Logo Click -> reset to All
    document.getElementById('logoBtn')?.addEventListener('click', () => {
        currentCategory = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        document.querySelectorAll('.category-folder').forEach(f => f.classList.remove('active'));
        const weapons = document.getElementById('cat-weapons');
        if (weapons) weapons.classList.add('active');
        
        const catalogHeaderActions = document.getElementById('catalogHeaderActions');
        const headerDetailActions = document.getElementById('headerDetailActions');
        if (catalogHeaderActions) catalogHeaderActions.classList.remove('hidden');
        if (headerDetailActions) headerDetailActions.classList.add('hidden');
        if (btnBack) btnBack.classList.add('hidden');

        switchView('viewCatalog');
        renderGrid();
    });

    // Search Box
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => {
            searchQuery = searchInput.value.trim();
            renderGrid();
        });
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                searchQuery = searchInput.value.trim();
                renderGrid();
            }
        });
    }

    // Sidebar Links
    document.getElementById('navMyAds')?.addEventListener('click', () => switchView('viewMyAds'));
    document.getElementById('navFavorites')?.addEventListener('click', () => switchView('viewFavorites'));
    document.getElementById('navDealsHistory')?.addEventListener('click', () => switchView('viewDealsHistory'));
    document.getElementById('navViewsHistory')?.addEventListener('click', () => switchView('viewViewsHistory'));

    // Wizard (+ Новое объявление)
    const btnNewAd = document.getElementById('btnNewAd');
    if (btnNewAd) {
        btnNewAd.addEventListener('click', () => {
            switchView('viewWizard');
            showWizardStep(1);
        });
    }

    const categoryLotsDark = {
        'weapons': ['Heavy Pistol (Тяжелый пистолет)', 'AP Pistol (Автоматический пистолет)', 'Special Carbine', 'Патроны 9mm (1000 шт.)'],
        'armor': ['Броня Ballas (100%)', 'Броня Families (100%)', 'Тяжелый бронежилет'],
        'substances': ['Кокаин (50г)', 'Метамфетамин (100г)', 'Чёрный косяк', 'Аптечка 100%'],
        'hacking': ['Отмычка для авто', 'Турбодекодер', 'Сканер частот', 'ПО "DarkKey"'],
        'blackmarket-cars': ['Угнанный Zentorno', 'Донор Sultan RS', 'Запчасти без номеров'],
        'dark-services': ['Фальшивый паспорт', 'Снять розыск (LSPD)', 'Анонимная доставка']
    };

    function showWizardStep(stepNum) {
        [1, 2, 3].forEach(n => {
            const box = document.getElementById(`wizBox${n}`);
            const body = document.getElementById(`wizBody${n}`);
            if (box) box.classList.remove('active');
            if (body) body.classList.add('hidden');
        });

        const activeBox = document.getElementById(`wizBox${stepNum}`);
        const activeBody = document.getElementById(`wizBody${stepNum}`);
        if (activeBox) activeBox.classList.add('active');
        if (activeBody) activeBody.classList.remove('hidden');

        if (stepNum === 1) {
            const wizCategoryTabs = document.getElementById('wizCategoryTabs');
            if (wizCategoryTabs) {
                wizCategoryTabs.innerHTML = `
                    <button class="wiz-tab-btn active" data-wizcat="weapons">Оружие & Патроны</button>
                    <button class="wiz-tab-btn" data-wizcat="armor">Броня & Защита</button>
                    <button class="wiz-tab-btn" data-wizcat="substances">Нелегальные вещества</button>
                    <button class="wiz-tab-btn" data-wizcat="hacking">Спецсредства & Взлом</button>
                    <button class="wiz-tab-btn" data-wizcat="blackmarket-cars">Черный рынок авто</button>
                    <button class="wiz-tab-btn" data-wizcat="dark-services">Заказные услуги</button>
                `;
                bindWizTabs();
            }
        }
    }

    function bindWizTabs() {
        document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#wizCategoryTabs .wiz-tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const cat = btn.getAttribute('data-wizcat');
                const lots = categoryLotsDark[cat] || categoryLotsDark['weapons'];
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
        const activeTab = document.querySelector('#wizCategoryTabs .wiz-tab-btn.active');
        if (activeTab) activeTab.click();
    }

    document.getElementById('wizHeader1')?.addEventListener('click', () => showWizardStep(1));
    document.getElementById('wizHeader2')?.addEventListener('click', () => showWizardStep(2));
    document.getElementById('wizHeader3')?.addEventListener('click', () => showWizardStep(3));

    document.getElementById('btnConfirmStep1')?.addEventListener('click', () => showWizardStep(2));
    document.getElementById('btnConfirmStep2')?.addEventListener('click', () => showWizardStep(3));

    // Publish Ad Action
    document.getElementById('btnPublishAd')?.addEventListener('click', () => {
        const activeLot = document.querySelector('#wizLotContainer .lot-item-btn.active')?.textContent || 'Нелегальный лот';
        const priceVal = parseInt(document.getElementById('wizardPriceInput')?.value, 10) || 15000;
        const descVal = document.getElementById('wizardDescInput')?.value || 'Описание нелегального товара.';

        darkvitoData.unshift({
            id: String(Date.now()).slice(-5),
            seller: '@ANON_SELLER',
            passportId: 'ANON',
            title: activeLot,
            category: 'weapons',
            price: priceVal,
            priceType: 'buyout',
            unitDesc: 'цена выкупа',
            subText: activeLot,
            img: 'https://cdn-icons-png.flaticon.com/512/1022/1022319.png',
            views: 1,
            likes: 0,
            subs: 1,
            expires: 'Только что',
            description: descVal,
            isMyAd: true
        });

        showToast('Объявление опубликовано в DarkVito!');
        switchView('viewCatalog');
        renderGrid();
    });

    // Buy/Bid Action
    document.getElementById('btnMainBuyBid')?.addEventListener('click', () => {
        if (!activeItem) return;
        showToast(`Сделка по "${activeItem.title}" запрошена анонимно!`);
    });

    // Complaint modal
    document.getElementById('btnComplain')?.addEventListener('click', () => {
        document.getElementById('complaintModal')?.classList.remove('hidden');
    });
    document.getElementById('btnCloseComplaint')?.addEventListener('click', () => {
        document.getElementById('complaintModal')?.classList.add('hidden');
    });
    document.getElementById('btnSubmitComplaint')?.addEventListener('click', () => {
        document.getElementById('complaintModal')?.classList.add('hidden');
        showToast('Жалоба отправлена модерации DarkVito!');
    });

    // Toast Utility
    function showToast(msg) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = msg;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // Initial Start
    switchView('viewCatalog');
    renderGrid();
});