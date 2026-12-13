(function(){
'use strict';
const A=window.KzoroAstro,T=window.KzoroTarot,LESSONS=window.KzoroAcademy;
const $=id=>document.getElementById(id);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GROUP_LABELS={main:'14 chính tinh',aux:'Phụ tinh',hoa:'Tứ Hóa',cycle:'Vòng Bác Sĩ / Thái Tuế',life:'Vòng Tràng Sinh',void:'Tuần · Triệt',year:'Lưu niên · Năm đang xem'};
const MEANINGS={
'Mệnh':'khí chất, cá tính và định hướng cuộc sống','Phụ Mẫu':'cha mẹ, người hướng dẫn và những nguồn nâng đỡ',
'Phúc Đức':'giá trị tinh thần, nền tảng gia phong và sự kết nối',
'Điền Trạch':'nhà cửa, sự an cư và không gian sống','Quan Lộc':'công việc, mục tiêu nghề nghiệp và trách nhiệm',
'Nô Bộc':'bạn bè, đồng nghiệp và mạng lưới hỗ trợ','Thiên Di':'môi trường bên ngoài, thay đổi và trải nghiệm',
'Tật Ách':'thử thách và chủ đề sức khỏe trong biểu tượng truyền thống',
'Tài Bạch':'nguồn lực và cách quản lý tiền bạc','Tử Tức':'sự nuôi dưỡng, con cái và điều ta vun đắp',
'Phu Thê':'tình cảm, sự đồng hành và những cam kết gắn bó',
'Huynh Đệ':'anh chị em và những kết nối thân cận'
};
const STAR_NOTES={
'Tử Vi':'tinh thần tổ chức và năng lực điều phối','Thiên Cơ':'sự linh hoạt, tư duy chiến lược','Thái Dương':'sự rõ ràng, ánh sáng và khả năng cho đi','Vũ Khúc':'kỷ luật, nguồn lực và tính thực tế','Thiên Đồng':'tính thích nghi, thiện chí và cảm xúc','Liêm Trinh':'nguyên tắc, ham học hỏi và sự chuyển biến',
'Thiên Phủ':'khả năng gìn giữ và ổn định','Thái Âm':'nội tâm, cảm nhận và sự tinh tế','Tham Lang':'ham tìm tòi, trải nghiệm và khát vọng','Cự Môn':'ngôn ngữ, phân tích và tranh luận','Thiên Tướng':'phối hợp và tinh thần hỗ trợ','Thiên Lương':'đạo lý, sự bảo vệ và trách nhiệm','Thất Sát':'quyết đoán và khả năng đối mặt thử thách','Phá Quân':'đổi mới, phá bỏ cách cũ và tái cấu trúc'
};
let activeRoute='home',currentChart=null,selectedPalace=null,starFilter='all',calendarMode='solar';
let aiFocus='tong_quan',lastAiTuviText='';
let tarotDeck='78',tarotSpread=1,drawnCards=[],readingText='',libraryFilter='major';
let activeCourse='tuvi',activeLesson=0,tarotStudyMode='lessons';
let flashFilter='major',flashDeck=[],flashIndex=0,flashFlipped=false;
let activeCaseIdx=0;

function toast(message){const box=$('toast');box.textContent=message;box.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>box.classList.remove('show'),3200);}
function route(name){activeRoute=['home','tuvi','tarot','academy','articles','admin'].includes(name)?name:'home';document.querySelectorAll('.view').forEach(v=>v.classList.toggle('hidden',v.dataset.view!==activeRoute));document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.route===activeRoute));$('main-nav').classList.remove('open');$('menu-button').setAttribute('aria-expanded','false');if(location.hash!==`#${activeRoute}`){try{history.replaceState(null,'',`#${activeRoute}`);}catch(e){}}window.scrollTo({top:0,behavior:'instant'});}
document.addEventListener('click',event=>{const link=event.target.closest('[data-route]');if(!link)return;event.preventDefault();if(link.dataset.course)chooseCourse(link.dataset.course);route(link.dataset.route);});
$('menu-button').addEventListener('click',()=>{const state=$('main-nav').classList.toggle('open');$('menu-button').setAttribute('aria-expanded',String(state));});
window.addEventListener('hashchange',()=>route(location.hash.slice(1)));

// Load clean Rider–Waite–Smith scans on the home hero.
[2,17,19].forEach((idx,i)=>{
 const img=document.querySelectorAll('.hero-deck img')[i];
 if(img)setCardImage(img,T.majors[idx]);
});

// Input preparation & Gregorian/lunar conversion.
for(let m=1;m<=12;m++)$('lunar-month').insertAdjacentHTML('beforeend',`<option value="${m}"${m===5?' selected':''}>Tháng ${m}</option>`);
A.CHI.forEach((chi,i)=>$('lunar-hour').insertAdjacentHTML('beforeend',`<option value="${i}"${i===2?' selected':''}>Giờ ${chi}</option>`));
function setCalendarMode(mode){calendarMode=mode;document.querySelectorAll('[data-calendar]').forEach(b=>b.classList.toggle('active',b.dataset.calendar===mode));$('solar-fields').classList.toggle('hidden',mode!=='solar');$('lunar-fields').classList.toggle('hidden',mode!=='lunar');refreshConvertedNote();}
function refreshConvertedNote(){
  const note=$('converted-note');
  if(calendarMode==='solar'){
    const raw=$('solar-date').value,time=$('solar-time').value;
    if(!raw||!time){note.textContent='Hãy nhập đủ ngày và giờ sinh.';return;}
    const [yy,mm,dd]=raw.split('-').map(Number),[hh]=time.split(':').map(Number);
    const lunar=A.solarToLunar(dd,mm,yy),hour=A.chiHour(hh);
    note.innerHTML=`<b>Dương → Âm (GMT+7):</b> Ngày ${lunar.day}/${lunar.month}/${lunar.year}${lunar.isLeap?' (tháng nhuận)':''} · Giờ ${A.CHI[hour]} (${time})`;
  }else{
    const day=Number($('lunar-day').value),month=Number($('lunar-month').value),year=Number($('lunar-year').value),leap=$('lunar-leap').checked;
    const date=A.lunarToSolar(day,month,year,leap);
    note.innerHTML=date?`<b>Âm → Dương (GMT+7):</b> ${date.day}/${date.month}/${date.year} · Giờ ${A.CHI[Number($('lunar-hour').value)]}`:'Thông tin âm lịch chưa hợp lệ hoặc tháng nhuận không có trong năm này.';
  }
}
document.querySelectorAll('[data-calendar]').forEach(btn=>btn.addEventListener('click',()=>setCalendarMode(btn.dataset.calendar)));
['solar-date','solar-time','lunar-day','lunar-month','lunar-year','lunar-hour','lunar-leap'].forEach(id=>{['input','change'].forEach(evt=>$(id).addEventListener(evt,refreshConvertedNote))});
refreshConvertedNote();

// Visual grid for 12 palaces.
const CELL_POS={5:[1,1],6:[1,2],7:[1,3],8:[1,4],4:[2,1],9:[2,4],3:[3,1],10:[3,4],2:[4,1],1:[4,2],0:[4,3],11:[4,4]};
function getVisibleStars(p){const stars=p.stars||[];return stars.filter(s=>starFilter==='all'||starFilter==='aux'?(starFilter==='all'||['aux','hoa','void'].includes(s.group)):starFilter==='cycle'?['cycle','life'].includes(s.group):s.group===starFilter);}
function renderBoard(){
 const board=$('palace-board');board.querySelectorAll('.palace-cell').forEach(el=>el.remove());
 for(let index=0;index<12;index++){
  const p=currentChart?.palaces[index]||{idx:index,chi:A.CHI[index],element:A.HANH[index],name:'Chưa an cung',stars:[]};
  const node=document.createElement('button');const [r,c]=CELL_POS[index];node.type='button';node.className=`palace-cell${index===currentChart?.menh?' is-menh':''}${index===currentChart?.than?' is-than':''}${index===selectedPalace?' selected':''}`;node.style.gridRow=r;node.style.gridColumn=c;
  const visible=getVisibleStars(p);const rank={main:0,hoa:1,aux:2,year:3,cycle:4,life:5,void:6};visible.sort((a,b)=>rank[a.group]-rank[b.group]);
  const max=6;
  node.innerHTML=`<div class="palace-cell-top"><span class="chi">${p.chi} · ${p.element}</span><span class="chi">${index===currentChart?.menh?'MỆNH':''}</span></div><div class="palace-title">${p.name}</div><div class="palace-stars">${visible.slice(0,max).map(st=>`<span class="star-pill ${st.group}">${st.name}${st.brightness?` <small>(${st.brightness.rank})</small>`:''}</span>`).join('')}</div>${visible.length>max?`<span class="extra-stars">+ ${visible.length-max} sao khác</span>`:''}${p.decade?`<span class="palace-age">${p.decade.startAge}–${p.decade.endAge} tuổi${index===currentChart?.minorPos?' · TIỂU HẠN':''}</span>`:''}`;
  node.addEventListener('click',()=>selectPalace(index));board.appendChild(node);
 }
 if(currentChart){
  const c=currentChart;
  $('chart-center').innerHTML=`<div class="center-sigil">☯</div><h3>${escape(c.yearName)}</h3><span>Ngày ${c.day} · Tháng ${c.month}${c.isLeap?' nhuận':''} · Giờ ${A.CHI[c.hour]}</span><span>${c.cuc.name}</span><small class="center-extra">${escape($('person-name').value.trim()||'Lá số cá nhân')}</small>`;
 }else $('chart-center').innerHTML='<div class="center-sigil">✷</div><h3>LÁ SỐ KZORO</h3><span>Chưa có thông tin</span>';
}
function selectPalace(index){selectedPalace=index;renderBoard();renderInspector();}

function fiveElementRelation(birthElement,cucElement){
 const sinh={'Mộc':'Hỏa','Hỏa':'Thổ','Thổ':'Kim','Kim':'Thủy','Thủy':'Mộc'};
 const khac={'Mộc':'Thổ','Thổ':'Thủy','Thủy':'Hỏa','Hỏa':'Kim','Kim':'Mộc'};
 if(birthElement===cucElement)return 'Mệnh và Cục đồng hành';
 if(sinh[birthElement]===cucElement)return 'Mệnh sinh Cục';
 if(sinh[cucElement]===birthElement)return 'Cục sinh Mệnh';
 if(khac[birthElement]===cucElement)return 'Mệnh khắc Cục';
 if(khac[cucElement]===birthElement)return 'Cục khắc Mệnh';
 return 'Quan hệ ngũ hành cần đối chiếu';
}
function interpretPalaceRules(p){
 const names=new Set(p.stars.map(x=>x.name));
 const output=[];
 const add=(heading,text)=>output.push({heading,text});
 if(!p.stars.some(s=>s.group==='main'))add('Vô chính diệu','Cung không có chính tinh gốc. Khi nghiên cứu truyền thống cần so thêm sao ở đối cung và các cung tam hợp.');
 if(names.has('Tử Vi')){
   const supports=['Tả Phụ','Hữu Bật','Thiên Khôi','Thiên Việt','Văn Xương','Văn Khúc'].filter(n=>names.has(n));
   if(supports.length)add('Tử Vi hội sao trợ lực',`Có ${supports.join(', ')} đi cùng Tử Vi. Đây là tổ hợp tốt về khả năng tổ chức, học hỏi và sự hỗ trợ.`);
   if(names.has('Địa Không')||names.has('Địa Kiếp'))add('Tử Vi đi cùng Không/Kiếp','Không và Kiếp là yếu tố biến động mạnh khi đi cùng Tử Vi; cần xét thêm cát tinh chế hóa và toàn cục lá số.');
 }
 const four=['Hóa Lộc','Hóa Quyền','Hóa Khoa','Hóa Kỵ'].filter(n=>names.has(n));
 if(four.length)add('Tứ Hóa tại cung',`Các sao ${four.join(', ')} hiện ở cung này. Tứ Hóa là lớp ý nghĩa chuyển hóa cần phối với chính tinh và tam hợp/xung chiếu.`);
 if(names.has('Tuần')||names.has('Triệt'))add('Tuần / Triệt án ngữ','Tuần và Triệt điều chỉnh sức thể hiện của các sao đồng cung, cần xem cùng độ sáng và tổ hợp.');
 const yearStars=p.stars.filter(x=>x.group==='year').map(x=>x.name);
 if(yearStars.length)add(`Lưu niên ${currentChart.viewYear}`,`Năm xem có ${yearStars.join(', ')} tại đây. Đây là lớp sao năm đang xem, khác với các sao gốc của lá số.`);
 return output;
}
function renderInspector(){
 const panel=$('palace-details');
 if(!currentChart){panel.innerHTML='<span class="section-label">✧ THÔNG TIN CUNG</span><div class="details-symbol">☯</div><h3>Khám phá 12 cung</h3><p>Lập lá số rồi chọn một ô để xem chính tinh, phụ tinh, độ sáng, tam hợp, xung chiếu và đại hạn.</p>';return;}
 const p=currentChart.palaces[selectedPalace??currentChart.menh];
 const main=p.stars.filter(x=>x.group==='main');
 const groups=['main','hoa','aux','year','cycle','life','void'];
 const content=window.KzoroContent;
 const sections=groups.map(group=>{
   const items=p.stars.filter(x=>x.group===group);
   return items.length?`<div class="details-subhead">${GROUP_LABELS[group]} · ${items.length}</div><div class="details-list">${items.map(x=>`<span class="star-pill ${group}" title="${escape(x.detail||'')}">${escape(x.name)} ${x.brightness?`<small class="brightness-rank">${x.brightness.label}</small>`:''}</span>`).join('')}</div>`:'';
 }).join('');
 const mainDesc=main.length?main.map(x=>{
   const override=content?.interpretation('star',x.name,'general');
   const bright=x.brightness?` (${x.brightness.label})`:'';
   return `<div class="reading-rule"><strong>${escape(x.name)}${bright}</strong><p>${escape(override?.body||STAR_NOTES[x.name]||'Cần xem trong toàn cục lá số.')}</p></div>`;
 }).join(''):'<p>Cung vô chính diệu, cần xét chính tinh ở cung xung chiếu và tam hợp thay vì kết luận riêng cung này.</p>';
 const palaceOverride=content?.interpretation('palace',p.name,'general');
 const pairOverrides=main.map(x=>({star:x.name,override:content?.interpretation('pair',`${p.name}|${x.name}`,'general')})).filter(x=>x.override);
 const otherPositions=[(p.idx+4)%12,(p.idx+8)%12];
 const cross=(p.idx+6)%12;
 const related=otherPositions.map(i=>`${currentChart.palaces[i].name} (${A.CHI[i]})`).join(' · ');
 const pairHtml=pairOverrides.length?`<div class="details-subhead">✦ LUẬN GIẢI TỔ HỢP CUNG – SAO</div>${pairOverrides.map(x=>`<div class="reading-rule"><strong>${escape(x.star)}</strong><p>${proseText(x.override.body)}</p></div>`).join('')}`:'';
 const approved=content?.approvedMarkup('palace',p.name,'general')||'';
 const ruleHtml=interpretPalaceRules(p).map(x=>`<div class="reading-rule"><strong>${escape(x.heading)}</strong><p>${escape(x.text)}</p></div>`).join('');
 panel.innerHTML=`<span class="section-label">✧ CUNG ${p.chi.toUpperCase()} · ${p.element.toUpperCase()}</span>
 <div class="details-symbol">${p.idx===currentChart.menh?'☯':p.idx===currentChart.than?'✦':'✺'}</div>
 <h3>Cung ${escape(p.name)}</h3>
 <p>${palaceOverride?proseText(palaceOverride.body):`Trong Tử Vi, cung này thường gắn với ${MEANINGS[p.name]}. Các sao nên được xét trong toàn cục lá số.`}</p>
 <div class="related-positions"><strong>Tam hợp:</strong> ${related}<br><strong>Xung chiếu:</strong> ${currentChart.palaces[cross].name} (${A.CHI[cross]})</div>
 <div class="detail-line"></div>${sections}
 <div class="detail-line"></div><div class="details-subhead">✦ CHÍNH TINH VÀ LUẬN GIẢI</div>${mainDesc}
 ${pairHtml}
 ${ruleHtml?`<div class="details-subhead">✧ PHỐI HỢP SAO THEO QUY TẮC</div>${ruleHtml}`: ''}
 <p>${p.decade?`Đại hạn: <b>${p.decade.startAge}–${p.decade.endAge} tuổi.</b>`:''} ${p.idx===currentChart.minorPos?`Tiểu hạn năm ${currentChart.viewYear} đi qua cung này.`:''}</p>
 ${approved}
 <div class="studio-button-row" style="margin-top:12px">
   <button type="button" class="button primary compact" id="ai-this-palace">✦ Luận cung ${escape(p.name)} bằng AI</button>
   <button type="button" class="button outline compact" id="contribute-palace">✎ Đóng góp</button>
 </div>`;
 $('contribute-palace').addEventListener('click',()=>{
   if(!content)return alert('Để gửi đóng góp, vui lòng chạy máy chủ Kzoro Studio.');
   content.openContribution('palace',p.name,'general',`Tử Vi · Cung ${p.name}`);
 });
 $('ai-this-palace').addEventListener('click',()=>{
   setAIFocus('cung');
   $('tuvi-ai-section').scrollIntoView({behavior:'smooth',block:'start'});
   runTuViAI();
 });
}
function proseText(text){return escape(text).replace(/\r?\n/g,'<br>');}
function renderSummary(){
 const c=currentChart;
 $('astro-summary').classList.add('result-ready');
 $('astro-summary').innerHTML=`<span class="section-label">✧ LÁ SỐ ĐÃ LẬP</span><div class="result-person">${escape($('person-name').value.trim()||'Lá số cá nhân')}</div><div class="result-year">${c.yearName} · Âm lịch ${c.day}/${c.month}/${c.year}${c.isLeap?' (nhuận)':''} · Giờ ${A.CHI[c.hour]} · ${c.gender==='female'?'Nữ':'Nam'}</div><div class="result-info-grid"><div class="info-tile"><label>CUNG MỆNH</label><strong>${A.CHI[c.menh]}</strong><small>Hành ${A.HANH[c.menh]}</small></div><div class="info-tile"><label>THÂN CƯ</label><strong>${c.thanCu}</strong><small>${A.CHI[c.than]}</small></div><div class="info-tile"><label>NGŨ HÀNH CỤC</label><strong>${c.cuc.name}</strong><small>Gốc Nạp Âm</small></div><div class="info-tile"><label>SAO TỬ VI</label><strong>${A.CHI[c.tuvi]}</strong><small>Thiên Phủ: ${A.CHI[c.phu]}</small></div></div><div class="result-status">Ngũ Hành nạp âm: <b>${c.na.element}</b> · Cục: <b>${c.cuc.element}</b> · <b>${fiveElementRelation(c.na.element,c.cuc.element)}</b>. Sẵn sàng luận giải chuyên sâu bằng AI kết hợp kho tri thức NotebookLM.</div><div class="decor-line"></div><div class="mini-orbs"><span>☼</span><span>☽</span><span>✦</span><span>☷</span></div>`;
 const info=[['MỆNH',A.CHI[c.menh],`Hành ${A.HANH[c.menh]}`],['THÂN',A.CHI[c.than],`Cư ${c.thanCu}`],['CỤC',c.cuc.name,'Phép nạp âm'],['CHÍNH TINH','14 sao',`${c.stars.filter(x=>x.group==='main').length} vị trí chính tinh`]];
 $('chart-stats').innerHTML=info.map(x=>`<div class="chart-stat"><label>${x[0]}</label><strong>${x[1]}</strong><span>${x[2]}</span></div>`).join('');
}
function renderPeriods(){
 const c=currentChart;
 $('period-overview').innerHTML=[['NĂM ĐANG XEM',String(c.viewYear),`Tuổi mụ ${c.age} · ${A.yearName(c.viewYear)}`],['ĐẠI HẠN',c.major?`${c.major.startAge}–${c.major.endAge} tuổi`:'Chưa vào Đại hạn',c.major?`Cung ${c.palaces[c.major.pos].name} · ${A.CHI[c.major.pos]}`:`Khởi từ ${c.cuc.number} tuổi`],['TIỂU HẠN',A.CHI[c.minorPos],`Cung ${c.currentPalace} · ${c.viewYear}`]].map(x=>`<div class="period-card"><small>${x[0]}</small><strong>${x[1]}</strong><span>${x[2]}</span></div>`).join('');
 $('decade-grid').innerHTML=c.decade.map(item=>`<div class="decade-item ${c.major?.pos===item.pos?'current':''}"><small>CUNG ${A.CHI[item.pos].toUpperCase()}</small><strong>${item.startAge}–${item.endAge}</strong><span>${c.palaces[item.pos].name}</span></div>`).join('');
}

// ---------- AI Tu Vi Serialization & Execution ----------
function serializeChartForAI(){
  const c=currentChart;
  return {
    personName:$('person-name').value.trim()||'Lá số cá nhân',
    gender:c.gender,
    day:c.day,month:c.month,year:c.year,isLeap:!!c.isLeap,
    yearName:c.yearName,
    hourChi:A.CHI[c.hour],
    menhChi:A.CHI[c.menh],
    menhElement:A.HANH[c.menh],
    thanChi:A.CHI[c.than],
    thanCu:c.thanCu,
    napAmElement:c.na.element,
    cucName:c.cuc.name,
    relation:fiveElementRelation(c.na.element,c.cuc.element),
    viewYear:c.viewYear,
    age:c.age,
    majorSummary:c.major?`${c.major.startAge}–${c.major.endAge} tuổi tại cung ${c.palaces[c.major.pos].name} (${A.CHI[c.major.pos]})`:'',
    minorSummary:`Cung ${c.currentPalace} (${A.CHI[c.minorPos]})`,
    palaces:c.palaces.map(p=>({
      name:p.name,
      chi:p.chi,
      element:p.element,
      isMenh:p.idx===c.menh,
      isThan:p.idx===c.than,
      isMinor:p.idx===c.minorPos,
      decadeRange:p.decade?`${p.decade.startAge}–${p.decade.endAge}`:'',
      mainStars:p.stars.filter(s=>s.group==='main').map(s=>s.brightness?`${s.name} (${s.brightness.label})`:s.name),
      hoaStars:p.stars.filter(s=>s.group==='hoa').map(s=>s.name),
      voidStars:p.stars.filter(s=>s.group==='void').map(s=>s.name),
      auxStars:p.stars.filter(s=>['aux','cycle','life'].includes(s.group)).map(s=>s.name),
      yearStars:p.stars.filter(s=>s.group==='year').map(s=>s.name)
    }))
  };
}

function setAIFocus(val){
  aiFocus=val;
  document.querySelectorAll('[data-ai-focus]').forEach(b=>b.classList.toggle('active',b.dataset.aiFocus===val));
}
document.querySelectorAll('[data-ai-focus]').forEach(btn=>btn.addEventListener('click',()=>setAIFocus(btn.dataset.aiFocus)));
$('jump-tuvi-ai').addEventListener('click',()=>{
  if(!currentChart){toast('Hãy lập lá số trước rồi dùng Luận giải AI.');return;}
  $('tuvi-ai-section').scrollIntoView({behavior:'smooth',block:'start'});
});

async function runTuViAI(){
  if(!currentChart){toast('Vui lòng lập lá số Tử Vi trước khi luận giải bằng AI.');return;}
  const content=window.KzoroContent;
  if(!content||!content.online()){toast('Cần chạy máy chủ Python (python server.py run) để sử dụng AI.');return;}
  const btn=$('run-tuvi-ai');
  const loading=$('tuvi-ai-loading');
  const wrap=$('tuvi-ai-result-wrap');
  const palaceName=currentChart.palaces[selectedPalace??currentChart.menh]?.name||'Mệnh';
  btn.disabled=true;
  loading.classList.remove('hidden');
  wrap.classList.add('hidden');
  try{
    const res=await content.interpretTuViAI({
      chart:serializeChartForAI(),
      focus:aiFocus,
      palace_name:palaceName,
      question:$('tuvi-ai-question').value.trim()
    });
    lastAiTuviText=res.interpretation||'';
    const srcChips=(res.sources||[]).map(s=>`<span class="source-chip" title="${escape(s.source)}">📓 ${escape(s.title)}</span>`).join('');
    $('tuvi-ai-sources').innerHTML=`<div class="sources-label">${res.configured?`✦ Luận giải bởi <b>${escape(res.model)}</b> · Tham chiếu NotebookLM “${escape(res.notebook_name)}”`:'ⓘ Chế độ tổng hợp cục bộ (chưa nhập API Key)'}</div><div class="source-chips">${srcChips}</div>`;
    $('tuvi-ai-output').innerHTML=content.formatMarkdown(lastAiTuviText);
    wrap.classList.remove('hidden');
    $('copy-tuvi-ai').classList.remove('hidden');
    toast(res.configured?'Đã hoàn tất luận giải Tử Vi bằng AI.':'Đã tạo bản tóm tắt theo kho tri thức NotebookLM.');
  }catch(err){
    toast(err.message||'Không thể gọi AI luận giải.');
  }finally{
    btn.disabled=false;
    loading.classList.add('hidden');
  }
}
$('run-tuvi-ai').addEventListener('click',runTuViAI);
$('copy-tuvi-ai').addEventListener('click',async()=>{
  if(!lastAiTuviText)return;
  try{await navigator.clipboard.writeText(lastAiTuviText);toast('Đã sao chép bài luận giải AI.');}
  catch{toast('Không thể sao chép trên trình duyệt này.');}
});

$('birth-form').addEventListener('submit',event=>{
 event.preventDefault();let data;
 const viewYear=Number($('view-year').value);
 try{
  if(calendarMode==='solar'){
    const raw=$('solar-date').value,time=$('solar-time').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||!/^\d{2}:\d{2}$/.test(time))throw new Error('Bạn chưa điền đủ ngày hoặc giờ sinh');
    const [year,month,day]=raw.split('-').map(Number),hours=Number(time.slice(0,2));
    if(year<1900||year>2100)throw new Error('Năm sinh hỗ trợ 1900–2100');
    const lunar=A.solarToLunar(day,month,year);
    data={...lunar,hour:A.chiHour(hours)};
  }else{
    data={day:Number($('lunar-day').value),month:Number($('lunar-month').value),year:Number($('lunar-year').value),isLeap:$('lunar-leap').checked,hour:Number($('lunar-hour').value)};
    if(!A.lunarToSolar(data.day,data.month,data.year,data.isLeap))throw new Error('Ngày âm lịch không tồn tại hoặc tháng nhuận không hợp lệ');
  }
  currentChart=A.buildChart({...data,gender:$('gender').value,viewYear});
  selectedPalace=currentChart.menh;renderSummary();renderBoard();renderInspector();renderPeriods();
  $('tuvi-ai-result-wrap').classList.add('hidden');
  $('astro-results').scrollIntoView({behavior:'smooth',block:'start'});toast('Đã lập lá số với 14 chính tinh và các nhóm phụ tinh.');
 }catch(err){toast(err.message||'Không thể lập lá số. Hãy kiểm tra dữ liệu nhập.');}
});
$('print-chart').addEventListener('click',()=>currentChart?window.print():toast('Hãy lập lá số trước khi in.'));
document.querySelectorAll('[data-star-filter]').forEach(b=>b.addEventListener('click',()=>{starFilter=b.dataset.starFilter;document.querySelectorAll('[data-star-filter]').forEach(n=>n.classList.toggle('active',n===b));renderBoard();}));
renderBoard();renderInspector();

// ---------- Authentic RWS Images & Tarot Studio ----------
function setCardImage(img,card){
  img.alt=`${card.name} — Rider–Waite–Smith Tarot`;
  img.loading='lazy';
  img.decoding='async';
  const stem=card.remoteImage?.split('/').pop()||'';
  const highLocal=stem?`assets/cards/${stem}`:null;
  const cdn=card.remoteImage?card.remoteImage.replace('https://raw.githubusercontent.com/mixvlad/TarotCards/main/','https://cdn.jsdelivr.net/gh/mixvlad/TarotCards@main/'):null;
  // Prefer local high-res JPG first if present so offline/local server loads instantaneously!
  const sources=[highLocal,card.remoteImage,cdn,card.localImage].filter((x,i,a)=>x && a.indexOf(x)===i);
  let i=0;
  img.addEventListener('error',()=>{
    i++;
    if(i<sources.length){img.src=sources[i];return;}
    const fallback=document.createElement('div');
    fallback.className='image-fallback';
    fallback.innerHTML=`<i>✧</i><span>${escape(card.name)}</span><small>Không tải được ảnh.</small>`;
    img.replaceWith(fallback);
  });
  img.src=sources[0]||'';
}
function findCardById(id){return T.ALL.find(c=>c.id===id)||T.ALL[0];}
function randomInt(max){if(window.crypto?.getRandomValues){const buff=new Uint32Array(1);crypto.getRandomValues(buff);return buff[0]%max;}return Math.floor(Math.random()*max);}
function pickCards(size,deck){const arr=[...(deck==='78'?T.ALL:T.majors)];const chosen=[];for(let i=0;i<size;i++){const j=randomInt(arr.length);const card=arr.splice(j,1)[0];chosen.push({...card,reversed:randomInt(100)<32});}return chosen;}
for(const el of document.querySelectorAll('[data-deck]'))el.addEventListener('click',()=>{tarotDeck=el.dataset.deck;document.querySelectorAll('[data-deck]').forEach(btn=>btn.classList.toggle('active',btn===el));});
for(const el of document.querySelectorAll('[data-spread]'))el.addEventListener('click',()=>{tarotSpread=Number(el.dataset.spread);document.querySelectorAll('[data-spread]').forEach(btn=>btn.classList.toggle('active',btn===el));});
const POSITIONS_3=['Background','Challenge','Guidance'];
function tarotMeaning(card){
  const orientation=card.reversed?'reversed':'upright';
  const owned=window.KzoroContent?.interpretation('tarot',card.id,orientation);
  return owned?.body||(card.reversed?card.reversed:card.upright);
}
function renderTarotReading(){
  const content=window.KzoroContent;
  if(!drawnCards.length)return;
  const message=$('tarot-question').value.trim();
  $('reading-grid').innerHTML=drawnCards.map((card,i)=>{
    const orientation=card.reversed?'reversed':'upright';
    const owned=content?.interpretation('tarot',card.id,orientation);
    const notes=content?.approvedMarkup('tarot',card.id,orientation)||'';
    return `<article class="reading-item"><span class="reading-number">${tarotSpread===1?'YOUR MESSAGE':POSITIONS_3[i]}</span><h3>${escape(card.name)}</h3><span class="reading-state">${card.reversed?'Reversed':'Upright'} · ${card.arcana}</span><p>${proseText(tarotMeaning(card))}</p><blockquote>✦ ${escape(card.reflection)}</blockquote>${owned?'<small class="owner-note">✦ Luận giải từ Kzoro Studio</small>':''}${notes}<button class="button outline compact contribute-trigger" data-contribute-tarot="${escape(card.id)}" data-orientation="${orientation}">✎ Đóng góp luận giải</button></article>`;
  }).join('');
  $('reading-grid').querySelectorAll('[data-contribute-tarot]').forEach(button=>button.addEventListener('click',()=>{
    const card=drawnCards.find(x=>x.id===button.dataset.contributeTarot);
    content?.openContribution('tarot',card.id,button.dataset.orientation,`${card.name} · ${button.dataset.orientation}`);
  }));
  readingText=(message?`Câu hỏi: ${message}\n\n`:'')+drawnCards.map((c,i)=>`${tarotSpread===1?'Message':POSITIONS_3[i]} — ${c.name} (${c.reversed?'Reversed':'Upright'})\n${tarotMeaning(c)}\n${c.reflection}`).join('\n\n');
}
function drawTarot(){
 drawnCards=pickCards(tarotSpread,tarotDeck);const target=$('tarot-cards');target.innerHTML='';const message=$('tarot-question').value.trim();
 $('tarot-stage').classList.add('has-cards');$('stage-title').textContent=tarotSpread===1?'One card, one insight.':'A story in three cards.';
 drawnCards.forEach((card,i)=>{const wrap=document.createElement('div');wrap.className='tarot-card-wrap';wrap.innerHTML=`<span class="tarot-position">${tarotSpread===1?'YOUR MESSAGE':POSITIONS_3[i]}</span><div class="tarot-card-face ${card.reversed?'reversed':''}"></div><strong>${escape(card.name)}</strong><small>${card.reversed?'Reversed':'Upright'}</small>`;const img=document.createElement('img');setCardImage(img,card);wrap.querySelector('.tarot-card-face').append(img);target.append(wrap);});
 $('stage-description').textContent=message?`Chủ đề: “${message}”`:'Hãy đọc mỗi lá như một biểu tượng gợi mở.';
 $('tarot-reading').classList.remove('hidden');
 renderTarotReading();
 $('tarot-reading').scrollIntoView({behavior:'smooth',block:'start'});toast(`Đã rút ${drawnCards.length} lá bài RWS.`);
}
$('draw-cards').addEventListener('click',drawTarot);
$('copy-reading').addEventListener('click',async()=>{if(!readingText)return;try{await navigator.clipboard.writeText(readingText);toast('Đã sao chép luận giải.');}catch{const ta=document.createElement('textarea');ta.value=readingText;document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?'Đã sao chép.':'Không thể sao chép trên trình duyệt này.');}});
const JOURNAL_KEY='kzoro-tarot-journal-v2';
function getJournal(){try{return JSON.parse(localStorage.getItem(JOURNAL_KEY)||'[]');}catch{return []}}
function renderJournal(){const entries=getJournal();$('journal-items').innerHTML=entries.length?entries.map(item=>`<article class="journal-entry"><strong>${escape(item.names)}</strong><small>${escape(item.date)} · ${escape(item.size)} lá</small><p>${escape(item.question||'Không có câu hỏi')}</p></article>`).join(''):'<div class="journal-empty">Chưa có trải bài được lưu. Hãy rút và chọn “Lưu vào nhật ký”.</div>';}
$('save-reading').addEventListener('click',()=>{if(!drawnCards.length)return toast('Hãy rút bài trước.');const entries=getJournal();entries.unshift({date:new Date().toLocaleString('vi-VN'),names:drawnCards.map(c=>c.name+(c.reversed?' (R)':'')).join(' · '),question:$('tarot-question').value.trim(),size:drawnCards.length});localStorage.setItem(JOURNAL_KEY,JSON.stringify(entries.slice(0,35)));renderJournal();toast('Đã lưu trải bài trên thiết bị này.');});
$('clear-journal').addEventListener('click',()=>{if(!getJournal().length)return toast('Nhật ký đang trống.');if(confirm('Bạn muốn xóa toàn bộ nhật ký Tarot lưu trên trình duyệt này?')){localStorage.removeItem(JOURNAL_KEY);renderJournal();toast('Đã xóa nhật ký.');}});
renderJournal();

function renderLibrary(){const q=$('search-tarot').value.trim().toLowerCase();const subset=T.ALL.filter(c=>(libraryFilter==='all'||(libraryFilter==='major'&&c.arcana==='Major Arcana')||(libraryFilter==='minor'&&c.arcana==='Minor Arcana'))&&c.name.toLowerCase().includes(q));const grid=$('library-grid');grid.innerHTML='';if(!subset.length){grid.innerHTML='<div class="journal-empty">Không tìm thấy lá bài phù hợp.</div>';return;}
 for(const card of subset){const btn=document.createElement('button');btn.type='button';btn.className='library-card';btn.innerHTML=`<div class="library-photo"></div><strong>${escape(card.name)}</strong><small>${card.arcana}</small>`;const img=document.createElement('img');setCardImage(img,card);btn.querySelector('.library-photo').append(img);btn.addEventListener('click',()=>showCardDetail(card));grid.append(btn);}
}
function showCardDetail(card){
  const target=$('tarot-card-detail');
  const content=window.KzoroContent;
  const upright=content?.interpretation('tarot',card.id,'upright')?.body||card.upright;
  const reversed=content?.interpretation('tarot',card.id,'reversed')?.body||card.reversed;
  target.classList.remove('hidden');
  target.innerHTML=`<div class="detail-card-art"></div><div class="detail-card-meaning"><span class="section-label">✦ ${escape(card.arcana)}</span><h3>${escape(card.name)}</h3><div class="details-subhead">UPRIGHT</div><p>${proseText(upright)}</p>${content?.approvedMarkup('tarot',card.id,'upright')||''}<button class="button outline compact contribute-trigger" data-card-orientation="upright">✎ Đóng góp ý nghĩa xuôi</button><div class="details-subhead">REVERSED</div><p>${proseText(reversed)}</p>${content?.approvedMarkup('tarot',card.id,'reversed')||''}<button class="button outline compact contribute-trigger" data-card-orientation="reversed">✎ Đóng góp ý nghĩa ngược</button></div>`;
  const img=document.createElement('img');setCardImage(img,card);target.querySelector('.detail-card-art').append(img);
  target.querySelectorAll('[data-card-orientation]').forEach(btn=>btn.addEventListener('click',()=>content?.openContribution('tarot',card.id,btn.dataset.cardOrientation,`${card.name} · ${btn.dataset.cardOrientation}`)));
  target.scrollIntoView({behavior:'smooth',block:'nearest'});
}
$('search-tarot').addEventListener('input',renderLibrary);
document.querySelectorAll('[data-library-filter]').forEach(btn=>btn.addEventListener('click',()=>{libraryFilter=btn.dataset.libraryFilter;document.querySelectorAll('[data-library-filter]').forEach(b=>b.classList.toggle('active',b===btn));renderLibrary();}));
renderLibrary();

// ---------- Upgraded Academy: Lessons + Tarot Flashcards + Case Study Lab + Reference ----------
const progressKey=track=>`kzoro-course-v2-${track}`;
const MASTERED_KEY='kzoro-tarot-mastered-v1';
function getProgress(track){try{const val=JSON.parse(localStorage.getItem(progressKey(track))||'[]');return Array.isArray(val)?val:[];}catch{return []}}
function getMastered(){try{const val=JSON.parse(localStorage.getItem(MASTERED_KEY)||'[]');return Array.isArray(val)?val:[];}catch{return []}}
function markLessonDone(){const progress=getProgress(activeCourse);if(!progress.includes(activeLesson)){progress.push(activeLesson);localStorage.setItem(progressKey(activeCourse),JSON.stringify(progress));}renderAcademy();toast('Đã lưu tiến độ học tập.');}

function renderAcademy(){
 const lessons=LESSONS[activeCourse],done=getProgress(activeCourse);
 $('progress-label').textContent=`Đã hoàn thành ${done.length} / ${lessons.length} bài`;
 $('progress-fill').style.width=`${100*done.length/lessons.length}%`;
 $('tarot-study-modes').classList.toggle('hidden',activeCourse!=='tarot');

 const showLessons=activeCourse==='tuvi'||tarotStudyMode==='lessons';
 $('academy-lessons-pane').classList.toggle('hidden',!showLessons);
 $('tarot-flashcards-pane').classList.toggle('hidden',!(activeCourse==='tarot'&&tarotStudyMode==='flashcards'));
 $('tarot-practice-pane').classList.toggle('hidden',!(activeCourse==='tarot'&&tarotStudyMode==='practice'));
 $('tarot-reference-pane').classList.toggle('hidden',!(activeCourse==='tarot'&&tarotStudyMode==='reference'));

 if(showLessons){
   $('lesson-menu').innerHTML=lessons.map((l,i)=>`<button class="lesson-link ${activeLesson===i?'active':''}" type="button" data-lesson="${i}"><span class="lesson-num">${String(i+1).padStart(2,'0')}</span><span><strong>${l.title}</strong><small>${l.tag}</small></span><span class="done">${done.includes(i)?'✓':''}</span></button>`).join('');
   const lesson=lessons[activeLesson];
   const practiceBox=lesson.practice?`<div class="lesson-practice-box"><span class="section-label">✦ BÀI TẬP QUAN SÁT & THỰC HÀNH</span><p>${escape(lesson.practice)}</p></div>`:'';
   $('lesson-detail').innerHTML=`<span class="section-label">✧ ${activeCourse==='tuvi'?'TỬ VI':'TAROT'} · BÀI ${activeLesson+1}/${lessons.length}</span><h2>${lesson.title}</h2><p class="lesson-subtitle">${lesson.tag}</p><div id="lesson-card-gallery" class="lesson-card-gallery ${lesson.cards?.length?'':'hidden'}"></div>${lesson.body}${practiceBox}<div class="lesson-question"><strong>Câu hỏi ôn tập · ${lesson.q}</strong>${lesson.answers.map((a,i)=>`<label class="quiz-choice"><input type="radio" name="quiz-answer" value="${i}"><span>${a}</span></label>`).join('')}<p class="quiz-result" id="quiz-result">Chọn một đáp án rồi nhấn Kiểm tra.</p><div class="lesson-controls"><button class="button outline compact" id="check-quiz">Kiểm tra</button><button class="button primary compact" id="complete-lesson">Đánh dấu đã học</button><button class="button outline compact" id="next-lesson">Bài tiếp theo ↗</button></div>${done.includes(activeLesson)?'<p class="complete-label">✓ Bạn đã hoàn thành bài học này.</p>':''}</div>`;
   if(lesson.cards?.length){
     const gal=$('lesson-card-gallery');
     lesson.cards.forEach(cid=>{
       const card=findCardById(cid);
       const item=document.createElement('div');
       item.className='lesson-mini-card';
       item.innerHTML=`<div class="lesson-mini-art"></div><strong>${escape(card.name)}</strong><small>${escape(card.keyword)}</small>`;
       const img=document.createElement('img');setCardImage(img,card);
       item.querySelector('.lesson-mini-art').append(img);
       gal.append(item);
     });
   }
   document.querySelectorAll('[data-lesson]').forEach(btn=>btn.addEventListener('click',()=>{activeLesson=Number(btn.dataset.lesson);renderAcademy();}));
   $('check-quiz').addEventListener('click',()=>{const checked=document.querySelector('input[name="quiz-answer"]:checked');$('quiz-result').textContent=!checked?'Bạn chưa chọn đáp án.':Number(checked.value)===lesson.correct?'Chính xác! Bạn đã nắm vững bài học.':`Chưa đúng. Đáp án là: ${lesson.answers[lesson.correct]}.`;});
   $('complete-lesson').addEventListener('click',markLessonDone);
   $('next-lesson').addEventListener('click',()=>{activeLesson=(activeLesson+1)%lessons.length;renderAcademy();$('lesson-detail').scrollIntoView({behavior:'smooth',block:'start'});});
 }else if(tarotStudyMode==='flashcards'){
   renderFlashcard();
 }else if(tarotStudyMode==='practice'){
   renderPracticeLab();
 }else if(tarotStudyMode==='reference'){
   renderTarotReference();
 }
}

function chooseCourse(course){
  activeCourse=course==='tarot'?'tarot':'tuvi';
  activeLesson=0;
  document.querySelectorAll('[data-course].segment').forEach(btn=>btn.classList.toggle('active',btn.dataset.course===activeCourse));
  renderAcademy();
}
document.querySelectorAll('[data-course].segment').forEach(btn=>btn.addEventListener('click',()=>chooseCourse(btn.dataset.course)));
document.querySelectorAll('[data-tarot-mode]').forEach(btn=>btn.addEventListener('click',()=>{
  tarotStudyMode=btn.dataset.tarotMode;
  document.querySelectorAll('[data-tarot-mode]').forEach(x=>x.classList.toggle('active',x===btn));
  renderAcademy();
}));

// ---------- Tarot Flashcards 3D ----------
function buildFlashDeck(filter){
  flashFilter=filter;
  flashDeck=T.ALL.filter(c=>filter==='all'||(filter==='major'&&c.arcana==='Major Arcana')||(c.suit===filter));
  flashIndex=0;
  flashFlipped=false;
}
buildFlashDeck('major');

function renderFlashcard(){
  if(!flashDeck.length)buildFlashDeck('major');
  const card=flashDeck[flashIndex];
  const mastered=getMastered();
  const isMastered=mastered.includes(card.id);
  $('flash-mastered-count').textContent=`Đã thuộc: ${mastered.length} / ${T.ALL.length} · Thẻ ${flashIndex+1}/${flashDeck.length}`;
  const card3d=$('flashcard-3d');
  card3d.classList.toggle('flipped',flashFlipped);
  $('flashcard-front').innerHTML=`<div class="flash-art"></div><div class="flash-front-foot"><span class="section-label">${escape(card.arcana)}${card.element?` · ${escape(card.element)}`:''}</span><small>Bấm vào thẻ để lật xem ý nghĩa ↻</small></div>`;
  const img=document.createElement('img');setCardImage(img,card);
  $('flashcard-front').querySelector('.flash-art').append(img);
  $('flashcard-back').innerHTML=`<span class="section-label">${escape(card.arcana)} · ${escape(card.keyword)}</span><h3>${escape(card.name)}</h3><div class="flash-block"><b>✦ Xuôi (Upright)</b><p>${escape(card.upright)}</p></div><div class="flash-block"><b>✧ Ngược (Reversed)</b><p>${escape(card.reversed)}</p></div><blockquote class="flash-reflect">“${escape(card.reflection)}”</blockquote>`;
  $('flash-master').textContent=isMastered?'✓ Đã thuộc (Bấm để bỏ)':'✓ Đánh dấu đã thuộc';
}

document.querySelectorAll('[data-flash-filter]').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('[data-flash-filter]').forEach(x=>x.classList.toggle('active',x===btn));
  buildFlashDeck(btn.dataset.flashFilter);
  renderFlashcard();
}));
const toggleFlip=()=>{flashFlipped=!flashFlipped;$('flashcard-3d').classList.toggle('flipped',flashFlipped);};
$('flashcard-3d').addEventListener('click',toggleFlip);
$('flashcard-3d').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleFlip();}});
$('flash-flip').addEventListener('click',toggleFlip);
$('flash-prev').addEventListener('click',()=>{flashIndex=(flashIndex-1+flashDeck.length)%flashDeck.length;flashFlipped=false;renderFlashcard();});
$('flash-next').addEventListener('click',()=>{flashIndex=(flashIndex+1)%flashDeck.length;flashFlipped=false;renderFlashcard();});
$('flash-shuffle').addEventListener('click',()=>{
  for(let i=flashDeck.length-1;i>0;i--){const j=randomInt(i+1);[flashDeck[i],flashDeck[j]]=[flashDeck[j],flashDeck[i]];}
  flashIndex=0;flashFlipped=false;renderFlashcard();toast('Đã xáo lại bộ Flashcard.');
});
$('flash-master').addEventListener('click',()=>{
  const card=flashDeck[flashIndex];
  let m=getMastered();
  if(m.includes(card.id))m=m.filter(x=>x!==card.id);else m.push(card.id);
  localStorage.setItem(MASTERED_KEY,JSON.stringify(m));
  renderFlashcard();
});

// ---------- Tarot Practice Lab (Case Studies + AI Feedback) ----------
function renderPracticeLab(){
  const cases=LESSONS.tarotCases||[];
  $('practice-case-list').innerHTML=cases.map((c,i)=>`<button type="button" class="lesson-link ${activeCaseIdx===i?'active':''}" data-case-idx="${i}"><span class="lesson-num">0${i+1}</span><span><strong>${escape(c.title.replace(/^Tình huống \d+ · /,''))}</strong><small>${escape(c.level)}</small></span></button>`).join('');
  $('practice-case-list').querySelectorAll('[data-case-idx]').forEach(b=>b.addEventListener('click',()=>{activeCaseIdx=Number(b.dataset.caseIdx);renderPracticeLab();}));

  const item=cases[activeCaseIdx];
  const ws=$('practice-workspace');
  ws.innerHTML=`<span class="section-label">✦ PHÒNG THỰC HÀNH · ${escape(item.level.toUpperCase())}</span>
    <h3>${escape(item.title)}</h3>
    <div class="lesson-callout">${escape(item.question)}</div>
    <div class="practice-cards-row" id="practice-cards-row"></div>
    <label class="field-label" for="practice-answer">Viết lời luận giải xâu chuỗi 3 lá của bạn:</label>
    <textarea id="practice-answer" class="control" rows="5" placeholder="Hãy kết nối Bối cảnh → Thách thức → Gợi ý thành một mạch chuyện liền mạch..."></textarea>
    <div class="lesson-controls">
      <button type="button" class="button outline compact" id="toggle-case-hint">👁 Xem gợi ý chuẩn</button>
      <button type="button" class="button primary compact" id="ask-ai-tarot-feedback">✦ Nhờ AI chấm & góp ý</button>
    </div>
    <div id="case-hint-box" class="lesson-practice-box hidden"><span class="section-label">✦ GỢI Ý LUẬN GIẢI THAM KHẢO</span><p>${escape(item.hint)}</p></div>
    <div id="case-ai-feedback" class="ai-result-wrap hidden"></div>`;

  const row=$('practice-cards-row');
  const cardPayload=[];
  item.cards.forEach(entry=>{
    const card=findCardById(entry.id);
    cardPayload.push({position:entry.position,name:card.name,reversed:entry.reversed});
    const wrap=document.createElement('div');
    wrap.className='tarot-card-wrap';
    wrap.innerHTML=`<span class="tarot-position">${escape(entry.position)}</span><div class="tarot-card-face ${entry.reversed?'reversed':''}"></div><strong>${escape(card.name)}</strong><small>${entry.reversed?'Reversed':'Upright'}</small>`;
    const img=document.createElement('img');setCardImage(img,card);
    wrap.querySelector('.tarot-card-face').append(img);
    row.append(wrap);
  });

  $('toggle-case-hint').addEventListener('click',()=>{
    const box=$('case-hint-box');
    const hidden=box.classList.toggle('hidden');
    $('toggle-case-hint').textContent=hidden?'👁 Xem gợi ý chuẩn':'Ẩn gợi ý chuẩn';
  });

  $('ask-ai-tarot-feedback').addEventListener('click',async()=>{
    const answer=$('practice-answer').value.trim();
    if(answer.length<15){toast('Hãy viết ít nhất 15 ký tự luận giải của bạn trước khi nhờ AI góp ý.');return;}
    const content=window.KzoroContent;
    if(!content||!content.online()){toast('Cần chạy máy chủ Python để dùng AI góp ý.');return;}
    const btn=$('ask-ai-tarot-feedback');
    const out=$('case-ai-feedback');
    btn.disabled=true;btn.textContent='Đang phân tích bài luận...';
    try{
      const res=await content.feedbackTarotAI({scenario:`${item.title} — ${item.question}`,cards:cardPayload,user_interpretation:answer,reference_hint:item.hint});
      out.innerHTML=`<div class="sources-label">✦ Góp ý từ Giảng viên AI (${escape(res.model)})</div><div class="ai-markdown-body">${content.formatMarkdown(res.feedback)}</div>`;
      out.classList.remove('hidden');
    }catch(err){toast(err.message||'Chưa thể gọi AI góp ý (kiểm tra API Key trong Studio).');}
    finally{btn.disabled=false;btn.textContent='✦ Nhờ AI chấm & góp ý';}
  });
}

// ---------- Tarot Reference Sheet ----------
function renderTarotReference(){
  const ref=LESSONS.tarotReference;
  $('tarot-reference-content').innerHTML=`
    <section class="surface ref-panel">
      <span class="section-label">✧ FOUR ELEMENTS</span>
      <h3>Bốn Nguyên tố trong Minor Arcana</h3>
      <div class="elements-grid">${ref.elements.map(e=>`<div class="element-card ${e.color}"><div class="el-head"><span>${e.symbol}</span><strong>${escape(e.name)}</strong></div><small>${escape(e.keywords)}</small><p><b>Mặt sáng:</b> ${escape(e.strength)}</p><p><b>Cần lưu ý:</b> ${escape(e.shadow)}</p></div>`).join('')}</div>
    </section>
    <div class="ref-two-col">
      <section class="surface ref-panel">
        <span class="section-label">✧ NUMEROLOGY · ACE – TEN</span>
        <h3>Ý nghĩa 10 Con số</h3>
        <div class="num-grid">${ref.numerology.map(([n,d])=>`<div class="num-item"><strong>${escape(n)}</strong><span>${escape(d)}</span></div>`).join('')}</div>
      </section>
      <section class="surface ref-panel">
        <span class="section-label">✧ COURT CARDS</span>
        <h3>Bốn bậc Hoàng gia</h3>
        <div class="num-grid">${ref.courts.map(([n,d])=>`<div class="num-item"><strong>${escape(n)}</strong><span>${escape(d)}</span></div>`).join('')}</div>
      </section>
    </div>`;
}

chooseCourse('tuvi');
window.addEventListener('kzoro-content-updated',()=>{if(currentChart)renderInspector();if(drawnCards.length)renderTarotReading();});
route(location.hash.slice(1)||'home');
})();
