import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.match(/\/\/ BEGIN line review core[^\n]*\n([\s\S]*?)\/\/ END line review core\./)?.[1];
assert(source);
const {makeLineReview,cropForLine,applyLineReview}=new Function(source+
  '\nreturn {makeLineReview,cropForLine,applyLineReview};')();

const shape={offset:600,width:600,height:800,canvasWidth:300,canvasHeight:400};
const box={x0:20,y0:45,x1:176,y1:62};
const line=(text,bbox=box)=>({text,bbox,words:[{text:'word',confidence:55},{text:'x',confidence:81}]});
const tree=(...lines)=>[{paragraphs:[{lines}]}];
const draft=' echo\n\necho\nlast  ';
const rows=makeLineReview(draft,tree(line('echo'),line('echo'),line('last')),shape);
assert.deepEqual(rows.map(x=>x.span),[{start:1,end:5},{start:7,end:11},{start:12,end:16}]);
assert.deepEqual(rows[0].box,{x0:640,y0:90,x1:952,y1:124});
assert.equal(rows[0].score,55);
assert.deepEqual(cropForLine({x0:1,y0:1,x1:11,y1:13},100,100),{x:0,y:0,width:15,height:17});
const first=applyLineReview(draft,rows,0,'echo, first',40000);
assert.equal(first.text,' echo, first\n\necho\nlast  ');
assert.equal(first.rows[1].span.start,14);
const second=applyLineReview(first.text,first.rows,1,'[unclear]',40000);
assert.equal(second.text,' echo, first\n\n[unclear]\nlast  ');
assert.equal(second.rows[2].span.start,24);
assert(second.rows[0].checked&&second.rows[1].checked&&!second.rows[2].checked);
assert.equal(applyLineReview(draft.replace('echo','else'),rows,0,'no write',40000),null);
assert.equal(applyLineReview(draft,rows,0,'two\nlines',40000),null);
assert.equal(applyLineReview(draft,rows,0,'too long',13),null);
assert(makeLineReview('echo\nunknown\nlast',tree(line('echo'),line('last')),shape).every(r=>r.span===null));
assert(makeLineReview('last\necho',tree(line('echo'),line('last')),shape).every(r=>r.span===null));
assert.deepEqual(makeLineReview('echo',tree(line('echo',{...box,x1:999})),shape),[]);
assert.deepEqual(makeLineReview('echo',null,shape),[]);
console.log('Line review: source scaling, duplicate lines, exact updates, stale ranges, and refused mappings passed.');

const witnessSource=html.match(/\/\/ BEGIN retry witness core[^\n]*\n([\s\S]*?)\/\/ END retry witness core\./)?.[1];
assert(witnessSource);
const {safeRetryCrop,assessRetryText,retryCounts,chooseRetryMode,learnRetryModes}=new Function(witnessSource+
  '\nreturn {safeRetryCrop,assessRetryText,retryCounts,chooseRetryMode,learnRetryModes};')();
const target={span:{start:0,end:4},checked:false,box:{x0:3.5,y0:10.5,x1:32.5,y1:24.1}};
const neighbor={span:{start:5,end:9},checked:false,box:{x0:4,y0:25,x1:35,y1:38}};
assert.deepEqual(safeRetryCrop([target,neighbor],0,100,80).crop,{x:3,y:10,width:30,height:15});
assert.match(safeRetryCrop([target,{...neighbor,box:{...neighbor.box,y0:24.5}}],0,100,80).reason,/overlaps/);
assert.match(safeRetryCrop([{...target,checked:true},neighbor],0,100,80).reason,/reviewed/);
assert.match(safeRetryCrop([{...target,span:null},neighbor],0,100,80).reason,/no longer linked/);
assert.match(safeRetryCrop([target],0,30,80).reason,/no valid/);
assert.match(assessRetryText('first\nsecond').reason,/single/);
assert.match(assessRetryText('  ').reason,/usable/);
assert.deepEqual(assessRetryText('  second reading \n'),{text:'second reading'});
assert.deepEqual(retryCounts({original:-1,contrast:9999}),{original:0,contrast:1000});
const empty=retryCounts(null), once=learnRetryModes(empty,['contrast','contrast','bad']);
assert.deepEqual(once,{original:0,contrast:1},'one saved note, one vote per method');
assert.equal(chooseRetryMode(once),'original');
const twice=learnRetryModes(once,['contrast']);
assert.equal(chooseRetryMode(twice),'contrast');
assert.equal(chooseRetryMode(learnRetryModes(twice,['original','original'])),'contrast');
assert.deepEqual(chooseRetryMode({original:2,contrast:2}),'original');
console.log('Retry witness: checks source bounds and overlaps, protects reviewed lines, and learns only bounded preferences.');
