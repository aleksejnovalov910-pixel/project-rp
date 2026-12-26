import hudFragmentHtml from './assets/hud.fragment.html';
import embeddedMenusHtml from './assets/embedded-menus.html';
import inventoryFragmentHtml from './assets/inventory.fragment.html';
import shop247FragmentHtml from './assets/shop247.fragment.html';
import bankFragmentHtml from './assets/bank.fragment.html';
import pedTalkFragmentHtml from './assets/pedTalk.fragment.html';
import shopBarbershopFragmentHtml from './assets/shop_barbershop.fragment.html';
import animMenuFragmentHtml from './assets/animMenu.fragment.html';
import atmFragmentHtml from './assets/atm.fragment.html';
import shopWeaponFragmentHtml from './assets/shop_weapon.fragment.html';
import factionGangWorkshopFragmentHtml from './assets/faction_gang_workshop.fragment.html';
import mazeBankArenaFragmentHtml from './assets/mazeBankArena.fragment.html';
import phoneFragmentHtml from './assets/phone.fragment.html';
import factionClothesFragmentHtml from './assets/faction_clothes.fragment.html';
import factionGovLockerFragmentHtml from './assets/faction_gov_locker.fragment.html';
import bizInfoFragmentHtml from './assets/biz_info.fragment.html';
import businessFragmentHtml from './assets/business.fragment.html';
import documentsFragmentHtml from './assets/Documents/documents.fragment.html';
import factionNewsEditFragmentHtml from './assets/faction_news_edit.fragment.html';
import factionNewsBossFragmentHtml from './assets/faction_news_boss.fragment.html';

export const EMBEDDED_FRAGMENTS = {
    'hud.fragment.html': hudFragmentHtml,
    'embedded-menus.html': embeddedMenusHtml,
    'Inventory/inventory.fragment.html': inventoryFragmentHtml,
    '24_7Shop/shop247.fragment.html': shop247FragmentHtml,
    'bank/bank.fragment.html': bankFragmentHtml,
    'pedTalk/pedTalk.fragment.html': pedTalkFragmentHtml,
    'shop_barbershop/shop_barbershop.fragment.html': shopBarbershopFragmentHtml,
    'animMenu/animMenu.fragment.html': animMenuFragmentHtml,
    'atm/atm.fragment.html': atmFragmentHtml,
    'shop_weapon/shop_weapon.fragment.html': shopWeaponFragmentHtml,
    'faction_gang_workshop/faction_gang_workshop.fragment.html': factionGangWorkshopFragmentHtml,
    'mazeBankArena/mazeBankArena.fragment.html': mazeBankArenaFragmentHtml,
    'Phone/index.html': phoneFragmentHtml,
    'faction_clothes/faction_clothes.fragment.html': factionClothesFragmentHtml,
    'faction_gov_locker/faction_gov_locker.fragment.html': factionGovLockerFragmentHtml,
    'biz_info/biz_info.fragment.html': bizInfoFragmentHtml,
    'business/business.fragment.html': businessFragmentHtml,
    'Documents/documents.fragment.html': documentsFragmentHtml,
    'faction_news_edit/faction_news_edit.fragment.html': factionNewsEditFragmentHtml,
    'faction_news_boss/faction_news_boss.fragment.html': factionNewsBossFragmentHtml,
};

export function getEmbeddedFragment(relativePath) {
    const key = String(relativePath || '').replace(/^.*lifehud\//, '');
    return EMBEDDED_FRAGMENTS[key] || '';
}
