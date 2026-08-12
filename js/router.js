window.Router={
  start:function(){
    var self=this;
    window.addEventListener('hashchange',function(){ self.route(); });
    this.route();
  },
  parse:function(raw){
    var query={};
    var qIdx=raw.indexOf('?');
    if(qIdx!==-1){
      raw.slice(qIdx+1).split('&').forEach(function(pair){
        if(!pair)return;
        var kv=pair.split('=');
        try{ query[decodeURIComponent(kv[0])]=decodeURIComponent(kv[1]||''); }
        catch(e){ query[kv[0]]=kv[1]||''; }
      });
      raw=raw.slice(0,qIdx);
    }
    var parts=raw.split('/').filter(Boolean);
    return { name:parts[0]||'', id:parts[1], query:query };
  },
  route:function(){
    var app=document.getElementById('app');
    var raw=location.hash.replace(/^#\/?/,'');
    var r=this.parse(raw);
    window.scrollTo(0,0);
    App.setActiveNav(raw);
    if(r.name==='')PageHome.render(app);
    else if(r.name==='tienda'||r.name==='catalogo')PageCatalog.render(app,r.query);
    else if(r.name==='producto')PageProduct.render(app,r.id);
    else if(r.name==='checkout')PageCheckout.render(app);
    else if(r.name==='exito')PageSuccess.render(app,r.id);
    else if(r.name==='admin')PageAdmin.render(app);
    else if(window.InfoPages&&InfoPages.content[r.name])InfoPages.render(app,r.name);
    else{
      app.innerHTML=UI.emptyState('Página no encontrada','La ruta "'+UI.esc(r.name)+'" no existe en la tienda.','#/tienda','Ver tienda');
      document.title='Página no encontrada — '+DB.getSettings().shopName;
    }
    if(window.ChatUI)ChatUI.refresh();
  }
};
