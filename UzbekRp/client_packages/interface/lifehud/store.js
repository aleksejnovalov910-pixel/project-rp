import { writable } from 'svelte/store';

export const mMenuVisible = writable(false);
export const mMenuItems = writable([]);
export const mMenuPosition = writable(null);

export const lifeHudNotifyList = writable([]);

export const lifeHudMenusReady = writable(false);
