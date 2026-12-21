import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const types={html:'text/html',js:'text/javascript',wasm:'application/wasm',svg:'image/svg+xml',webmanifest:'application/manifest+json',gz:'application/gzip'};
let blockReader=false;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||(blockReader&&path.startsWith('ocr/'))){
    res.writeHead(404).end();return;
  }
  try{
    const file=await readFile(join(dist,path));
    res.writeHead(200,{'Content-Type':types[path.split('.').at(-1)]||'application/octet-stream'}).end(file);
  }catch{res.writeHead(404).end();}
}).listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({
    executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome', headless:true,
    args:['--no-sandbox'],
  });
  const context=await browser.newContext({viewport:{width:390,height:840},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const foreign=[], posted=[];
  await context.route('**/*',route=>{
    const req=route.request(),url=req.url();
    if(!url.startsWith(origin+'/')){foreign.push(url);return route.abort();}
    if(req.method()!=='GET'||req.postData()){posted.push(url);return route.abort();}
    return route.continue();
  });
  const page=await context.newPage();
  await page.goto(origin);
  const png=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1100;c.height=450;
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='black';ctx.font='bold 70px sans-serif';
    ctx.fillText('GOAT NOTE',95,145);ctx.fillText('Review before saving',95,280);
    return c.toDataURL('image/png').split(',')[1];
  }),'base64');
  const dialog=page.getByRole('dialog');
  const pick=async(filename='synthetic-page.png',buffer=png)=>{
    await page.getByRole('button',{name:'+ Photo note',exact:true}).click();
    await page.locator('#pickImage').setInputFiles({name:filename,mimeType:'image/png',buffer});
    await page.locator('#photoPreview').waitFor({state:'visible'});
  };
  const notes=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('goatnote-v1')||'{"notes":[]}').notes);
  await pick();
  assert.equal(await page.locator('#cameraImage').getAttribute('capture'),'environment');
  assert.equal((await notes()).length,0,'choosing a page creates no note');
  await dialog.getByRole('button',{name:'Read text',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#photoText').value.includes('GOAT NOTE'),{},{timeout:65000});
  assert.match(await page.locator('#photoText').inputValue(),/Review before saving/i);
  assert.equal((await notes()).length,0,'machine reading creates no note');
  await page.locator('#photoTitle').fill('Practice transcription');
  const lineButtons=page.locator('#lineChoices button');
  await lineButtons.first().waitFor({state:'visible'});
  assert.equal(await lineButtons.count(),2,'one button per OCR line');
  await lineButtons.first().click();
  assert.equal(await page.locator('#lineText').inputValue(),'GOAT NOTE');
  const sourceCrop=page.locator('#lineCrop');
  assert(await sourceCrop.isVisible());
  assert(await sourceCrop.evaluate(c=>c.height<450&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===0&&v<100)),'the crop contains source ink');
  await page.locator('#lineText').fill('GOAT NOTE, reviewed');
  assert(await page.locator('#savePhoto').isDisabled(),'save waits for the pending correction');
  await page.locator('#useLine').click();
  assert(await page.locator('#readLineAgain').isDisabled(),'human correction locks machine retries');
  assert(await page.locator('#readPhoto').isDisabled(),'whole-page retry cannot erase a reviewed line');
  await lineButtons.nth(1).click();
  await page.locator('#markUnclear').click();
  assert.match(await page.locator('#photoText').inputValue(),/^GOAT NOTE, reviewed\n+\[unclear\]$/);
  await dialog.getByRole('button',{name:'Save as new note'}).click();
  const [record]=await notes();
  assert.match(record.versions[0].text,/^GOAT NOTE, reviewed\n+\[unclear\]$/);
  assert.equal(record.photoSource.name,'synthetic-page.png');
  assert.match(record.photoSource.sha256,/^[0-9a-f]{64}$/i);
  assert(!JSON.stringify(record).includes('data:image'),'no original photo stored');
  await page.reload();
  assert.match(await page.locator('#sourceKind').innerText(),/Reviewed photo transcription/i);
  await pick('discard.png');
  await page.locator('#photoText').fill('not saved');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal((await notes()).length,1,'cancel creates no note');
  const spread=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=5400;c.height=600;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#ffc5c5';ctx.fillRect(0,0,2700,600);
    ctx.fillStyle='#eaf4ff';ctx.fillRect(2700,0,2700,600);
    ctx.fillStyle='black';ctx.font='bold 105px sans-serif';
    ctx.fillText('RIGHT HAND PAGE',2850,220);
    return c.toDataURL('image/png').split(',')[1];
  }),'base64');
  await pick('two-pages.png',spread);
  await page.locator('#photoRegion').selectOption('right');
  await dialog.getByRole('button',{name:'Read text',exact:true}).click();
  await lineButtons.first().waitFor({state:'visible'});
  await lineButtons.first().click();
  assert.match(await page.locator('#lineText').inputValue(),/RIGHT HAND PAGE/);
  const [red,,blue]=await sourceCrop.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data));
  assert(blue>red,'cropping a resized right page uses original right-hand pixels');
  await page.locator('#photoText').fill('Independent full edit');
  assert(await page.locator('#useLine').isDisabled(),'free-form edit invalidates old line anchors');
  assert(await sourceCrop.isVisible(),'original crop remains available');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal((await notes()).length,1,'right-page trial was not saved');

  const preferences=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('goatnote-reader-preference-v1')||'null'));
  const openRetry=async (useContrast=true)=>{
    await dialog.getByRole('button',{name:'Read text',exact:true}).click();
    await lineButtons.first().waitFor({state:'visible'});
    await lineButtons.first().click();
    if(!await page.locator('#retryTools').evaluate(e=>e.open))await page.locator('#retryTools summary').click();
    if(useContrast)await page.locator('#retryView').selectOption('contrast');
    const original=await page.locator('#photoText').inputValue();
    await page.locator('#readLineAgain').click();
    await page.locator('#retryResult').waitFor({state:'visible',timeout:50000});
    assert.match(await page.locator('#retryText').inputValue(),/GOAT NOTE/i);
    assert.equal(await page.locator('#photoText').inputValue(),original,'proposal cannot edit the draft');
    await page.locator('#useRetry').click();
    assert(await page.locator('#readLineAgain').isDisabled(),'accepted retry is locked as a human decision');
  };
  await pick('retry-cancel.png');
  await openRetry();
  assert.equal(await preferences(),null,'not yet saved');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal(await preferences(),null,'cancelled proposals do not teach');
  for(const name of ['trial-a.png','trial-b.png']){
    await pick(name);
    await openRetry();
    await dialog.getByRole('button',{name:'Save as new note'}).click();
  }
  assert.deepEqual(await preferences(),{original:0,contrast:2});
  await page.reload();
  const clockwise=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=375;c.height=900;
    const ctx=c.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.translate(c.width,0);ctx.rotate(Math.PI/2);
    ctx.fillStyle='black';ctx.font='bold 65px sans-serif';
    ctx.fillText('GOAT NOTE',65,145);
    return c.toDataURL('image/png').split(',')[1];
  }),'base64');
  await pick('held-out-rotation.png',clockwise);
  await dialog.getByRole('button',{name:'Rotate left'}).click();
  await page.waitForFunction(()=>document.querySelector('#photoPreview').naturalWidth===900);
  assert.equal(await page.locator('#retryPreference').textContent().then(t=>t.startsWith('Preferred: gentle contrast.')),true);
  await openRetry(false);
  assert.deepEqual(await preferences(),{original:0,contrast:2},'learning waits for a saved note');
  await dialog.getByRole('button',{name:'Save as new note'}).click();
  assert.equal((await notes())[0].photoSource.rotationQuarterTurns,3);
  assert.deepEqual(await preferences(),{original:0,contrast:3},'the learned mode was used and explicitly accepted');
  const storedNotes=(await notes()).length;
  await pick('forget-preference.png');
  await dialog.getByRole('button',{name:'Read text',exact:true}).click();
  await lineButtons.first().waitFor({state:'visible'});
  await lineButtons.first().click();
  if(!await page.locator('#retryTools').evaluate(e=>e.open))await page.locator('#retryTools summary').click();
  await page.locator('#resetRetryPreference').click();
  assert.equal(await preferences(),null,'forget clears only the learned mode');
  assert.equal((await notes()).length,storedNotes);
  await dialog.getByRole('button',{name:'Cancel'}).click();


  await page.getByRole('button',{name:'+ Photo note',exact:true}).click();
  await page.locator('#pickImage').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not PNG')});
  await page.waitForFunction(()=>document.querySelector('#photoStatus').textContent==='Choose a JPEG or PNG.');
  assert(await page.locator('#savePhoto').isDisabled());
  await dialog.getByRole('button',{name:'Cancel'}).click();
  blockReader=true;
  await page.reload();
  await pick('paste-fallback.png');
  await dialog.getByRole('button',{name:'Read text',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#photoStatus').textContent.includes('type or paste'));
  await page.locator('#photoText').fill('Transcribed manually');
  await dialog.getByRole('button',{name:'Save as new note'}).click();
  assert.equal((await notes())[0].versions[0].text,'Transcribed manually');
  assert.deepEqual(foreign,[],'no requests beyond the local host');
  assert.deepEqual(posted,[],'no photo uploads');
  console.log('PASS: mobile-sized Chrome photo, real OCR, right-page crop, line corrections, explicit save, reload, cancel, format check, missing-reader fallback, witnessed retry, rotation, local learning, and no upload.');
}finally{
  await browser?.close();
  server.close();
}
