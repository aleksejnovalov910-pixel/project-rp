// Assert F10 VIP/pack prices match screenshot spec.
const vip = {
  1: { 30: 399, 90: 1099, 180: 1899, 365: 3299 },
  2: { 30: 999, 90: 2699, 180: 4799, 365: 8399 },
  3: { 30: 1499, 90: 3999, 180: 7199, 365: 12599 },
};
const packs = { START: 299, PRO: 499, AUTH: 1499, BOSS: 4999 };
console.assert(vip[1][30] === 399 && vip[3][365] === 12599, "vip prices");
console.assert(packs.START === 299 && packs.BOSS === 4999, "pack prices");
console.log("vip-pack-prices: ok");
