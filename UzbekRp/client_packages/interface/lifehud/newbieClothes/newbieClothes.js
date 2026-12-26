const CLOTHES_BASE_URL = 'https://files.gta5rp.com/characterCreator/clothes_m/';

const newbieClothesData = [
    {
        header: 'Верх',
        images: ['top-0-0.png', 'top-0-1.png', 'top-1-0.png', 'top-1-1.png', 'top-2-0.png'],
        selected: 0,
    },
    {
        header: 'Низ',
        images: [
            'bottom-0-0.png', 'bottom-0-1.png', 'bottom-1-0.png', 'bottom-1-1.png', 'bottom-1-2.png',
            'bottom-2-0.png', 'bottom-2-1.png', 'bottom-2-2.png', 'bottom-2-3.png',
        ],
        selected: 0,
    },
    {
        header: 'Обувь',
        images: ['shoes-0-0.png', 'shoes-0-1.png', 'shoes-1-0.png'],
        selected: 0,
    },
];

function renderNewbieClothes() {
    const container = document.getElementById('newbieClothesCategories');
    if (!container) return;

    container.innerHTML = newbieClothesData.map((category, categoryIndex) => `
        <div class="category-block">
            <div class="category-title">${category.header}</div>
            <div class="clothes-grid">
                ${category.images.map((image, imageIndex) => `
                    <div class="clothes-item${category.selected === imageIndex ? ' active' : ''}"
                        data-category="${categoryIndex}" data-index="${imageIndex}">
                        <img src="${CLOTHES_BASE_URL}${image}" alt="${category.header}" loading="lazy">
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function submitNewbieClothes() {
    if (typeof mp !== 'undefined' && mp.trigger) {
        mp.trigger('client.newbieQuest.clothesSelected',
            newbieClothesData[0].selected,
            newbieClothesData[1].selected,
            newbieClothesData[2].selected);
    }
}

function initNewbieClothesMenu() {
    // Reset selections each open
    newbieClothesData.forEach((c) => { c.selected = 0; });

    // openLifeHudMenu returns false for newbie_clothes (no menuManagerMap entry),
    // so showMenuWrapper is never called — we show the wrapper directly here.
    const wrapper = document.getElementById('newbieClothesWrapper');
    if (wrapper) {
        wrapper.style.display = 'flex';
        wrapper.style.pointerEvents = 'auto';
        wrapper.style.visibility = 'visible';
        wrapper.style.opacity = '1';
        wrapper.classList.add('newbie-clothes-open');
        document.body.classList.add('newbie-clothes-open');
    }

    const container = document.getElementById('newbieClothesCategories');
    const selectBtn = document.getElementById('newbieClothesSelectBtn');
    const closeBtn = document.getElementById('newbieClothesCloseBtn');
    if (!container || !selectBtn) return;

    container.onclick = (event) => {
        const item = event.target.closest('.clothes-item');
        if (!item) return;
        newbieClothesData[Number(item.dataset.category)].selected = Number(item.dataset.index);
        renderNewbieClothes();
    };

    // Both Select and Close submit current selection; client side closes the menu and hides cursor.
    selectBtn.onclick = submitNewbieClothes;
    if (closeBtn) closeBtn.onclick = submitNewbieClothes;

    renderNewbieClothes();
}

window.initNewbieClothesMenu = initNewbieClothesMenu;
