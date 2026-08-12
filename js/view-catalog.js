window.CatalogView=(function(){
  var SEARCH_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

  function categoryName(id){
    var c=DB.getCategory(id);
    return c?c.name:'';
  }

  function filterProducts(list){
    var q=(Store.query||'').trim().toLowerCase();
    var cat=Store.categoryId||'all';
    var model=Store.model||'all';
    var max=Number(Store.maxPrice)||0;
    var out=list.filter(function(p){
      if(p.active===false)return false;
      if(Store.availability&&UI.isSoldOut(p))return false;
      if(Store.featuredOnly&&!p.isFeatured)return false;
      if(Store.saleOnly&&!(p.isSale||(p.oldPrice&&Number(p.oldPrice)>Number(p.price))))return false;
      if(cat!=='all'&&p.categoryId!==cat)return false;
      if(model!=='all'&&!((p.compatibility||[]).indexOf(model)!==-1))return false;
      if(max>0&&(Number(p.price)||0)>max)return false;
      if(q){
        var hay=(p.name+' '+(p.shortDesc||'')+' '+(p.description||'')+' '+categoryName(p.categoryId)+' '+(p.tags||[]).join(' ')+' '+(p.compatibility||[]).join(' ')).toLowerCase();
        if(hay.indexOf(q)===-1)return false;
      }
      return true;
    });
    var sort=Store.sort||'new';
    out.sort(function(a,b){
      if(sort==='price-asc')return (Number(a.price)||0)-(Number(b.price)||0);
      if(sort==='price-desc')return (Number(b.price)||0)-(Number(a.price)||0);
      if(sort==='featured'){
        if(!!a.isFeatured!==!!b.isFeatured)return a.isFeatured?-1:1;
        return (b.createdAt||0)-(a.createdAt||0);
      }
      return (b.createdAt||0)-(a.createdAt||0);
    });
    return out;
  }

  function chipsHtml(cats,current){
    return '<button class="chip'+(current==='all'?' chip--active':'')+'" data-cat="all">Todas</button>'
      +cats.map(function(c){
        return '<button class="chip'+(current===c.id?' chip--active':'')+'" data-cat="'+c.id+'">'+UI.esc(c.name)+'</button>';
      }).join('');
  }

  function maxProductPrice(){
    var ps=DB.getActiveProducts();
    var m=0;
    ps.forEach(function(p){ m=Math.max(m,Number(p.price)||0); });
    return m;
  }

  function toolbarHtml(opts){
    var s=DB.getSettings();
    var m=maxProductPrice();
    var max=Math.max(500,Math.ceil(m/500)*500);
    var cur=Number(Store.maxPrice)||0;
    return '<div class="ctoolbar">'
      +'<div class="ctoolbar__row">'
      +'<div class="csearch">'+SEARCH_SVG
      +'<input class="input csearch__input" data-search type="search" placeholder="Buscar productos…" value="'+UI.esc(Store.query)+'" autocomplete="off"></div>'
      +'<div class="cselect"><label for="sortSel">Ordenar</label>'
      +'<select class="input" id="sortSel" data-sort>'
      +'<option value="new"'+(Store.sort==='new'?' selected':'')+'>Novedades</option>'
      +'<option value="featured"'+(Store.sort==='featured'?' selected':'')+'>Destacados</option>'
      +'<option value="price-asc"'+(Store.sort==='price-asc'?' selected':'')+'>Precio: menor a mayor</option>'
      +'<option value="price-desc"'+(Store.sort==='price-desc'?' selected':'')+'>Precio: mayor a menor</option>'
      +'</select></div>'
      +'<div class="cselect"><label for="modelSel">Modelo compatible</label>'
      +'<select class="input" id="modelSel" data-model>'
      +'<option value="all"'+(Store.model==='all'?' selected':'')+'>Todos los modelos</option>'
      +DB.getIPhoneModels().map(function(m){ return '<option value="'+UI.esc(m)+'"'+(Store.model===m?' selected':'')+'>'+UI.esc(m)+'</option>'; }).join('')
      +'</select></div>'
      +'</div>'
      +'<div class="ctoolbar__row ctoolbar__row--filters">'
      +'<label class="toggle"><input type="checkbox" data-avail'+(Store.availability?' checked':'')+'><span>Solo disponibles</span></label>'
      +'<label class="toggle"><input type="checkbox" data-feat'+(Store.featuredOnly?' checked':'')+'><span>Destacados</span></label>'
      +'<label class="toggle"><input type="checkbox" data-sale'+(Store.saleOnly?' checked':'')+'><span>En oferta</span></label>'
      +'<div class="pricefilter">'
      +'<label for="maxPrice">Precio máx.: <strong data-pricelabel>'+(cur>0?UI.formatPrice(cur):'Todos')+'</strong></label>'
      +'<input type="range" id="maxPrice" data-maxprice min="0" max="'+max+'" step="100" value="'+cur+'">'
      +'</div>'
      +'</div>'
      +'<div class="ctoolbar__row"><div class="chips" data-chips>'+chipsHtml(DB.getCategories(),Store.categoryId)+'</div></div>'
      +'</div>';
  }

  function renderInto(container,opts){
    opts=opts||{};
    var showFilters=opts.filters!==false;
    var limit=opts.limit||0;
    container.innerHTML='<div class="catalog" data-catalog>'
      +(opts.title?'<div class="catalog__head"><h2 class="catalog__title">'+UI.esc(opts.title)+'</h2><span class="catalog__count" data-count></span></div>':'')
      +(showFilters?toolbarHtml(opts):'')
      +'<div class="grid" data-grid></div>'
      +'<div class="catalog__more" data-more></div>'
      +'</div>';
    bindToolbar(container);
    render(container,opts);
  }

  function bindToolbar(container){
    var root=container.querySelector('[data-catalog]');
    var search=root.querySelector('[data-search]');
    if(search){
      search.addEventListener('input',function(){ Store.query=search.value; render(container,container._catalogOpts||{}); });
    }
    var sort=root.querySelector('[data-sort]');
    if(sort){
      sort.addEventListener('change',function(){ Store.sort=sort.value; render(container,container._catalogOpts||{}); });
    }
    var modelSel=root.querySelector('[data-model]');
    if(modelSel){
      modelSel.addEventListener('change',function(){ Store.model=modelSel.value; render(container,container._catalogOpts||{}); });
    }
    var avail=root.querySelector('[data-avail]');
    if(avail)avail.addEventListener('change',function(){ Store.availability=avail.checked; render(container,container._catalogOpts||{}); });
    var feat=root.querySelector('[data-feat]');
    if(feat)feat.addEventListener('change',function(){ Store.featuredOnly=feat.checked; render(container,container._catalogOpts||{}); });
    var sale=root.querySelector('[data-sale]');
    if(sale)sale.addEventListener('change',function(){ Store.saleOnly=sale.checked; render(container,container._catalogOpts||{}); });
    var price=root.querySelector('[data-maxprice]');
    if(price)price.addEventListener('input',function(){ Store.maxPrice=Number(price.value); render(container,container._catalogOpts||{}); });
  }

  function render(container,opts){
    opts=container._catalogOpts||opts||{};
    container._catalogOpts=opts;
    var root=container.querySelector?container.querySelector('[data-catalog]'):null;
    if(!root&&container.classList&&container.classList.contains('catalog'))root=container;
    if(!root)return;

    var limit=opts.limit||0;
    var list=filterProducts(DB.getActiveProducts());
    if(limit>0)list=list.slice(0,limit);

    var count=root.querySelector('[data-count]');
    if(count){
      count.textContent=Store.query?list.length+(list.length===1?' resultado':' resultados'):list.length+(list.length===1?' producto':' productos');
    }

    var chips=root.querySelector('[data-chips]');
    if(chips){
      chips.innerHTML=chipsHtml(DB.getCategories(),Store.categoryId);
      chips.querySelectorAll('[data-cat]').forEach(function(b){
        b.addEventListener('click',function(){
          Store.categoryId=b.dataset.cat;
          render(container,opts);
        });
      });
    }

    var grid=root.querySelector('[data-grid]');
    if(list.length){
      grid.innerHTML=list.map(function(p,i){ return UI.card(p,i); }).join('');
      bindCards(grid);
    }else{
      grid.innerHTML=UI.emptyState('Sin resultados','No encontramos productos con esos filtros. Probá con otros criterios o limpiá la búsqueda.',{
        label:'Limpiar filtros',
        action:true
      });
      var btn=grid.querySelector('[data-action]');
      if(btn){
        btn.addEventListener('click',function(){
          Store.query='';Store.categoryId='all';Store.model='all';Store.maxPrice=0;Store.availability=false;Store.featuredOnly=false;Store.saleOnly=false;Store.sort='new';
          renderInto(container,opts);
        });
      }
    }

    var more=root.querySelector('[data-more]');
    if(more){
      more.innerHTML='';
      if(opts.linkMore){
        more.innerHTML='<a class="btn btn--dark btn--lg" href="'+UI.esc(opts.linkMore)+'">VER MÁS</a>';
      }
    }
    UI.reveal(grid);
  }

  function bindCards(grid){
    grid.querySelectorAll('.pcard').forEach(function(card){
      var go=function(){
        var href='#/producto/'+card.dataset.id;
        if(location.hash!==href)location.hash=href;
      };
      card.addEventListener('click',function(e){ if(e.target.closest('a'))return; go(); });
      card.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' ')go(); });
    });
  }

  return { renderInto:renderInto, render:render, bindCards:bindCards, filterProducts:filterProducts };
})();
