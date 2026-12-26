// ponytail self-check: website accounts (WEBSITE/NONE/empty) must not be treated as SC-bound
function isScBound(socialclub) {
  return Boolean(socialclub) &&
    String(socialclub).toUpperCase() !== 'WEBSITE' &&
    String(socialclub).toUpperCase() !== 'NONE';
}
console.assert(isScBound('Rockstar123') === true);
console.assert(isScBound('WEBSITE') === false);
console.assert(isScBound('website') === false);
console.assert(isScBound('NONE') === false);
console.assert(isScBound('') === false);
console.assert(isScBound(null) === false);
console.log('auth-sc-bind-check ok');
