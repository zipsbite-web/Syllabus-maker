const $ = id => document.getElementById(id);
let selectedFiles = [];
let currentPlan = null;

async function checkStatus(){
  try{
    const r=await fetch('/api/status'); const s=await r.json();
    $('apiStatus').textContent=s.ready ? `AI کنکشن تیار • ${s.model}` : 'AI کنکشن سیٹ کرنا باقی ہے';
    $('apiStatus').style.color=s.ready?'#1c6a4a':'#9a6a20';
  }catch{$('apiStatus').textContent='سرور سے رابطہ نہیں';}
}
checkStatus();

$('pages').addEventListener('change', e=>{
  selectedFiles=[...e.target.files];
  $('preview').innerHTML='';
  selectedFiles.forEach((f,i)=>{
    const url=URL.createObjectURL(f), d=document.createElement('div');
    d.className='thumb'; d.innerHTML=`<img alt="صفحہ ${i+1}"><span>صفحہ ${i+1}</span>`;
    d.querySelector('img').src=url; $('preview').appendChild(d);
  });
  $('message').textContent=`${selectedFiles.length} تصاویر منتخب کی گئی ہیں۔`;
});

$('generate').addEventListener('click', async ()=>{
  if(!selectedFiles.length){$('message').textContent='پہلے کتاب کے صفحات کی تصاویر منتخب کریں۔';return;}
  if(!$('subject').value.trim() || !$('gradeA').value.trim()){$('message').textContent='مضمون اور جماعت A درج کرنا ضروری ہے۔';return;}
  const btn=$('generate'); btn.disabled=true; btn.textContent='✦ AI تصاویر پڑھ کر پلان بنا رہا ہے…';
  $('message').textContent='براہِ کرم انتظار کریں؛ صفحات کی تعداد کے مطابق کچھ وقت لگ سکتا ہے۔';
  const fd=new FormData();
  ['school','subject','gradeA','gradeB','month','chapter','daysPerWeek','notes'].forEach(k=>fd.append(k,$(k).value));
  selectedFiles.forEach(f=>fd.append('pages',f));
  try{
    const response=await fetch('/api/generate',{method:'POST',body:fd});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'پلان تیار نہیں ہو سکا۔');
    currentPlan=data.plan; renderPlan(currentPlan);
    $('results').classList.remove('hidden'); $('message').textContent='پلان تیار ہے۔ پرنٹ سے پہلے اس کا جائزہ ضرور لیں۔';
    $('results').scrollIntoView({behavior:'smooth'});
  }catch(err){$('message').textContent=err.message;}
  finally{btn.disabled=false;btn.textContent='✦ نصاب اور ڈیلی پلان تیار کریں';}
});

function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function list(items){if(!Array.isArray(items))return `<p>${esc(items||'—')}</p>`;return `<ul>${items.map(x=>`<li>${esc(typeof x==='string'?x:JSON.stringify(x))}</li>`).join('')}</ul>`;}
function makeTable(headers, rows){
  if(!Array.isArray(rows)||!rows.length)return '<p>کوئی ریکارڈ نہیں۔</p>';
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${headers.map(h=>`<td>${esc(row[h]??'—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function renderPlan(p){
  const root=$('planView'); root.innerHTML='';
  const add=(title,body)=>{const d=document.createElement('div');d.className='result-block';d.innerHTML=`<h3>${esc(title)}</h3>${body}`;root.appendChild(d);};
  add('بنیادی معلومات',`<p><b>چیپٹر:</b> ${esc(p.chapterTitle||p.chapter||'—')} &nbsp; <b>مضمون:</b> ${esc(p.subject||$('subject').value)} &nbsp; <b>جماعت:</b> ${esc(p.gradeA||$('gradeA').value)} / ${esc(p.gradeB||$('gradeB').value||'—')}</p><p>${esc(p.sourceSummary||'')}</p>`);
  add('کتاب سے حاصل شدہ مواد',list(p.chapterTopics||p.topics||[]));
  add('سیکھنے کے نتائج',list(p.learningOutcomes||p.outcomes||[]));
  add('نصاب کی پیش رفت',makeTable(['ہفتہ','سبق / موضوعات','آخری صفحہ / کام','باقی کام'],p.monthlySyllabus||p.syllabusWeeks||[]));
  add('40 منٹ کی تقسیم',makeTable(['منٹ','جماعت A','جماعت B'],p.periodStructure||[
    {منٹ:'0–3', 'جماعت A':'مشترکہ آغاز','جماعت B':'مشترکہ آغاز'},
    {منٹ:'3–18','جماعت A':'استاد کے ساتھ پڑھائی','جماعت B':'خاموش کام (پچھلا سبق)'},
    {منٹ:'18–33','جماعت A':'خاموش کام (آج کا سبق)','جماعت B':'استاد کے ساتھ پڑھائی'},
    {منٹ:'33–40','جماعت A':'کاپی چیک، ہدف، ہوم ورک','جماعت B':'کاپی چیک، ہدف، ہوم ورک'}
  ]));
  const days=p.dailyPlan||p.dailyLessons||[];
  if(days.length){
    const rows=days.map(d=>({
      'ہفتہ / دن':`${d.week||''} ${d.day||''}`,
      'جماعت A استاد کے ساتھ':d.gradeATeacher||d.classATeacher||d.teacherA||'—',
      'جماعت A خاموش کام':d.gradeAQuiet||d.classAQuiet||d.quietA||'—',
      'جماعت B استاد کے ساتھ':d.gradeBTeacher||d.classBTeacher||d.teacherB||'—',
      'جماعت B خاموش کام':d.gradeBQuiet||d.classBQuiet||d.quietB||'—',
      'ہدف':d.objective||d.target||'—',
      'گھر کا کام':d.homework||d.homeworkA||'—',
      'ٹیسٹ / ثبوت':d.assessment||d.evidence||'—'
    }));
    add('ماہانہ ڈیلی شیٹ — روزانہ تدریسی ریکارڈ',makeTable(['ہفتہ / دن','جماعت A استاد کے ساتھ','جماعت A خاموش کام','جماعت B استاد کے ساتھ','جماعت B خاموش کام','ہدف','گھر کا کام','ٹیسٹ / ثبوت'],rows));
  }
  if(p.oneClassPlan?.length)add('ایک جماعت کے لیے 40 منٹ کا متبادل',makeTable(['دن','دہرائی (5 منٹ)','استاد کی پڑھائی (15 منٹ)','بچوں کا کام (13 منٹ)','کاپی چیک / ہوم ورک (7 منٹ)'],p.oneClassPlan));
  add('کمزور بچوں کے اہداف اور بڈی سسٹم',list(p.supportPlan||p.weakLearnersPlan||[]));
  add('ٹیسٹ اور دہرائی',list(p.assessmentPlan||p.revisionPlan||[]));
  add('تنقیدی جائزہ اور نمائش',list(p.displayActivities||p.reflectionAndDisplay||[]));
  add('تصاویر / ماخذ سے متعلق نوٹس',list(p.uncertaintyNotes||p.imageNotes||[]));
}
$('print').onclick=()=>window.print();
$('save').onclick=()=>{
  if(!currentPlan)return;
  const blob=new Blob([JSON.stringify(currentPlan,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='pine-hills-monthly-plan.json';a.click();URL.revokeObjectURL(a.href);
};
$('copy').onclick=async()=>{if(currentPlan){await navigator.clipboard.writeText(JSON.stringify(currentPlan,null,2));$('message').textContent='JSON کاپی ہو گیا۔';}};
