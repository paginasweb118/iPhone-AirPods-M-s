window.App={
  start:function(){
    var self=this;
    document.getElementById('footerYear').textContent=new Date().getFullYear();
    DB.init().then(function(){
      self.refreshBrand();
      self.refreshPromo();
      self.wireSearch();
      self.wireMobile();
      self.wireCart();
      self.updateCartBadge();
      self.wireShopChange();
      if(window.ChatUI)ChatUI.init();
      Router.start();
    });
  },
  refreshBrand:function(){
    var settings=DB.getSettings();
    var name=settings.shopName||'URBN';
    var parts=name.split(' ');
    var first=parts.shift();
    var em=parts.length?' <em>'+UI.esc(parts.join(' '))+'</em>':'';
    var brand=document.getElementById('brandName');
    var footer=document.getElementById('footerBrand');
    if(brand)brand.innerHTML=UI.esc(first)+em;
    if(footer)footer.innerHTML=UI.esc(first)+em;
  },
  refreshPromo:function(){
    var s=DB.getSettings();
    var bar=document.getElementById('promoBar');
    var text=document.getElementById('promoText');
    if(text)text.textContent=s.promoBar||'';
    if(bar)bar.style.display=s.promoBar?'':'none';
  },
  wireSearch:function(){
    var self=this;
    var search=document.getElementById('searchInput');
    var mSearch=document.getElementById('mobileSearchInput');
    function apply(v){
      Store.query=v;
      var here=location.hash===''||location.hash==='#/'||location.hash==='#/tienda'||location.hash==='#/catalogo';
      if(here){
        document.querySelectorAll('[data-catalog]').forEach(function(el){
          CatalogView.render(el);
        });
      }else{
        location.hash='#/tienda';
      }
    }
    [search,mSearch].forEach(function(inp){
      if(!inp)return;
      inp.addEventListener('input',function(){
        var v=this.value;
        if(search&&search!==inp)search.value=v;
        if(mSearch&&mSearch!==inp)mSearch.value=v;
        apply(v);
      });
    });
  },
  wireMobile:function(){
    var burger=document.getElementById('hamburger');
    var menu=document.getElementById('mobileMenu');
    function closeMenu(){
      if(menu)menu.hidden=true;
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded','false');
    }
    burger.addEventListener('click',function(){
      var open=!!menu.hidden;
      menu.hidden=!open;
      burger.classList.toggle('is-open',open);
      burger.setAttribute('aria-expanded',String(open));
    });
    if(menu)menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click',closeMenu); });
    document.addEventListener('click',function(e){
      if(menu&&!menu.hidden&&!e.target.closest('#mobileMenu')&&!e.target.closest('#hamburger'))closeMenu();
    });
  },
  wireCart:function(){
    var self=this;
    var toggle=document.getElementById('cartToggle');
    var overlay=document.getElementById('drawerOverlay');
    if(toggle)toggle.addEventListener('click',function(e){ e.preventDefault(); CartView.toggle(); });
    if(overlay)overlay.addEventListener('click',function(){ CartView.close(); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape')CartView.close(); });
    document.addEventListener('cart:update',function(){ self.updateCartBadge(); });
  },
  openCart:function(){ CartView.open(); },
  updateCartBadge:function(){
    var badge=document.getElementById('cartBadge');
    if(!badge)return;
    var n=Cart.count();
    badge.textContent=n;
    badge.hidden=n<=0;
  },
  wireShopChange:function(){
    var self=this;
    window.addEventListener('shop:change',function(){
      self.refreshBrand();
      self.refreshPromo();
    });
  },
  setActiveNav:function(raw){
    var key='home';
    if(raw.indexOf('tienda')===0||raw.indexOf('catalogo')===0||raw.indexOf('producto')===0)key='tienda';
    else if(raw.indexOf('admin')===0)key='admin';
    document.querySelectorAll('[data-nav]').forEach(function(a){
      a.classList.toggle('is-active',a.getAttribute('data-nav')===key);
    });
  }
};

window.addEventListener('DOMContentLoaded',function(){
  DeviceGate.init().then(function(){ App.start(); });
});
