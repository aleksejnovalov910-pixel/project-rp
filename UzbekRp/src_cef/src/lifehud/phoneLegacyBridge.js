import { writable, get } from 'svelte/store';

import { executeClient } from 'api/rage';

import { executeClientAsyncToGroup } from 'api/rage';

import { currentPage } from '@/views/player/hudevo/phonenew/stores';



export const phoneShellLegacy = writable(false);



let legacyNavLock = false;



function setLegacyShellActive(active) {

    document.body.classList.toggle('lifehud-phone-legacy-active', !!active);

}



export function initLifeHudPhoneLegacyBridge() {

    if (window.__lifeHudPhoneLegacyBridgeInit) return;

    window.__lifeHudPhoneLegacyBridgeInit = true;



    currentPage.subscribe((page) => {

        if (legacyNavLock) return;

        if (page === 'mainmenu' && get(phoneShellLegacy)) {

            window.__lifeHudPhoneExitLegacy();

        }

    });



    window.__lifeHudPhoneOpenLegacyPage = (page) => {

        const pageName = String(page || '').trim();

        if (!pageName) return;



        legacyNavLock = true;

        phoneShellLegacy.set(true);

        setLegacyShellActive(true);

        currentPage.set(pageName);

        legacyNavLock = false;

    };



    window.__lifeHudPhoneOpenLegacyCamera = async () => {

        try {

            const result = await executeClientAsyncToGroup('getGallery');

            const list = JSON.parse(result || '[]');

            legacyNavLock = true;

            phoneShellLegacy.set(true);

            setLegacyShellActive(true);

            if (Array.isArray(list) && list.length >= 25) {

                currentPage.set('gallery');

                if (typeof window.notificationAdd === 'function') {

                    window.notificationAdd(4, 9, 'На телефоне закончилось место, сначала удалите фотографии', 3000);

                }

            } else {

                currentPage.set('camera');

            }

            legacyNavLock = false;

        } catch (e) {

            window.__lifeHudPhoneOpenLegacyPage('camera');

        }

    };



    window.__lifeHudPhoneExitLegacy = () => {

        legacyNavLock = true;

        phoneShellLegacy.set(false);

        setLegacyShellActive(false);

        currentPage.set('mainmenu');

        legacyNavLock = false;

        executeClient('client.phone.browser.reopen');

    };

}



export function resetPhoneShellLegacy() {

    phoneShellLegacy.set(false);

    setLegacyShellActive(false);

    currentPage.set('mainmenu');

}



export function isPhoneShellLegacy() {

    return get(phoneShellLegacy);

}

