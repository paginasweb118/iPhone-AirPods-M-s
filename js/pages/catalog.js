window.PageCatalog={
  render:function(container,query){
    query=query||{};
    if(query.cat)Store.categoryId=query.cat;
    if(query.model)Store.model=query.model;
    if(query.q!==undefined)Store.query=query.q;
    if(query.oferta==='1')Store.saleOnly=true;
    if(query.destacados==='1')Store.featuredOnly=true;
    if(query.sort)Store.sort=query.sort;
    container.innerHTML='<section class="page"><div class="container" id="catalogPage"></div></section>';
    CatalogView.renderInto(container.querySelector('#catalogPage'),{ title:'Tienda' });
    document.title=DB.getSettings().shopName+' — Tienda';
  }
};
