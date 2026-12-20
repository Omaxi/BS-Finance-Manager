'use strict';
const fs = require('fs');
const file = 'js/auth.js';
let source = fs.readFileSync(file, 'utf8');
const verifyAnchor = "  function verifyMaster(password) { var d = load(); return d.master ? check(password, d.master) : Promise.resolve(false); }\n";
if (!source.includes(verifyAnchor)) throw new Error('Master-password verification anchor not found.');
const resetLogic = [
"  // Administrator-authorised password recovery. Only the selected user's",
"  // salted password hash is replaced; company and accounting data are untouched.",
"  function resetUserPassword(master, id, password) {",
"    if (String(password).length < 8) return Promise.reject(new Error('The new password must have at least 8 characters.'));",
"    return verifyMaster(master).then(function (ok) {",
"      if (!ok) throw new Error('Incorrect master password.');",
"      var d = load();",
"      var user = d.users.find(function (u) { return u.id === id; });",
"      if (!user) throw new Error('The selected user no longer exists. Refresh and try again.');",
"      return makeSecret(password).then(function (secret) {",
"        user.salt = secret.salt;",
"        user.hash = secret.hash;",
"        d.fails = 0;",
"        d.lockUntil = 0;",
"        save(d);",
"      });",
"    });",
"  }",
""
].join("\n");
source = source.replace(verifyAnchor, verifyAnchor + resetLogic);
const loginAnchor = "    [email.group, pw.group, msg, btn].forEach(function (x) { form.appendChild(x); });\n";
if (!source.includes(loginAnchor)) throw new Error('Sign-in form insertion point not found.');
const forgotUI = [
"    [email.group, pw.group, msg, btn].forEach(function (x) { form.appendChild(x); });",
"    var forgot = U.createEl('button', { className: 'button button-secondary auth-forgot-button', type: 'button', text: 'Forgot password?' });",
"    forgot.style.cssText = 'display:flex!important;width:100%;min-height:38px;align-items:center;justify-content:center;margin-top:0;visibility:visible!important;opacity:1!important;position:relative;z-index:2';",
"    forgot.addEventListener('click', function () { openPasswordRecovery(); });",
"    form.appendChild(forgot);",
""
].join("\n");
source = source.replace(loginAnchor, forgotUI);
const modalAnchor = "  function openNewUser(done) {\n";
if (!source.includes(modalAnchor)) throw new Error('User-management UI insertion point not found.');
const recoveryUI = [
"  function openPasswordRecovery() {",
"    var users = listUsers();",
"    if (!users.length) { window.App.Toast('No user accounts are configured.'); return; }",
"    var master = field('Master (admin) password', 'password', { autocomplete: 'current-password' });",
"    var select = U.createEl('select', { className: 'form-input', required: true });",
"    users.forEach(function (u) { select.appendChild(U.createEl('option', { value: u.id, text: u.email })); });",
"    var userGroup = { input: select, group: U.createEl('div', { className: 'form-group' }, [U.createEl('label', { className: 'form-label' }, 'Account to recover'), select]) };",
"    var next = field('New password (min 8 characters)', 'password', { autocomplete: 'new-password', minLength: 8 });",
"    var confirm = field('Confirm new password', 'password', { autocomplete: 'new-password', minLength: 8 });",
"    modal('Recover account password', 'Verify your administrator master password, choose the account, and create a new sign-in password. Your financial records will not be changed.', 'Reset password', [master, userGroup, next, confirm], function () {",
"      if (next.input.value !== confirm.input.value) throw new Error('The new passwords do not match.');",
"      return resetUserPassword(master.input.value, select.value, next.input.value).then(function () { window.App.Toast('Password reset successfully. Sign in with the new password.'); });",
"    });",
"  }",
"",
""
].join("\n");
source = source.replace(modalAnchor, recoveryUI + modalAnchor);
const exportAnchor = "verifyMaster: verifyMaster, setupFirst: setupFirst, addUser: addUser, removeUser: removeUser,";
if (!source.includes(exportAnchor)) throw new Error('Auth API export anchor not found.');
source = source.replace(exportAnchor, "verifyMaster: verifyMaster, setupFirst: setupFirst, addUser: addUser, removeUser: removeUser, resetUserPassword: resetUserPassword,");
fs.writeFileSync(file, source, 'utf8');
if (!source.includes("text: 'Forgot password?'")) throw new Error('Visible password recovery control was not inserted.');\nfs.writeFileSync(file, source, 'utf8');\nconsole.log('Added and verified visible secure administrator-authorised password recovery UI and API.');
