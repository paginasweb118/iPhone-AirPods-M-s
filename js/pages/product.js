window.PageProduct={
  state:null,

  render:function(container,id){
    var p=DB.getProduct(id);
    var shop=DB.getSettings().shopName;
    if(!p){
      container.innerHTML=UI.emptyState('Producto no encontrado','Es posible que este producto haya sido eliminado o desactivado.','#/tienda','Ver tienda');
      document.title='Producto no encontrado — '+shop;
      return;
    }
    this.state={ index:0, qty:1 };
    var s=DB.getSettings();
    var sold=UI.isSoldOut(p);
    var imgs=Array.isArray(p.images)&&p.images.length?p.images.slice(0,20):[UI.placeholderImage(p.name)];
    var cat=DB.getCategory(p.categoryId);
    var related=DB.getActiveProducts().filter(function(x){return x.id!==p.id&&x.categoryId===p.categoryId;});
    if(related.length<4){
      DB.getActiveProducts().forEach(function(x){
        if(x.id!==p.id&&x.categoryId!==p.categoryId&&related.length<4)related.push(x);
      });
    }
    related=related.slice(0,4);
    var relatedHtml=related.length
      ?'<section class="section section--alt"><div class="container"><div class="section__head reveal"><h2 class="section__title">También te puede gustar</h2></div><div class="grid">'+related.map(function(x,i){return UI.card(x,i);}).join('')+'</div></div></section>'
      :'';

    var opts=this.optionsHtml(p,sold);
    var compat=(Array.isArray(p.compatibility)&&p.compatibility.length)
      ?'<div class="pcompat"><h3 class="pcompat__title">Compatible con</h3><div class="compat">'+UI.compatChips(p.compatibility)+'</div></div>'
      :'';
    var bread='<nav class="breadcrumb reveal"><a href="#/">Inicio</a><span>/</span><a href="#/tienda">Tienda</a>'+(cat?'<span>/</span><a href="#/tienda?cat='+cat.id+'">'+UI.esc(cat.name)+'</a>':'')+'<span>/</span><strong>'+UI.esc(p.name)+'</strong></nav>';

    container.innerHTML='<div class="container page">'+bread
      +'<div class="product reveal">'
      +'<div class="pgallery">'
      +'<div class="pgallery__main"><img id="mainImg" src="'+imgs[0]+'" alt="'+UI.esc(p.name)+'">'
      +'<span class="pgallery__count" id="galCount">1 / '+imgs.length+'</span>'
      +(imgs.length>1?'<button class="pgallery__nav pgallery__nav--prev" data-nav="-1" aria-label="Anterior">‹</button><button class="pgallery__nav pgallery__nav--next" data-nav="1" aria-label="Siguiente">›</button>':'')
      +'</div>'
      +(imgs.length>1?'<div class="pgallery__thumbs" id="thumbs">'+imgs.map(function(src,i){
        return '<button class="thumb'+(i===0?' is-active':'')+'" data-i="'+i+'"><img src="'+src+'" alt=""></button>';
      }).join('')+'</div>':'')
      +'</div>'
      +'<div class="pinfo">'
      +'<div class="pinfo__badges">'+UI.badgeList(p).map(function(b){return '<span class="pcard__badge'+(b==='OFERTA'?' pcard__badge--sale':'')+'">'+UI.esc(b)+'</span>';}).join('')+'</div>'
      +'<h1 class="pinfo__name">'+UI.esc(p.name)+'</h1>'
      +'<div class="pinfo__price">'+UI.formatPrice(p.price)+(p.oldPrice&&Number(p.oldPrice)>Number(p.price)?'<del class="pinfo__old">'+UI.formatPrice(p.oldPrice)+'</del>':'')+'</div>'
      +'<p class="pinfo__short">'+UI.esc(p.shortDesc)+'</p>'
      +'<div id="pOptions">'+opts+'</div>'
      +compat
      +'<ul class="pinfo__meta">'
      +'<li><strong>Categoría:</strong> '+UI.esc(cat?cat.name:'Sin categoría')+'</li>'
      +'<li><strong>Referencia:</strong> '+UI.esc(p.id)+'</li>'
      +'<li><strong>Stock:</strong> '+(sold?'Agotado':(p.stock>5?'Disponible':'Quedan '+p.stock))+'</li>'
      +'</ul>'
      +'</div>'
      +'</div>'

      +(p.description?'<section class="section pdesc"><div class="container"><div class="section__head reveal"><h2 class="section__title">Descripción</h2></div><div class="pdesc__body reveal">'+p.description.split(/\n\s*\n/).map(function(t){return '<p>'+UI.esc(t.trim())+'</p>';}).join('')+'</div></div></section>':'')

      +'<section class="section section--acc"><div class="container accwrap">'
      +(s.extraNote?'<details class="acc reveal"><summary>Información adicional <span>+</span></summary><div class="acc__body"><p>'+UI.esc(s.extraNote||'')+'</p></div></details>':'')
      +'</div></section>'

      +'</div>'
      +relatedHtml;

    this.bindGallery(container,imgs);
    this.bindOptions(container,p,sold);
    if(related.length){
      var rg=container.querySelector('.section--alt .grid');
      if(rg)CatalogView.bindCards(rg);
    }
    UI.reveal(container);
    document.title=p.name+' — '+shop;
  },

  optionsHtml:function(p,sold){
    var st=this.state;
    var stockNote=sold?'<div class="pstock pstock--out">AGOTADO</div>':'<div class="pstock pstock--ok">'+(p.stock>5?'Disponible':'¡Quedan solo '+p.stock+'!')+'</div>';
    var qtyHtml=sold?'':'<div class="popt popt--qty"><span class="popt__label">Cantidad</span>'
      +'<div class="qty"><button data-qty="-1" aria-label="Menos">−</button><input type="number" value="'+st.qty+'" min="1" max="99" data-qtyinput><button data-qty="1" aria-label="Más">+</button></div></div>';

    return stockNote
      +'<div class="popt__block">'+qtyHtml+'</div>'
      +'<div class="pinfo__actions">'
      +'<button class="btn btn--dark btn--lg" data-add'+(sold?' disabled':'')+'>AGREGAR AL CARRITO</button>'
      +'<button class="btn btn--outline btn--lg" data-buy'+(sold?' disabled':'')+'>COMPRAR AHORA</button>'
      +'</div>'
      +'<button class="btn btn--outline btn--lg btn--block pinfo__consult" data-consult type="button">Consultar sobre este producto</button>';
  },

  bindGallery:function(container,imgs){
    var self=this;
    var main=container.querySelector('#mainImg');
    var count=container.querySelector('#galCount');
    var setIndex=function(i){
      if(i<0)i=imgs.length-1;
      if(i>=imgs.length)i=0;
      self.state.index=i;
      main.style.opacity=0;
      setTimeout(function(){
        main.src=imgs[i];
        main.style.opacity=1;
      },160);
      if(count)count.textContent=(i+1)+' / '+imgs.length;
      var thumbs=container.querySelectorAll('.thumb');
      for(var k=0;k<thumbs.length;k++){
        thumbs[k].classList.toggle('is-active',Number(thumbs[k].getAttribute('data-i'))===i);
      }
      var tWrap=container.querySelector('#thumbs');
      if(tWrap&&thumbs[i]){
        thumbs[i].scrollIntoView({ behavior:'smooth', block:'nearest', inline:'nearest' });
      }
    };
    container.querySelectorAll('[data-nav]').forEach(function(b){
      b.addEventListener('click',function(){ setIndex(self.state.index+Number(b.getAttribute('data-nav'))); });
    });
    var thumbs=container.querySelector('#thumbs');
    if(thumbs){
      thumbs.querySelectorAll('.thumb').forEach(function(t){
        t.addEventListener('click',function(){ setIndex(Number(t.getAttribute('data-i'))); });
      });
    }
  },

  bindOptions:function(container,p,sold){
    var self=this;
    var doAdd=function(goCheckout){
      var res=Cart.add(p,{ qty:self.state.qty });
      if(!res.ok){ UI.toast(res.reason,'error'); return; }
      UI.toast('Producto agregado al carrito','success');
      if(goCheckout){ setTimeout(function(){ location.hash='#/checkout'; },400); }
      else{ setTimeout(function(){ App.openCart(); },300); }
    };
    container.querySelector('[data-add]').addEventListener('click',function(){ doAdd(false); });
    container.querySelector('[data-buy]').addEventListener('click',function(){ doAdd(true); });
    var consult=container.querySelector('[data-consult]');
    if(consult)consult.addEventListener('click',function(){ if(window.ChatUI)ChatUI.openProduct(p); });

    container.querySelectorAll('[data-qty]').forEach(function(b){
      b.addEventListener('click',function(){
        var step=Number(b.getAttribute('data-qty'));
        var inp=container.querySelector('[data-qtyinput]');
        var v=Math.max(1,Math.min(99,(Number(inp.value)||1)+step));
        inp.value=v;
        self.state.qty=v;
      });
    });
    var qinp=container.querySelector('[data-qtyinput]');
    if(qinp){
      qinp.addEventListener('change',function(){
        var v=Math.max(1,Math.min(99,Number(qinp.value)||1));
        qinp.value=v;
        self.state.qty=v;
      });
    }
  }
};
