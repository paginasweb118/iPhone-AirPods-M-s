window.CartView=(function(){
  var drawer=null;
  var overlay=null;

  function ensure(){
    if(!drawer)drawer=document.getElementById('cartDrawer');
    if(!overlay)overlay=document.getElementById('drawerOverlay');
  }
  function openState(){ return drawer&&drawer.classList.contains('is-open'); }

  function render(){
    ensure();
    if(!drawer)return;
    var items=Cart.get();
    var s=DB.getSettings();
    var head='<div class="drawer__head"><h3>Carrito <em>('+items.length+' '+(items.length===1?'artículo':'artículos')+')</em></h3>'
      +'<button class="drawer__close" data-close aria-label="Cerrar">✕</button></div>';
    if(!items.length){
      drawer.innerHTML=head
        +'<div class="drawer__body drawer__body--empty"><p>Tu carrito está vacío.</p>'
        +'<a class="btn btn--primary" href="#/tienda">Ver tienda</a></div>';
    }else{
      var itemsHtml=items.map(function(it){
        return '<div class="dirow">'
          +'<img src="'+UI.esc(it.image)+'" alt="'+UI.esc(it.name)+'">'
          +'<div class="dirow__main">'
          +'<button class="dirow__name" data-openproduct="'+it.productId+'" title="Ver producto">'+UI.esc(it.name)+'</button>'
          +'<div class="qty"><button type="button" data-qm="'+UI.esc(it.line)+'" aria-label="Menos">−</button>'
          +'<input type="number" value="'+it.qty+'" min="1" data-qin="'+UI.esc(it.line)+'" aria-label="Cantidad">'
          +'<button type="button" data-qp="'+UI.esc(it.line)+'" aria-label="Más">+</button></div>'
          +'</div>'
          +'<div class="dirow__right"><b>'+UI.formatPrice((Number(it.price)||0)*Number(it.qty))+'</b>'
          +'<button class="dirow__rm" data-rm="'+UI.esc(it.line)+'" aria-label="Eliminar">✕</button></div>'
          +'</div>';
      }).join('');
      var t=Cart.totals();
      drawer.innerHTML=head
        +'<div class="drawer__body"><div class="drawer__items">'+itemsHtml+'</div></div>'
        +'<div class="drawer__foot">'
        +'<div class="drawer__line"><span>Subtotal</span><b>'+UI.formatPrice(t.subtotal)+'</b></div>'
        +'<div class="drawer__line drawer__line--total"><span>Total</span><b>'+UI.formatPrice(t.total)+'</b></div>'
        +'<a class="btn btn--primary btn--block" href="#/checkout">Finalizar compra</a>'
        +'<button class="btn btn--ghost btn--block" data-continue>Seguir comprando</button>'
        +'</div>';
    }
    wire(drawer);
  }
  function wire(root){
    var close=root.querySelector('[data-close]');
    if(close)close.addEventListener('click',closeDrawer);
    var cont=root.querySelector('[data-continue]');
    if(cont)cont.addEventListener('click',closeDrawer);
    var checkout=root.querySelector('.drawer__foot a');
    if(checkout)checkout.addEventListener('click',closeDrawer);
    root.querySelectorAll('[data-openproduct]').forEach(function(b){
      b.addEventListener('click',function(){
        closeDrawer();
        location.hash='#/producto/'+b.dataset.openproduct;
      });
    });
    root.querySelectorAll('[data-qm]').forEach(function(b){
      b.addEventListener('click',function(){
        var inp=b.parentNode.querySelector('[data-qin]');
        Cart.updateQty(b.dataset.qm,(Number(inp.value)||1)-1);
        render();
      });
    });
    root.querySelectorAll('[data-qp]').forEach(function(b){
      b.addEventListener('click',function(){
        var inp=b.parentNode.querySelector('[data-qin]');
        Cart.updateQty(b.dataset.qp,(Number(inp.value)||1)+1);
        render();
      });
    });
    root.querySelectorAll('[data-qin]').forEach(function(inp){
      inp.addEventListener('change',function(){
        Cart.updateQty(inp.dataset.qin,Number(inp.value)||1);
        render();
      });
    });
    root.querySelectorAll('[data-rm]').forEach(function(b){
      b.addEventListener('click',function(){ Cart.remove(b.dataset.rm); render(); });
    });
  }
  function openDrawer(){
    ensure();
    render();
    drawer.classList.add('is-open');
    overlay.hidden=false;
    document.body.classList.add('no-scroll');
  }
  function closeDrawer(){
    ensure();
    if(drawer)drawer.classList.remove('is-open');
    if(overlay)overlay.hidden=true;
    document.body.classList.remove('no-scroll');
  }
  function toggle(){
    if(openState())closeDrawer();else openDrawer();
  }

  document.addEventListener('cart:update',function(){
    if(openState())render();
  });

  return { render:render, open:openDrawer, close:closeDrawer, toggle:toggle };
})();
