// Make a self-contained static folder. No runtime fetches to a third-party CDN.
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
const modules = join(root, 'node_modules');
const copy = (from, to) => copyFileSync(join(root, from), join(out, to));
const core = 'tesseract.js-core';
const data = '@tesseract.js-data/eng';
for (const dir of ['ocr/core', 'ocr/lang', 'ocr/notices']) mkdirSync(join(out, dir), {recursive:true});
for (const file of ['index.html', 'icon.svg', 'manifest.webmanifest', 'sw.js']) copy(file, file);
for (const file of ['tesseract.min.js', 'worker.min.js']) copy('node_modules/tesseract.js/dist/'+file, 'ocr/'+file);
for (const variant of ['', '-simd', '-lstm', '-simd-lstm']) {
  for (const ext of ['wasm.js', 'wasm']) {
    const file = 'tesseract-core'+variant+'.'+ext;
    copy('node_modules/'+core+'/'+file, 'ocr/core/'+file);
  }
}
copy('node_modules/'+data+'/4.0.0_best_int/eng.traineddata.gz', 'ocr/lang/eng.traineddata.gz');
for (const [folder,label] of [['tesseract.js','tesseract-js'],[core,'tesseract-core'],[data,'english-data']]) {
  const files = readdirSync(join(modules,folder)).filter(name=>/^(licen[cs]e|notice|copying)(\.|$)/i.test(name));
  for (const file of files) copy('node_modules/'+folder+'/'+file,'ocr/notices/'+label+'-'+file);
}
writeFileSync(join(out,'START-HERE.txt'),[
  'GOATnote: photo reading bundle', '', 'Serve this folder from HTTPS or a trusted localhost origin.',
  'On a computer with Python: python -m http.server --bind 127.0.0.1 --directory dist 8000',
  'Then open http://127.0.0.1:8000 in your browser.',
  'No internet connection is required when the bundle is served locally.',
  'Notes remain in the current browser/origin. Export a backup before switching origins.',
  'Reading models and license notices are under ocr/. The photo is never uploaded.',
].join('\n')+'\n');
console.log('Built dist/ with the English reader and no CDN dependency.');
