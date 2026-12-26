const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../client_packages/cef/AdminConsole/js/console.js');
let c = fs.readFileSync(file, 'utf8');

const old =
  'if(t.length<r.argType.length+1){try{const n=await this.openCommandArgsModal(r,t.slice(1));if(!n)return;this.input=[r.command].concat(n).join(" ");return await this.sendCommand(this.input)}catch(e){return}}';

if (!c.includes(old)) {
  if (c.includes('missingTypes=r.argType.slice')) {
    console.log('already patched');
    process.exit(0);
  }
  console.error('target block not found');
  process.exit(1);
}

// Missing args that are only faction (F) → send to server (opens dump CEF list).
// Other missing args → old modal, but without F fields (F resolved via dump menu next pass).
const neu =
  'if(t.length<r.argType.length+1){' +
  'const missingTypes=r.argType.slice(t.length-1);' +
  'if(missingTypes.length&&missingTypes.every(e=>"F"===e)){' +
  'let o=[];' +
  'for(let n,a=0;a<t.length-1;a++)' +
  'if(n=r.argType[a],"p"==n){let e=parseInt(t[1+a]);if(isNaN(e)||0>e||1e4<e)return this.newItemError(`Параметр ${a+1} задан не верно. Одижалось натуральное число ( ID Игрока ).`);o.push(e)}' +
  'else if("i"==n){let e=t[1+a];","==e[e.length-1]&&(e=e.substr(0,e.length-1));let n=parseInt(e);if(isNaN(n))return this.newItemError(`Параметр ${a+1} задан не верно. Одижалось целое число.`);o.push(n)}' +
  'else if("s"==n)o.push(t[1+a]);' +
  'const a=await serverAPI.getAsync("server_adminConsole_command",[r.command,o]);' +
  'return a&&a.error?void this.newItemError(a.errorText):void(this.input="",this.helperLine="",a&&a.closeConsole&&adminConsole.hide(),this.addConsoleHistory(e))' +
  '}' +
  'try{' +
  'const cmdForModal=Object.assign({},r,{argType:r.argType.filter(e=>"F"!==e)});' +
  'if(!cmdForModal.argType.length){' +
  'const a=await serverAPI.getAsync("server_adminConsole_command",[r.command,[]]);' +
  'return a&&a.error?void this.newItemError(a.errorText):void(this.input="",this.helperLine="",a&&a.closeConsole&&adminConsole.hide(),this.addConsoleHistory(e))' +
  '}' +
  'const n=await this.openCommandArgsModal(cmdForModal,t.slice(1));' +
  'if(!n)return;' +
  'this.input=[r.command].concat(n).join(" ");' +
  'return await this.sendCommand(this.input)' +
  '}catch(e){return}' +
  '}';

c = c.replace(old, neu);
fs.writeFileSync(file, c);
console.log('patched admin console faction menu skip');
