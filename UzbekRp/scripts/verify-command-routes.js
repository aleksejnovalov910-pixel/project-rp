/**
 * Verifies that LifeHud chat and Admin Console command entry points terminate
 * in live server handlers.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const clientChat = read('src_client/lifehud/chatCommandBridge.js');
const serverChat = read('dotnet/resources/NeptuneEvo/Players/LifeHudChatEvents.cs');
const commands = read('dotnet/resources/NeptuneEvo/Core/Commands.cs');
const adminConsole = read('dotnet/resources/NeptuneEvo/AleSystems/AdminConsoleRpc.cs');

const errors = [];
const clientEventsBlock = clientChat.match(/const CHAT_REMOTE_EVENTS = new Set\(\[([\s\S]*?)\]\);/);
if (!clientEventsBlock) {
  errors.push('CHAT_REMOTE_EVENTS is missing');
} else {
  const clientEvents = [...clientEventsBlock[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  const serverEvents = new Set(
    [...serverChat.matchAll(/\[RemoteEvent\("([^"]+)"\)\]/g)].map((match) => match[1])
  );
  for (const event of clientEvents) {
    if (!serverEvents.has(event))
      errors.push(`LifeHud event ${event} has no server RemoteEvent`);
  }
}

for (const match of serverChat.matchAll(/Commands\.(CMD_\w+)\s*\(/g)) {
  const method = match[1];
  const definition = new RegExp(`(?:public|internal)\\s+static\\s+\\w+(?:<[^>]+>)?\\s+${method}\\s*\\(`);
  if (!definition.test(commands))
    errors.push(`LifeHud target Commands.${method} is missing`);
}

for (const marker of [
  '[RemoteEvent("server.adminConsole.rpc")]',
  '[RemoteEvent("server_adminConsole_command")]',
  'TryInvokeChatCommand(player, command, args',
  'CommandsAccess.CanUseCmd(player, command)',
]) {
  if (!adminConsole.includes(marker))
    errors.push(`Admin Console route marker is missing: ${marker}`);
}

if (errors.length) {
  for (const error of errors) console.error(`FAIL: ${error}`);
  process.exit(1);
}

console.log('OK: LifeHud and Admin Console command routes');
