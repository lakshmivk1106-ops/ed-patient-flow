'use strict';
const all = EDFlow.buildVisits();
const $ = id => document.getElementById(id);
const integer = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US', {style:'percent', maximumFractionDigits:1});
const minute = n => n === null ? 'Not available' : integer.format(Math.round(n)) + ' min';
const dayName = value => new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value + 'T12:00:00Z'));
let view = [];
function chart(days) {
  if (!days.length) return '<p>No encounters to chart.</p>';
  const width=700, height=225, left=45, top=15, bottom=194, right=684;
  const max=Math.max(10,Math.ceil(Math.max(...days.map(d=>d.arrivals))/10)*10);
  const step=(right-left)/days.length;
  let parts=[];
  const ticks=[0,.25,.5,.75,1];
  ticks.forEach(t=>{const y=bottom-(bottom-top)*t; parts.push('<line vector-effect="non-scaling-stroke" x1="'+left+'" x2="'+right+'" y1="'+y+'" y2="'+y+'" stroke="#405269"/><text x="'+(left-7)+'" y="'+(y+4)+'" fill="#acb6c6" text-anchor="end" font-size="12">'+Math.round(t*max)+'</text>');});
  const bar=Math.min(26,step*.72);
  days.forEach((d,i)=>{
    const x=left+i*step+(step-bar)/2;
    for(const [j,v,color] of [[0,d.arrivals,'#75dacf'],[1,d.completed,'#ff9d8c']]){
      const h=v/max*(bottom-top);
      parts.push('<rect x="'+(x+j*bar/2)+'" y="'+(bottom-h)+'" width="'+(bar/2-1)+'" height="'+h+'" rx="1" fill="'+color+'"/>');
    }
    if(i===0||i===days.length-1||i%Math.ceil(days.length/5)===0) parts.push('<text x="'+(x+bar/2)+'" y="'+(bottom+20)+'" fill="#acb6c6" text-anchor="middle" font-size="13">'+dayName(d.date)+'</text>');
  });
  return '<svg viewBox="0 0 '+width+' '+height+'" xmlns="http://www.w3.org/2000/svg" role="presentation">'+parts.join('')+'</svg>';
}
function render() {
  view=EDFlow.filterVisits(all,{facility:$('facility').value,shift:$('shift').value,period:$('period').value});
  const s=EDFlow.summarize(view), days=EDFlow.byDate(view);
  $('arrivals').textContent=integer.format(s.arrivals);
  $('completed').textContent=integer.format(s.completed);
  $('wait').textContent=minute(s.median);
  $('left').textContent=s.leftRate===null?'Not available':percent.format(s.leftRate);
  $('p90').textContent=minute(s.p90);
  $('context').textContent=integer.format(s.arrivals)+' synthetic encounters · '+days.length+' reporting days';
  $('chart').innerHTML=chart(days);
  $('daily').innerHTML=days.map(d=>'<tr><th scope="row">'+dayName(d.date)+'</th><td>'+integer.format(d.arrivals)+'</td><td>'+integer.format(d.completed)+'</td><td>'+minute(d.median)+'</td></tr>').join('');
}
$('filters').addEventListener('change',render);
$('filters').addEventListener('submit',event=>event.preventDefault());
$('export').addEventListener('click',()=>{
  const blob=new Blob([EDFlow.toCSV(view)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download='ed-patient-flow-synthetic.csv'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();
