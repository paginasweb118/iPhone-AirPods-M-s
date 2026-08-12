window.Chat=(function(){
  var KEY='urbn_chat_threads';
  var MY='urbn_chat_my';

  function read(key,fb){
    try{ var r=localStorage.getItem(key); return r?JSON.parse(r):fb; }
    catch(e){ return fb; }
  }
  function write(key,v){
    try{ localStorage.setItem(key,JSON.stringify(v)); return true; }
    catch(e){ return false; }
  }
  function uid(){ return 'ch'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
  function threads(){ return read(KEY,[]); }
  function myThreads(){ return read(MY,[]); }
  function saveThreads(t){ write(KEY,t); }
  function findThread(id){
    var ts=threads();
    for(var i=0;i<ts.length;i++){ if(ts[i].id===id)return ts[i]; }
    return null;
  }
  function mutate(id,fn){
    var ts=threads();
    for(var i=0;i<ts.length;i++){
      if(ts[i].id===id){ fn(ts[i]); break; }
    }
    saveThreads(ts);
  }
  function findMy(productId){
    productId=productId||null;
    var my=myThreads();
    for(var i=0;i<my.length;i++){
      if((my[i].productId||null)===productId)return my[i].threadId;
    }
    return null;
  }
  function open(productId,productName){
    productId=productId||null;
    var tId=findMy(productId);
    if(tId){
      var t=findThread(tId);
      if(t)return t;
    }
    var t={
      id:uid(),
      productId:productId,
      productName:productName||null,
      customerName:'',
      messages:[],
      customerReadAt:Date.now(),
      adminReadAt:null,
      createdAt:Date.now(),
      updatedAt:Date.now()
    };
    var ts=threads();
    ts.unshift(t);
    saveThreads(ts);
    var my=myThreads();
    my.push({productId:productId, threadId:t.id});
    write(MY,my);
    return t;
  }
  function sendCustomer(id,name,text){
    text=String(text||'').trim();
    if(!text)return false;
    mutate(id,function(t){
      name=String(name||'').trim();
      if(name)t.customerName=name;
      if(!t.customerName)t.customerName='Cliente';
      t.messages.push({from:'customer',text:text,at:Date.now()});
      t.updatedAt=Date.now();
    });
    emit();
    return true;
  }
  function sendAdmin(id,text){
    text=String(text||'').trim();
    if(!text)return false;
    mutate(id,function(t){
      t.messages.push({from:'admin',text:text,at:Date.now()});
      t.updatedAt=Date.now();
    });
    emit();
    return true;
  }
  function markCustomerRead(id){
    var changed=false;
    var ts=threads();
    for(var i=0;i<ts.length;i++){
      if(ts[i].id===id&&ts[i].customerReadAt!==Date.now()){ ts[i].customerReadAt=Date.now(); changed=true; }
    }
    if(changed){ saveThreads(ts); emit(); }
  }
  function markAdminRead(id){
    var changed=false;
    var ts=threads();
    for(var i=0;i<ts.length;i++){
      if(ts[i].id===id&&ts[i].adminReadAt!==Date.now()){ ts[i].adminReadAt=Date.now(); changed=true; }
    }
    if(changed){ saveThreads(ts); emit(); }
  }
  function unreadOf(id,from,key){
    var t=findThread(id);
    if(!t)return 0;
    var since=t[key]||0;
    var n=0;
    (t.messages||[]).forEach(function(m){ if(m.from===from&&m.at>since)n++; });
    return n;
  }
  function myTotalUnread(){
    var ts=threads();
    var my=myThreads();
    var n=0;
    ts.forEach(function(t){
      var mine=false;
      for(var i=0;i<my.length;i++){
        if(my[i].threadId===t.id){ mine=true; break; }
      }
      if(mine)n+=unreadOf(t.id,'admin','customerReadAt');
    });
    return n;
  }
  function adminUnread(){
    var ts=threads();
    var n=0;
    ts.forEach(function(t){ n+=unreadOf(t.id,'customer','adminReadAt'); });
    return n;
  }
  function threadsForAdmin(){
    var ts=threads().slice();
    ts.sort(function(a,b){ return (b.updatedAt||0)-(a.updatedAt||0); });
    return ts;
  }
  function emit(){ document.dispatchEvent(new CustomEvent('chat:update')); }

  return {
    open:open,
    sendCustomer:sendCustomer,
    sendAdmin:sendAdmin,
    findThread:findThread,
    myTotalUnread:myTotalUnread,
    adminUnread:adminUnread,
    unreadOf:unreadOf,
    threadsForAdmin:threadsForAdmin,
    markCustomerRead:markCustomerRead,
    markAdminRead:markAdminRead
  };
})();

window.ChatUI=(function(){
  var fab=null,panel=null,threadId=null;

  function ensure(){
    if(fab)return;
    var host=document.createElement('div');
    host.innerHTML=
      '<button class="chatfab" id="chatFab" aria-label="Abrir chat" aria-expanded="false">'
      +'<svg class="chatfab__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>'
      +'<svg class="chatfab__x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>'
      +'<span class="chatfab__badge" id="chatFabBadge" hidden></span>'
      +'</button>'
      +'<div class="chatpanel" id="chatPanel" hidden>'
      +'<div class="chatpanel__head"><div><strong>Chat con la tienda</strong><span class="chatpanel__status">En línea</span></div>'
      +'<button class="chatpanel__close" data-chat-close aria-label="Cerrar">✕</button></div>'
      +'<div class="chatpanel__ctx" data-ctx hidden></div>'
      +'<div class="chatpanel__body" data-body></div>'
      +'<div class="chatpanel__foot">'
      +'<div class="chatpanel__name" data-name hidden><input class="input" data-name-input placeholder="Tu nombre (opcional)" autocomplete="off"></div>'
      +'<div class="chatpanel__send"><input class="input" data-input placeholder="Escribí tu mensaje…" autocomplete="off">'
      +'<button class="btn btn--primary" data-send>Enviar</button></div>'
      +'</div></div>';
    var first=host.firstElementChild;
    var second=host.lastElementChild;
    document.body.appendChild(first);
    if(second)document.body.appendChild(second);
    fab=document.getElementById('chatFab');
    panel=document.getElementById('chatPanel');
    wire();
  }
  function activeId(){
    try{ return sessionStorage.getItem('urbn_chat_active')||null; }
    catch(e){ return null; }
  }
  function setActive(id){
    try{ sessionStorage.setItem('urbn_chat_active',id); }
    catch(e){}
  }
  function wire(){
    fab.addEventListener('click',function(){ toggle(); });
    fab.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){ e.preventDefault(); toggle(); }
    });
    panel.querySelector('[data-chat-close]').addEventListener('click',function(){ close(); });
    panel.querySelector('[data-send]').addEventListener('click',function(){ send(); });
    panel.querySelector('[data-input]').addEventListener('keydown',function(e){
      if(e.key==='Enter'){ e.preventDefault(); send(); }
    });
    document.addEventListener('chat:update',function(){
      refreshBadge();
      if(panel&&!panel.hidden&&threadId){
        Chat.markCustomerRead(threadId);
        renderBody();
      }
    });
  }
  function toggle(){
    if(!panel.hidden){ close(); return; }
    var id=threadId||activeId();
    if(!id||!Chat.findThread(id))id=Chat.open(null,null).id;
    showThread(id);
  }
  function showThread(id){
    threadId=id;
    setActive(id);
    render();
    panel.hidden=false;
    fab.classList.add('is-open');
    fab.setAttribute('aria-expanded','true');
    Chat.markCustomerRead(id);
  }
  function openProduct(p){
    ensure();
    showThread(Chat.open(p.id,p.name).id);
  }
  function render(){
    var t=Chat.findThread(threadId);
    if(!t)return;
    var ctx=panel.querySelector('[data-ctx]');
    if(t.productId&&t.productName){
      ctx.hidden=false;
      ctx.innerHTML='<strong>Consultando sobre:</strong> '+UI.esc(t.productName);
    }else{
      ctx.hidden=true;
    }
    panel.querySelector('[data-name]').hidden=!!t.customerName;
    renderBody();
  }
  function renderBody(){
    var t=Chat.findThread(threadId);
    if(!t)return;
    var body=panel.querySelector('[data-body]');
    var msgs=(t.messages||[]).map(function(m){
      var who=m.from==='admin'?'Tienda':(t.customerName||'Cliente');
      var time=new Date(m.at).toLocaleTimeString('es-UY',{hour:'2-digit',minute:'2-digit'});
      return '<div class="chatmsg chatmsg--'+(m.from==='admin'?'admin':'you')+'">'
        +'<div class="chatmsg__bubble">'+UI.esc(m.text)+'</div>'
        +'<span class="chatmsg__meta">'+UI.esc(who)+' · '+UI.esc(time)+'</span></div>';
    }).join('');
    if(!msgs){
      msgs='<div class="chatempty"><p>'+(t.productId?'Consultá sobre este producto y te respondemos a la brevedad.':'Escribinos y te respondemos a la brevedad.')+'</p></div>';
    }
    body.innerHTML=msgs;
    body.scrollTop=body.scrollHeight;
  }
  function send(){
    var t=Chat.findThread(threadId);
    if(!t)return;
    var input=panel.querySelector('[data-input]');
    var nameInput=panel.querySelector('[data-name-input]');
    var text=input.value;
    var name=nameInput?nameInput.value:'';
    if(!String(text||'').trim())return;
    if(Chat.sendCustomer(threadId,name,text)){
      input.value='';
      if(nameInput)nameInput.value='';
      renderBody();
    }
  }
  function close(){
    if(!panel)return;
    panel.hidden=true;
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded','false');
  }
  function refreshBadge(){
    var badge=document.getElementById('chatFabBadge');
    if(!badge)return;
    var n=Chat.myTotalUnread();
    badge.textContent=n;
    badge.hidden=n<=0;
  }
  function refresh(){
    ensure();
    refreshBadge();
  }
  function init(){
    ensure();
    refreshBadge();
  }
  return { init:init, refresh:refresh, openProduct:openProduct, toggle:toggle };
})();
