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
  const pick=async(filename='synthetic-page.png')=>{
    await page.getByRole('button',{name:'+ Photo note',exact:true}).click();
    await page.locator('#pickImage').setInputFiles({name:filename,mimeType:'image/png',buffer:png});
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
  await page.locator('#photoText').fill('GOAT NOTE\nReviewed by an editor');
  await dialog.getByRole('button',{name:'Save as new note'}).click();
  const [record]=await notes();
  assert.equal(record.versions[0].text,'GOAT NOTE\nReviewed by an editor');
  assert.equal(record.photoSource.name,'synthetic-page.png');
  assert.match(record.photoSource.sha256,/^[0-9a-f]{64}$/i);
  assert(!JSON.stringify(record).includes('data:image'),'no original photo stored');
  await page.reload();
  assert.match(await page.locator('#sourceKind').innerText(),/Reviewed photo transcription/i);
  await pick('discard.png');
  await page.locator('#photoText').fill('not saved');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal((await notes()).length,1,'cancel creates no note');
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
  console.log('PASS: mobile-sized Chrome photo, real OCR, explicit save, reload, cancel, format check, missing-reader fallback, and no upload.');
}finally{
  await browser?.close();
  server.close();
}
