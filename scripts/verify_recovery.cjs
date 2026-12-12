// Actual hosted recovery-token verification without sending email.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const { chromium, expect } = require(root + '/frontend/node_modules/@playwright/test');
const { createClient } = require(root + '/frontend/node_modules/@supabase/supabase-js');
const env = Object.fromEntries(fs.readFileSync(root + '/backend/.env', 'utf8').trim().split('\n').map(line => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]));
if (env.SUPABASE_URL !== 'https://nbylefpryatipeotqvis.supabase.co') throw Error('Use the authorized iRoutine project.');
const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let stage = "setup";
(async () => {
  let browser, id;
  try {
    const email = 'iroutine-recovery-' + crypto.randomUUID() + '@example.test';
    const oldPassword = crypto.randomBytes(24).toString('base64url');
    const newPassword = crypto.randomBytes(24).toString('base64url');
    const created = await admin.auth.admin.createUser({ email, password: oldPassword, email_confirm: true, user_metadata: { name: 'Disposable recovery verification' } });
    if (created.error) throw Error('Cannot create disposable recovery user');
    id = created.data.user.id;
    stage = 'generate token';
    const generated = await admin.auth.admin.generateLink({ type: 'recovery', email });
    if (generated.error) throw Error('Cannot generate recovery token');
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    const base = 'http://localhost:3100';
    stage = 'unauthenticated reset';
    await page.goto(base + '/auth/reset-password');
    await expect(page.getByRole('button', { name: 'Update password' })).toBeDisabled();
    const url = base + '/auth/confirm?type=recovery&token_hash=' + encodeURIComponent(generated.data.properties.hashed_token);
    stage = 'verify recovery token';
    await page.goto(url);
    await expect(page).toHaveURL(base + '/auth/reset-password');
    await page.getByLabel('New password', { exact: true }).fill(newPassword);
    await page.getByLabel('Confirm new password', { exact: true }).fill(newPassword);
    await expect(page.getByRole('button', { name: 'Update password' })).toBeEnabled();
    stage = 'update password';
    await page.getByRole('button', { name: 'Update password' }).click();
    await expect(page.getByRole('status')).toContainText('Your password has been updated', { timeout: 15000 });
    const publicClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    stage = 'reject old password';
    const oldLogin = await publicClient.auth.signInWithPassword({ email, password: oldPassword });
    if (!oldLogin.error) throw Error('Old password still accepted');
    stage = 'accept new password';
    const newLogin = await publicClient.auth.signInWithPassword({ email, password: newPassword });
    if (newLogin.error) throw Error('New password rejected');
    await publicClient.auth.signOut();
    stage = 'reject token replay';
    await page.goto(url);
    await expect(page).toHaveURL(base + '/auth/forgot-password?error=invalid_link');
    await expect(page.getByText('This email link is invalid or expired. Request a new one below.', { exact: true })).toBeVisible();
    stage = 'reject external redirect';
    await page.goto(base + '/auth/callback?next=https://example.com');
    await expect(page).toHaveURL(base + '/auth/forgot-password?error=invalid_link');
    console.log('PASS: unauthenticated reset blocked, hosted recovery token, password update, old password rejected, new password accepted, token replay rejected and external redirect rejected. Email delivery not tested.');
  } finally {
    if (browser) await browser.close();
    if (id) { const result = await admin.auth.admin.deleteUser(id); if (result.error) throw Error('Recovery test-user cleanup failed'); }
    console.log('Disposable recovery account cleaned up.');
  }
})().catch(e => { console.error('Recovery verification failed at: ' + stage); console.error(String(e.message).replace(/token_hash=[^&\s]+/g, 'token_hash=[REDACTED]').replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED]')); process.exitCode = 1; });
