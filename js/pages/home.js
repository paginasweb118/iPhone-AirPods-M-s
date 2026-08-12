window.PageHome={
  render:function(container){
    var self=this;
    var s=DB.getSettings();
    var cat=DB.getCategories().slice().sort(function(a,b){return a.order-b.order;});
    var featured=DB.getActiveProducts().filter(function(p){return p.isFeatured;});

    var catsHtml='';
    if(cat.length){
      catsHtml='<div class="catgrid">'+cat.map(function(c){
        return '<a class="catcard reveal" href="#/tienda?cat='+c.id+'">'
          +'<span class="catcard__media"><img src="'+c.image+'" alt="'+UI.esc(c.name)+'" loading="lazy"></span>'
          +'<span class="catcard__name">'+UI.esc(c.name)+'</span></a>';
      }).join('')+'</div>';
    }else{
      catsHtml=UI.emptyState('Sin categorías','Todavía no se crearon categorías desde el panel.');
    }

    var models=DB.getIPhoneModels();
    var modelsHtml='';
    if(models.length){
      modelsHtml='<section class="section section--models">'
        +'<div class="container"><div class="section__head reveal"><h2 class="section__title">Compatible con tu iPhone</h2>'
        +'<p class="section__sub">Elegí tu modelo y encontrá fundas y accesorios compatibles</p></div>'
        +'<div class="modelstrip reveal">'+models.map(function(m,i){
          return '<a class="modelchip'+(i>6?' modelchip--more':'')+'" href="#/tienda?model='+encodeURIComponent(m)+'">'+UI.esc(m)+'</a>';
        }).join('')+'</div>'
        +'<p class="modelstrip__note muted reveal">¿No encontrás tu modelo? Podés agregarlo desde el panel de administración.</p>'
        +'</div></section>';
    }

    var featuredHtml='';
    if(featured.length){
      featuredHtml='<section class="section section--alt">'
        +'<div class="container"><div class="section__head reveal"><h2 class="section__title">Destacados</h2><p class="section__sub">Elegidos por nuestro equipo</p></div>'
        +'<div id="featuredCatalog"></div></div></section>';
    }

    container.innerHTML=
       '<section class="hero reveal" style="background-image:url(\''+s.heroImage+'\')">'
      +'<div class="hero__veil"></div>'
      +'<div class="container hero__content">'
      +'<span class="hero__eyebrow">'+UI.esc(s.tagline||'')+'</span>'
      +'<h1 class="hero__title">'+UI.esc(s.heroTitle||'')+'</h1>'
      +'<p class="hero__sub">'+UI.esc(s.heroSubtitle||'')+'</p>'
      +'<a class="btn btn--light btn--lg" href="#/tienda">VER TIENDA</a>'
      +'</div></section>'

      +'<section class="values">'
      +'<div class="container values__grid">'
      +'<div class="value"><span class="value__icon">💬</span><strong>Atención directa</strong><span>'+(s.whatsapp?'WhatsApp disponible':'Escribinos cuando quieras')+'</span></div>'
      +'</div></section>'

      +'<section class="section">'
      +'<div class="container"><div class="section__head reveal"><h2 class="section__title">Novedades</h2><p class="section__sub">Lo último que llegó a la tienda</p></div>'
      +'<div id="newCatalog"></div></div></section>'

      +'<section class="section section--alt">'
      +'<div class="container"><div class="section__head reveal"><h2 class="section__title">Categorías</h2><p class="section__sub">Explorá por sección</p></div>'
      +catsHtml
      +'</div></section>'

      +modelsHtml
      +featuredHtml

      +'<section class="cta">'
      +'<div class="container cta__inner">'
      +'<h2 class="cta__title">¿Buscás un accesorio para tu iPhone?</h2>'
      +'<p class="cta__sub">Explorá toda la tienda y encontrá lo que tu equipo necesita.</p>'
      +'<a class="btn btn--dark btn--lg" href="#/tienda">IR A LA TIENDA</a>'
      +'</div></section>';

    var newCat=container.querySelector('#newCatalog');
    CatalogView.renderInto(newCat,{ filters:false, limit:8, linkMore:'#/tienda', blank:true });
    if(featuredHtml){
      var featCat=container.querySelector('#featuredCatalog');
      CatalogView.renderInto(featCat,{ filters:false, limit:4, linkMore:'#/tienda?destacados=1' });
    }
    UI.reveal(container);
    document.title=s.shopName+' — Inicio';
  }
};
