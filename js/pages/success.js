window.PageSuccess={
  render:function(container,id){
    var o=DB.getOrder(id);
    if(!o){
      container.innerHTML=UI.emptyState('Pedido no encontrado','No encontramos tu pedido en este navegador.','#/tienda','Ver tienda');
      document.title='Pedido no encontrado';
      return;
    }
    var items=o.items||[];
    var itemsHtml=items.length?items.map(function(it){
      return '<div class="cosum__item">'
        +'<img src="'+UI.esc(it.image)+'" alt="'+UI.esc(it.name)+'">'
        +'<div class="cosum__item-info"><strong>'+UI.esc(it.name)+'</strong>'
        +'<span>Cantidad: '+it.qty+'</span>'
        +'<b>'+UI.formatPrice((Number(it.price)||0)*Number(it.qty))+'</b></div>'
        +'</div>';
    }).join(''):'<p class="muted">Sin artículos.</p>';

    var cust=o.customer||{};
    var pay=o.paymentDetails||{};
    var payHtml='';
    if(o.paymentMethod==='Transferencia bancaria'){
      var rows=[
        ['Titular',pay.holder],
        ['Banco',pay.bank],
        ['Tipo de cuenta',pay.accountType],
        ['Número de cuenta',pay.accountNumber],
        ['Datos adicionales',pay.extra]
      ].filter(function(r){ return r[1]; }).map(function(r){
        return '<div class="paybox__row"><span>'+UI.esc(r[0])+'</span><strong>'+UI.esc(r[1])+'</strong></div>';
      }).join('');
      payHtml='<div class="success__box success__box--pay">'
        +'<h4>Realizá la transferencia</h4>'
        +rows
        +(pay.instructions?'<p class="paybox__note">'+UI.esc(pay.instructions)+'</p>':'')
        +'</div>';
    }else if(o.paymentMethod===(pay.title||'Pagar en el momento')){
      payHtml='<div class="success__box success__box--pay">'
        +'<h4>'+UI.esc(pay.title||'Pagar en el momento')+'</h4>'
        +(pay.instructions?'<p class="paybox__note">'+UI.esc(pay.instructions)+'</p>':'')
        +(pay.conditions?'<p class="paybox__note">'+UI.esc(pay.conditions)+'</p>':'')
        +'</div>';
    }

    container.innerHTML='<div class="container page">'
      +'<div class="success reveal">'
      +'<div class="success__check">✓</div>'
      +'<h1>¡Gracias por tu compra!</h1>'
      +'<p class="success__sub">Tu pedido <strong>'+UI.esc(o.id)+'</strong> fue confirmado. Te enviamos los detalles a <strong>'+UI.esc(cust.email||'')+'</strong>.</p>'
      +payHtml
      +'<div class="success__box">'
      +'<div class="success__line"><span>Cliente</span><strong>'+UI.esc(cust.firstName||'')+'</strong></div>'
      +'<div class="success__line"><span>Pago</span><strong>'+UI.esc(o.paymentMethod||'')+'</strong></div>'
      +'<div class="success__line"><span>Estado</span><strong>'+UI.esc(o.status||'')+'</strong></div>'
      +'<div class="success__items">'+itemsHtml+'</div>'
      +'<div class="success__line total"><span>Total</span><strong>'+UI.formatPrice(o.total)+'</strong></div>'
      +'</div>'
      +'<a class="btn btn--primary btn--lg" href="#/tienda">Seguir comprando</a>'
      +'</div></div>';
    UI.reveal(container);
    document.title='Pedido confirmado — '+DB.getSettings().shopName;
  }
};
