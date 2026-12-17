'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const E=require('./analysis.js');
test('repeatable, complete synthetic records',()=>{
  const a=E.buildVisits(), b=E.buildVisits();
  assert.deepEqual(a,b); assert.ok(a.length>4000);
  assert.equal(new Set(a.map(x=>x.id)).size,a.length);
  assert.equal(new Set(a.map(x=>x.date)).size,28);
  for(const r of a) if(r.status==='Completed') assert.ok(r.stayMinutes>=r.waitMinutes); else assert.equal(r.waitMinutes,null);
});
test('percentiles, denominators and empty cohorts',()=>{
  const s=E.summarize([{status:'Completed',waitMinutes:10},{status:'Completed',waitMinutes:30},{status:'Left before seen',waitMinutes:null}]);
  assert.deepEqual(s,{arrivals:3,completed:2,left:1,leftRate:1/3,median:20,p90:28});
  assert.equal(E.summarize([]).leftRate,null); assert.equal(E.percentile([],0.5),null);
});
test('filter matches date/scope and daily totals',()=>{
  const rows=E.filterVisits(E.buildVisits(),{facility:'North',shift:'Evening',period:7});
  assert.ok(rows.every(x=>x.facility==='North'&&x.shift==='Evening'&&x.date>='2026-01-25'));
  const daily=E.byDate(rows); assert.equal(daily.length,7);
  assert.equal(daily.reduce((s,d)=>s+d.arrivals,0),rows.length);
  assert.equal(E.toCSV(rows).split('\r\n').length,rows.length+1);
});
test('page scripts load and filter/export the same cohort',()=>{
  const nodes={};
  const node=id=> nodes[id]??=( {value:'all',events:{},addEventListener(k,fn){this.events[k]=fn;}} );
  node('period').value='28';
  let downloaded, exported;
  const doc={getElementById:node,createElement:()=>({click(){downloaded=this.download;}})};
  const context=vm.createContext({document:doc,Blob,URL:{createObjectURL(b){exported=b;return 'blob:test';},revokeObjectURL(){}},setTimeout(fn){fn();}});
  const html=fs.readFileSync('index.html','utf8');
  for(const [,path] of html.matchAll(/<script src="\.\/([^"]+)"/g)) vm.runInContext(fs.readFileSync(path,'utf8'), context);
  const original=node('arrivals').textContent;
  node('facility').value='Central';node('shift').value='Evening';node('period').value='7';
  node('filters').events.change();
  const expected=E.filterVisits(E.buildVisits(),{facility:'Central',shift:'Evening',period:7});
  assert.notEqual(original,node('arrivals').textContent);
  assert.equal(node('arrivals').textContent,new Intl.NumberFormat('en-US').format(expected.length));
  assert.match(node('chart').innerHTML,/<svg/);
  assert.equal((node('daily').innerHTML.match(/<tr>/g)||[]).length,7);
  node('export').events.click();
  assert.equal(downloaded,'ed-patient-flow-synthetic.csv');
  return exported.text().then(s=>assert.equal(s,E.toCSV(expected)));
});
