const fs=require('fs');
const path=require('path');
const root=path.resolve(__dirname,'..');
const {chromium,expect}=require(root+'/frontend/node_modules/@playwright/test');
const {createClient}=require(root+'/frontend/node_modules/@supabase/supabase-js');
const crypto=require('crypto');
const env=Object.fromEntries(fs.readFileSync(root+'/backend/.env','utf8').trim().split('\n').map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
if(env.SUPABASE_URL !== 'https://nbylefpryatipeotqvis.supabase.co') throw Error('Use the authorized iRoutine test project.');
const admin=createClient(env.SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
(async()=>{
 let id,browser;
 try{
  const email='iroutine-browser-'+crypto.randomUUID()+'@example.test',password=crypto.randomBytes(24).toString('base64url');
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{name:'Browser verification'}});
  if(created.error) throw new Error('Test account creation failed: '+created.error.message); id=created.data.user.id;
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({timezoneId:'America/Chicago',viewport:{width:1280,height:900}});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:3100/auth/login');
  await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL('**/dashboard',{timeout:30000});
  await page.goto('http://localhost:3100/dashboard/decisions');
  await expect(page.getByRole('heading',{name:'Plan a deadline',exact:true})).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Add account',exact:true}).click();
  await page.getByLabel('Name',{exact:true}).fill('Checking verification');await page.getByLabel('Opening balance (USD)').fill('1000.00');
  await page.getByRole('button',{name:'Save record',exact:true}).click();await expect(page.getByRole('button',{name:'Edit Checking verification'})).toBeVisible();
  const dateAt=(days)=>{const d=new Date();d.setDate(d.getDate()+days);return d.toLocaleDateString('en-CA',{timeZone:'America/Chicago'})};
  await page.getByRole('button',{name:'Add payment',exact:true}).click();
  await page.getByLabel('Name',{exact:true}).fill('Synthetic obligation');await page.getByLabel('Type',{exact:true}).selectOption('expense');
  await page.getByLabel('Amount (USD)',{exact:true}).fill('1200.00');await page.getByLabel('Available / due date').fill(dateAt(2));
  await page.getByRole('button',{name:'Save record',exact:true}).click();await expect(page.getByRole('button',{name:'Edit Synthetic obligation'})).toBeVisible();
  await page.getByRole('button',{name:'Add action',exact:true}).click();await page.getByLabel('Name',{exact:true}).fill('Synthetic shift');
  await page.getByLabel('Start (your browser timezone)').fill(dateAt(1)+'T08:00');await page.getByLabel('End (your browser timezone)').fill(dateAt(1)+'T12:00');
  await page.getByLabel('Availability',{exact:true}).selectOption('true');await page.getByLabel('Net money received (USD)').fill('300.00');
  await page.getByLabel('Payment available date').fill(dateAt(1));await page.getByRole('button',{name:'Save record',exact:true}).click();
  await expect(page.getByRole('button',{name:'Edit Synthetic shift'})).toBeVisible();
  await page.getByRole('button',{name:'Calculate & compare',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your decision receipt'})).toBeVisible({timeout:20000});
  await expect(page.getByText('Baseline first falls short on '+dateAt(2)+'.',{exact:true})).toBeVisible();
  await expect(page.getByText(/No projected cash shortage.*\$100.00 at deadline/)).toBeVisible();
  await page.reload();await expect(page.getByRole('heading',{name:'Your decision receipt'})).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Edit Checking verification'}).click();await page.getByLabel('Opening balance (USD)').fill('900.00');await page.getByRole('button',{name:'Save record',exact:true}).click();
  await expect(page.getByText('Your inputs changed. This receipt is out of date. Calculate again before relying on it.',{exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  if(!await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))throw Error('Mobile horizontal overflow');
  await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:'/tmp/iroutine-authenticated-mobile.png',fullPage:true});
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Download receipt & inputs'}).click();const download=await downloadPromise;await download.saveAs('/tmp/iroutine-test-receipt.json');
  const receipt=JSON.parse(fs.readFileSync('/tmp/iroutine-test-receipt.json','utf8'));if(!receipt.inputs.state.accounts.length)throw Error('Receipt missing inputs');if(!receipt.stale || receipt.current_revision<=receipt.revision)throw Error('Downloaded receipt must reflect changed inputs');
  if(errors.length)throw Error('Browser errors: '+errors.join(';'));
  console.log('PASS: real browser login, account/payment/action save, shortage and feasible action comparison, receipt reload, stale protection, receipt download and mobile layout.');
 }finally{
  if(browser)await browser.close();
  if(id){const removed=await admin.auth.admin.deleteUser(id);if(removed.error)throw Error('Disposable browser account cleanup failed');console.log('Disposable browser account cleaned up.');}
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
