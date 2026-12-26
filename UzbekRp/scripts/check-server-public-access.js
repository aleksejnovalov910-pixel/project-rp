const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const access = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Accounts/ServerAccess.cs'), 'utf8');
const commands = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Core/Commands.cs'), 'utf8');
const accessMap = fs.readFileSync(path.join(root, 'dotnet/resources/NeptuneEvo/Functions/CommandsAccess.cs'), 'utf8');
const setting = fs.readFileSync(path.join(root, 'settings/serverAccessPassword.txt'), 'utf8');
const authHtml = fs.readFileSync(path.join(root, 'client_packages/auth/index.html'), 'utf8');
const expect = (condition, message) => {
    if (!condition) throw new Error(message);
};

expect(setting.trim() === '', 'server access password must be empty (public)');
expect(
    authHtml.includes('mp.trigger("client_auth_signin", this.formAuth.login, this.formAuth.pass, this.authConnectToken, this.formAuth.serverPass)'),
    'auth signin must send formAuth.serverPass'
);
expect(
    authHtml.includes('mp.trigger("client_auth_signup", this.formReg.login, this.formReg.email, this.formReg.pass, this.formReg.confirmPass, this.formReg.serverPass)'),
    'auth signup must send formReg.serverPass'
);
expect(access.includes('IsEnabled => !string.IsNullOrWhiteSpace(_password)'), 'whitespace must disable the gate');
expect(access.includes('!IsEnabled || string.Equals('), 'disabled gate must allow authorization');
expect(
    /File\.Exists\(FilePath\) \? File\.ReadAllText\(FilePath\)\.Trim\(\) : string\.Empty/.test(access),
    'missing setting must disable the gate'
);
expect(/catch\s*\{\s*return string\.Empty;\s*\}/s.test(access), 'unreadable setting must disable the gate');
expect(access.includes('StringComparison.Ordinal'), 'non-empty passwords must remain supported');
expect(commands.includes('AdminCommands.SetServerPassword'), 'setserverpass command missing');
expect(commands.includes('AdminCommands.ChangeServerPassword'), 'changeserverpass command missing');
expect(commands.includes('AdminCommands.RemoveServerPassword'), 'removeserverpass command missing');
expect(/characterData\.AdminLVL < 8/.test(commands), 'password commands must require admin 8+');
expect(accessMap.includes('{ AdminCommands.SetServerPassword, 8 }'), 'setserverpass must be level 8');
expect(accessMap.includes('{ AdminCommands.ChangeServerPassword, 8 }'), 'changeserverpass must be level 8');
expect(accessMap.includes('{ AdminCommands.RemoveServerPassword, 8 }'), 'removeserverpass must be level 8');

console.log('server public access check passed');
