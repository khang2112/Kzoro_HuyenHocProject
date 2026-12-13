/* Kzoro Studio content & AI client. The server is the authority for permissions; the browser only renders. */
(function(root){
'use strict';
const A=root.KzoroAstro;
const T=root.KzoroTarot;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prose=s=>esc(s).replace(/\r?\n/g,'<br>');
let data={posts:[],interpretations:[],contributions:[]};
let adminData={posts:[],interpretations:[],contributions:[]};
let aiConfigData=null;
let aiState={configured:false,provider:'gemini',model:'gemini-3.5-flash-lite',notebooklm_name:'Tử vi',notebooklm_url:'',knowledge_count:0,seed_sources:[]};
let session={authenticated:false,csrf:null,username:null};
let serverOnline=false;
let articleFilter='all';

async function api(path,opts={}){
  const settings={...opts,credentials:'same-origin',headers:{...(opts.headers||{})}};
  if(opts.body && typeof opts.body==='object'){
    settings.headers['Content-Type']='application/json';
    settings.body=JSON.stringify(opts.body);
  }
  if((opts.method && !['GET','HEAD'].includes(opts.method.toUpperCase()) && path.startsWith('/api/admin/')) || (path==='/api/logout')){
    settings.headers['x-kzoro-csrf']=session.csrf||'';
  }
  let res;
  try{res=await fetch(path,settings);}catch(e){throw new Error('Không thể kết nối Kzoro Studio. Hãy chạy python server.py run.');}
  let payload={};try{payload=await res.json();}catch{}
  if(!res.ok)throw new Error(typeof payload.detail==='string'?payload.detail:`Lỗi máy chủ (${res.status}).`);
  return payload;
}

function interpretation(type,key,orientation='general'){
  return data.interpretations.find(x=>x.target_type===type && x.target_key===key && x.orientation===orientation) || null;
}
function contributions(type,key,orientation='general'){
  return data.contributions.filter(x=>x.target_type===type && x.target_key===key && x.orientation===orientation);
}
function approvedMarkup(type,key,orientation='general'){
  const found=contributions(type,key,orientation);
  if(!found.length)return '';
  return `<div class="community-notes"><div class="details-subhead">✦ GÓC NHÌN CỘNG ĐỒNG · ${found.length}</div>${found.slice(0,8).map(x=>`<div class="community-note"><strong>${esc(x.name)}</strong><p>${prose(x.body)}</p></div>`).join('')}</div>`;
}
function notifyUpdate(){root.dispatchEvent(new Event('kzoro-content-updated'));}

function formatArticle(body){
  const lines=String(body||'').split(/\r?\n/);
  return lines.map(line=>{
    const trimmed=line.trim();
    const x=esc(trimmed)
      .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g,'<em>$1</em>')
      .replace(/`([^`]+)`/g,'<code>$1</code>');
    if(x.startsWith('#### '))return `<h4>${x.slice(5)}</h4>`;
    if(x.startsWith('### '))return `<h4>${x.slice(4)}</h4>`;
    if(x.startsWith('## '))return `<h3>${x.slice(3)}</h3>`;
    if(x.startsWith('# '))return `<h2>${x.slice(2)}</h2>`;
    if(x.startsWith('- ')||x.startsWith('* '))return `<div class="post-bullet">✦ ${x.slice(2)}</div>`;
    if(/^\d+\.\s/.test(x))return `<div class="post-bullet">${x}</div>`;
    return x?`<p>${x}</p>`:'';
  }).join('');
}

function renderPosts(){
  const target=$('public-posts');
  if(!target)return;
  const filtered=data.posts.filter(x=>articleFilter==='all'||x.category===articleFilter);
  target.innerHTML=filtered.length?filtered.map(p=>`<article class="public-post"><span class="section-label">${p.category==='tuvi'?'☯ TỬ VI':p.category==='tarot'?'✦ TAROT':'✧ HUYỀN HỌC'}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary||p.body.slice(0,180))}</p><time>${esc(p.updated_at.slice(0,10))}</time><button class="button outline compact" type="button" data-read-post="${p.id}">Đọc bài viết ↗</button><div class="post-expanded hidden" id="read-post-${p.id}">${formatArticle(p.body)}</div></article>`).join(''):`<div class="empty-panel">${serverOnline?'Chưa có bài viết nào đã xuất bản trong chủ đề này.':'Chạy Kzoro Studio để xuất bản và hiển thị bài viết.'}</div>`;
  target.querySelectorAll('[data-read-post]').forEach(btn=>btn.addEventListener('click',()=>{
    const el=$(`read-post-${btn.dataset.readPost}`);
    const open=el.classList.toggle('hidden');
    btn.textContent=open?'Đọc bài viết ↗':'Thu gọn ↑';
  }));
}

document.querySelectorAll('[data-post-filter]').forEach(btn=>btn.addEventListener('click',()=>{
  articleFilter=btn.dataset.postFilter;
  document.querySelectorAll('[data-post-filter]').forEach(el=>el.classList.toggle('active',el===btn));
  renderPosts();
}));

function renderAIStatusUI(){
  const badge=$('tuvi-ai-status-badge');
  const nbLink=$('tuvi-notebook-link');
  const pill=$('header-ai-pill');
  if(badge){
    if(!serverOnline){
      badge.className='ai-badge offline';
      badge.innerHTML='<span class="online-dot"></span> Cần chạy server.py để dùng AI';
    }else if(aiState.configured){
      badge.className='ai-badge ready';
      badge.innerHTML=`<span class="online-dot"></span> AI Sẵn sàng · ${esc(aiState.model)} (${aiState.knowledge_count} mục tri thức)`;
    }else{
      badge.className='ai-badge pending';
      badge.innerHTML=`<span class="online-dot"></span> Đã liên kết ${aiState.knowledge_count} mục NotebookLM · Chưa có API Key`;
    }
  }
  if(nbLink){
    if(aiState.notebooklm_url){
      nbLink.href=aiState.notebooklm_url;
      nbLink.textContent=`📓 NotebookLM: ${aiState.notebooklm_name||'Tử vi'} ↗`;
      nbLink.classList.remove('hidden');
    }else{
      nbLink.classList.add('hidden');
    }
  }
  if(pill){
    pill.innerHTML=aiState.configured
      ? `<span class="online-dot ready"></span> AI · ${esc(aiState.provider.toUpperCase())}`
      : '<span class="online-dot"></span> KZORO AI STUDIO';
  }
}

async function fetchAIStatus(){
  if(!serverOnline){renderAIStatusUI();return;}
  try{
    const info=await api('/api/ai/status');
    aiState={...aiState,...info};
  }catch{}
  renderAIStatusUI();
}

async function fetchPublic(){
  try{
    const content=await api('/api/content');
    if(!content || !Array.isArray(content.posts))throw new Error('Định dạng phản hồi không hợp lệ');
    data=content;
    serverOnline=true;
    $('studio-offline').classList.add('hidden');
  }catch(error){
    serverOnline=false;
    $('studio-offline').classList.remove('hidden');
    $('studio-offline').textContent='Trang đang chạy ở chế độ web tĩnh (không có máy chủ Python). Để dùng Studio & Luận giải AI, hãy chạy `python server.py run` trên máy hoặc deploy lên Render.';
  }
  renderPosts();
  await fetchAIStatus();
  notifyUpdate();
}

async function checkSession(){
  if(!serverOnline)return;
  try{session=await api('/api/session');}catch{session={authenticated:false,csrf:null,username:null};}
  renderAdminState();
  if(session.authenticated){
    await Promise.all([loadAdmin(),loadAIConfig()]);
  }
}

function renderAdminState(){
  $('admin-login').classList.toggle('hidden',!!session.authenticated);
  $('admin-dashboard').classList.toggle('hidden',!session.authenticated);
  if(session.authenticated)$('owner-name').textContent=session.username;
}

function status(message,isError=false,where='studio-status'){
  const el=$(where);if(!el)return;el.textContent=message;el.classList.toggle('status-error',isError);
}

$('admin-login').addEventListener('submit',async event=>{
  event.preventDefault();
  status('Đang kiểm tra tài khoản...',false,'admin-login-status');
  try{
    session=await api('/api/login',{method:'POST',body:{username:$('admin-user').value,password:$('admin-password').value}});
    $('admin-password').value='';
    renderAdminState();
    await Promise.all([loadAdmin(),loadAIConfig()]);
    status('Đã đăng nhập thành công. Chào mừng bạn trở lại Kzoro Studio.');
  }catch(error){status(error.message,true,'admin-login-status');}
});
$('admin-logout').addEventListener('click',async()=>{
  try{await api('/api/logout',{method:'POST'});}catch{}
  session={authenticated:false,csrf:null,username:null};
  renderAdminState();
  status('Bạn đã đăng xuất khỏi Kzoro Studio.');
});

async function loadAdmin(){
  try{
    adminData=await api('/api/admin/data');
    renderAdminItems();
  }catch(error){status(error.message,true);}
}

async function loadAIConfig(){
  try{
    aiConfigData=await api('/api/admin/ai-config');
    renderAIConfigUI();
  }catch(error){status(error.message,true);}
}

function syncProviderUI(){
  const prov=$('ai-provider').value;
  $('ai-baseurl-wrap').classList.toggle('hidden',prov!=='openai');
}
$('ai-provider').addEventListener('change',()=>{
  syncProviderUI();
  const modelInput=$('ai-model');
  if($('ai-provider').value==='gemini' && modelInput.value==='gpt-4o-mini')modelInput.value='gemini-3.5-flash-lite';
  if($('ai-provider').value==='openai' && modelInput.value==='gemini-3.5-flash-lite')modelInput.value='gpt-4o-mini';
});

function renderAIConfigUI(){
  if(!aiConfigData)return;
  $('ai-provider').value=aiConfigData.provider||'gemini';
  $('ai-model').value=aiConfigData.model||'gemini-3.5-flash-lite';
  $('ai-base-url').value=aiConfigData.base_url||'https://api.openai.com/v1';
  $('ai-api-key').value='';
  $('ai-clear-key').checked=false;
  $('ai-notebook-name').value=aiConfigData.notebooklm_name||'Tử vi';
  $('ai-notebook-url').value=aiConfigData.notebooklm_url||'';
  $('ai-extra-instructions').value=aiConfigData.extra_instructions||'';
  const keyBadge=$('ai-key-status');
  keyBadge.textContent=aiConfigData.configured?`Đã lưu (${aiConfigData.masked_key})`:'Chưa cấu hình';
  keyBadge.className=`key-badge ${aiConfigData.configured?'ok':'empty'}`;
  syncProviderUI();

  const seedSum=$('kb-seed-summary');
  if(seedSum){
    const srcs=(aiConfigData.seed_sources||[]).join(' · ');
    seedSum.innerHTML=`Đã tích hợp sẵn <b>${aiConfigData.builtin_count} mục tri thức</b> từ NotebookLM <b>${esc(aiConfigData.notebooklm_name)}</b> (${esc(srcs)}).`;
  }
  const kbList=$('admin-kb-list');
  if(kbList){
    const docs=aiConfigData.knowledge_docs||[];
    kbList.innerHTML=docs.length?docs.map(d=>`<article class="editor-item"><div><strong>${esc(d.title)}</strong><small>${esc(d.source)} ${d.tags?`· #${esc(d.tags)}`:''}</small><p>${esc(d.content.slice(0,150))}${d.content.length>150?'…':''}</p></div><div class="editor-item-actions"><button type="button" class="danger" data-delete-kb="${d.id}">Xóa</button></div></article>`).join(''):'<p class="empty-panel">Chưa có ghi chú tùy chỉnh bổ sung. Kho tri thức gốc từ NotebookLM Tử vi vẫn đang hoạt động.</p>';
  }
}

$('ai-config-form').addEventListener('submit',async event=>{
  event.preventDefault();
  try{
    await api('/api/admin/ai-config',{
      method:'POST',
      body:{
        provider:$('ai-provider').value,
        model:$('ai-model').value,
        base_url:$('ai-base-url').value,
        api_key:$('ai-api-key').value,
        clear_api_key:$('ai-clear-key').checked,
        notebooklm_name:$('ai-notebook-name').value,
        notebooklm_url:$('ai-notebook-url').value,
        extra_instructions:$('ai-extra-instructions').value
      }
    });
    await Promise.all([loadAIConfig(),fetchAIStatus()]);
    status('Đã lưu cấu hình AI & liên kết NotebookLM thành công.');
  }catch(error){status(error.message,true);}
});

$('kb-add-form').addEventListener('submit',async event=>{
  event.preventDefault();
  try{
    await api('/api/admin/knowledge',{
      method:'POST',
      body:{
        title:$('kb-title').value,
        source:$('kb-source').value,
        tags:$('kb-tags').value,
        content:$('kb-content').value
      }
    });
    $('kb-title').value='';$('kb-tags').value='';$('kb-content').value='';
    await Promise.all([loadAIConfig(),fetchAIStatus()]);
    status('Đã nạp thêm tri thức mới vào Kho Tri Thức AI.');
  }catch(error){status(error.message,true);}
});

$('admin-kb-list').addEventListener('click',async event=>{
  const btn=event.target.closest('[data-delete-kb]');if(!btn)return;
  if(!confirm('Xóa mục tri thức tùy chỉnh này khỏi kho RAG?'))return;
  try{
    await api(`/api/admin/knowledge/${btn.dataset.deleteKb}`,{method:'DELETE'});
    await Promise.all([loadAIConfig(),fetchAIStatus()]);
    status('Đã xóa mục tri thức.');
  }catch(error){status(error.message,true);}
});

function renderAdminItems(){
  $('admin-post-list').innerHTML=adminData.posts.length?adminData.posts.map(p=>`<article class="editor-item"><div><strong>${esc(p.title)}</strong><small>${p.status==='published'?'● Đã xuất bản':'○ Bản nháp'} · ${esc(p.category)} · #${p.id}</small></div><div class="editor-item-actions"><button type="button" data-edit-post="${p.id}">Sửa</button><button type="button" class="danger" data-delete-post="${p.id}">Xóa</button></div></article>`).join(''):'<p class="empty-panel">Chưa có bài viết. Bạn có thể tạo bài đầu tiên ở bên trái.</p>';
  $('admin-interpretations').innerHTML=adminData.interpretations.length?adminData.interpretations.map(x=>`<article class="editor-item"><div><strong>${esc(x.title||x.target_key)}</strong><small>${esc(x.target_type)} · ${esc(x.target_key)} · ${esc(x.orientation)}</small><p>${esc(x.body.slice(0,160))}${x.body.length>160?'…':''}</p></div><div class="editor-item-actions"><button type="button" data-edit-interp="${x.id}">Sửa</button><button type="button" class="danger" data-delete-interp="${x.id}">Xóa</button></div></article>`).join(''):'<p class="empty-panel">Chưa có luận giải tùy chỉnh. Bạn có thể biên tập một lá Tarot hoặc sao Tử Vi.</p>';
  const pending=adminData.contributions.filter(x=>x.status==='pending').length;
  $('pending-count').textContent=pending?`(${pending})`:'';
  $('admin-contributions').innerHTML=adminData.contributions.length?adminData.contributions.map(x=>`<article class="editor-item"><div><strong>${esc(x.name)}</strong><small>${esc(x.target_type)} · ${esc(x.target_key)} · ${esc(x.orientation)} · ${x.status==='pending'?'ĐANG CHỜ':x.status==='approved'?'ĐÃ DUYỆT':'TỪ CHỐI'}</small><p>${prose(x.body)}</p></div><div class="editor-item-actions"><button type="button" data-review="${x.id}" data-status="approved">Duyệt</button><button type="button" class="danger" data-review="${x.id}" data-status="rejected">Từ chối</button></div></article>`).join(''):'<p class="empty-panel">Chưa có đóng góp nào từ người đọc.</p>';
}

const resetPost=()=>{
  $('post-id').value='';$('post-title').value='';$('post-summary').value='';$('post-body').value='';$('post-category').value='tuvi';$('post-status').value='draft';$('post-form-title').textContent='Tạo bài viết mới';
};
$('post-reset').addEventListener('click',resetPost);
$('post-editor').addEventListener('submit',async event=>{
  event.preventDefault();
  const postId=$('post-id').value;
  const body={title:$('post-title').value,summary:$('post-summary').value,category:$('post-category').value,body:$('post-body').value,status:$('post-status').value};
  try{
    await api(postId?`/api/admin/posts/${postId}`:'/api/admin/posts',{method:postId?'PUT':'POST',body});
    resetPost();await loadAdmin();await fetchPublic();status(postId?'Đã cập nhật bài viết.':'Đã lưu bài viết mới.');
  }catch(error){status(error.message,true);}
});

$('admin-post-list').addEventListener('click',async event=>{
  const btn=event.target.closest('[data-edit-post],[data-delete-post]');if(!btn)return;
  const id=Number(btn.dataset.editPost||btn.dataset.deletePost);
  const post=adminData.posts.find(p=>p.id===id);if(!post)return;
  if(btn.dataset.editPost){
    $('post-id').value=post.id;$('post-title').value=post.title;$('post-summary').value=post.summary;$('post-body').value=post.body;$('post-category').value=post.category;$('post-status').value=post.status;$('post-form-title').textContent='Đang sửa bài #' + post.id;
    $('post-editor').scrollIntoView({behavior:'smooth',block:'start'});
  }else if(confirm(`Xóa bài viết “${post.title}” khỏi Kzoro?`)){
    try{await api(`/api/admin/posts/${id}`,{method:'DELETE'});await loadAdmin();await fetchPublic();status('Đã xóa bài viết.');}catch(error){status(error.message,true);}
  }
});

function populateInterpretationKeys(value){
  const type=value||$('interp-type').value;
  const key=$('interp-key'),custom=$('interp-key-custom'),orientation=$('interp-orientation');
  key.classList.toggle('hidden',type==='pair');
  custom.classList.toggle('hidden',type!=='pair');
  orientation.disabled=type!=='tarot';
  if(type!=='tarot')orientation.value='upright';
  const choices=type==='tarot'?T.ALL.map(c=>[c.id,c.name]):type==='palace'?A.CUNG.map(x=>[x,x]):type==='star'?Array.from(new Set(A.buildChart({day:12,month:5,year:1979,hour:2,gender:'female',viewYear:2026}).stars.map(x=>x.name))).sort((a,b)=>a.localeCompare(b,'vi')).map(x=>[x,x]):[];
  key.innerHTML=choices.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');
}
$('interp-type').addEventListener('change',()=>populateInterpretationKeys());
populateInterpretationKeys();
$('interpretation-editor').addEventListener('submit',async event=>{
  event.preventDefault();
  const type=$('interp-type').value;
  const payload={target_type:type,target_key:type==='pair'?$('interp-key-custom').value.trim():$('interp-key').value,orientation:type==='tarot'?$('interp-orientation').value:'general',title:$('interp-title').value,body:$('interp-body').value};
  if(type==='pair'&&!payload.target_key.includes('|')){status('Tổ hợp cần có dạng Cung|Sao (ví dụ: Mệnh|Tử Vi).',true);return;}
  try{await api('/api/admin/interpretations',{method:'POST',body:payload});await loadAdmin();await fetchPublic();status('Đã lưu và công bố luận giải mới.');}catch(error){status(error.message,true);}
});
$('admin-interpretations').addEventListener('click',async event=>{
  const btn=event.target.closest('[data-edit-interp],[data-delete-interp]');if(!btn)return;
  const id=Number(btn.dataset.editInterp||btn.dataset.deleteInterp);
  const item=adminData.interpretations.find(x=>x.id===id);if(!item)return;
  if(btn.dataset.editInterp){
    $('interp-type').value=item.target_type;populateInterpretationKeys();
    if(item.target_type==='pair')$('interp-key-custom').value=item.target_key;else $('interp-key').value=item.target_key;
    $('interp-orientation').value=item.orientation==='general'?'upright':item.orientation;
    $('interp-title').value=item.title;$('interp-body').value=item.body;
    $('interpretation-editor').scrollIntoView({behavior:'smooth',block:'start'});
  }else if(confirm(`Xóa lời luận giải đã chỉnh cho ${item.target_key}?`)){
    try{await api(`/api/admin/interpretations/${id}`,{method:'DELETE'});await loadAdmin();await fetchPublic();status('Đã xóa luận giải tùy chỉnh và trở về nội dung mặc định.');}catch(error){status(error.message,true);}
  }
});
$('admin-contributions').addEventListener('click',async event=>{
  const btn=event.target.closest('[data-review]');if(!btn)return;
  try{
    await api(`/api/admin/contributions/${btn.dataset.review}/review`,{method:'POST',body:{status:btn.dataset.status}});
    await loadAdmin();await fetchPublic();
    status(btn.dataset.status==='approved'?'Đã duyệt đóng góp và xuất bản công khai.':'Đã từ chối đóng góp.');
  }catch(error){status(error.message,true);}
});

document.querySelectorAll('[data-studio-tab]').forEach(btn=>btn.addEventListener('click',()=>{
  const tab=btn.dataset.studioTab;
  document.querySelectorAll('[data-studio-tab]').forEach(x=>x.classList.toggle('active',x===btn));
  document.querySelectorAll('.studio-pane').forEach(x=>x.classList.toggle('hidden',x.id!==`studio-${tab}`));
}));

function openContribution(type,key,orientation='general',label=''){
  if(!serverOnline){alert('Bạn cần truy cập Kzoro bằng địa chỉ máy chủ (python server.py run) để gửi đóng góp.');return;}
  $('contribute-type').value=type;$('contribute-key').value=key;$('contribute-orientation').value=orientation;
  $('contribute-target-label').textContent=label||`${type} · ${key}`;
  $('contribute-body').value='';$('contribute-status').textContent='';
  const dialog=$('contribute-dialog');
  if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
}
$('close-contribute').addEventListener('click',()=>$('contribute-dialog').close());
$('contribute-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const payload={name:$('contribute-name').value,target_type:$('contribute-type').value,target_key:$('contribute-key').value,orientation:$('contribute-orientation').value,body:$('contribute-body').value,website:$('contribute-website').value};
  status('Đang gửi đóng góp...',false,'contribute-status');
  try{
    await api('/api/contributions',{method:'POST',body:payload});
    $('contribute-body').value='';
    status('Đã gửi! Bài đóng góp đang chờ chủ Kzoro duyệt.',false,'contribute-status');
  }catch(error){status(error.message,true,'contribute-status');}
});

async function interpretTuViAI(payload){
  return api('/api/ai/tuvi-interpret',{method:'POST',body:payload});
}

async function feedbackTarotAI(payload){
  return api('/api/ai/tarot-feedback',{method:'POST',body:payload});
}

root.KzoroContent={
  interpretation,contributions,approvedMarkup,openContribution,
  interpretTuViAI,feedbackTarotAI,formatMarkdown:formatArticle,
  aiStatus:()=>aiState,
  refresh:fetchPublic,
  online:()=>serverOnline
};
fetchPublic().then(checkSession);
})(window);
