window.PageCheckout={
  render:function(container){
    var items=Cart.get();
    var s=DB.getSettings();
    if(!items.length){
      container.innerHTML=UI.emptyState('Tu carrito está vacío','Agregá productos desde la tienda para poder finalizar la compra.','#/tienda','Ver tienda');
      document.title='Carrito vacío — '+DB.getSettings().shopName;
      return;
    }

    var subTotal=Cart.subtotal();
    var spot=Object.assign({enabled:false,title:'Pagar en el momento',instructions:'',conditions:''},s.payOnSpot||{});
    var payOpts=[{id:'spot',label:spot.title||'Pagar en el momento'}];

    function spotHtml(){
      return '<div class="paybox">'
        +'<h4 class="paybox__title">'+UI.esc(spot.title||'Pagar en el momento')+'</h4>'
        +(spot.instructions?'<p class="paybox__note">'+UI.esc(spot.instructions)+'</p>':'')
        +(spot.conditions?'<p class="paybox__note">'+UI.esc(spot.conditions)+'</p>':'')
        +'</div>';
    }

    var itemsHtml=items.map(function(it){
      return '<div class="cosum__item">'
        +'<img src="'+UI.esc(it.image)+'" alt="'+UI.esc(it.name)+'">'
        +'<div class="cosum__item-info"><strong>'+UI.esc(it.name)+'</strong>'
        +'<span>Cantidad: '+it.qty+'</span>'
        +'<b>'+UI.formatPrice((Number(it.price)||0)*Number(it.qty))+'</b></div>'
        +'</div>';
    }).join('');

    container.innerHTML='<div class="container page">'
      +'<nav class="breadcrumb reveal"><a href="#/">Inicio</a><span>/</span><a href="#/tienda">Tienda</a><span>/</span><strong>Finalizar compra</strong></nav>'
      +'<h1 class="page__title reveal">Finalizar compra</h1>'
      +'<div class="checkout reveal">'
      +'<form class="checkout__form" novalidate>'
      +'<h3 class="checkout__form-title">Datos de contacto</h3>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="cName">Nombre *</label>'
      +'<input class="input" id="cName" name="name" placeholder="Tu nombre" required><small class="error-text">Indicá tu nombre.</small></div>'
      +'<div class="field"><label class="label" for="cEmail">Correo electrónico *</label>'
      +'<input class="input" id="cEmail" name="email" type="email" placeholder="tu@correo.com" required><small class="error-text">Indicá un correo válido.</small></div>'
      +'</div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="cPhone">Teléfono *</label>'
      +'<input class="input" id="cPhone" name="phone" type="tel" placeholder="+598 99 000 000" required><small class="error-text">Indicá tu teléfono.</small></div>'
      +'<div class="field"><label class="label" for="cAddress">Dirección *</label>'
      +'<input class="input" id="cAddress" name="address" placeholder="Calle, número, esquina" required><small class="error-text">Indicá tu dirección.</small></div>'
      +'</div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="cCity">Ciudad *</label>'
      +'<input class="input" id="cCity" name="city" placeholder="Ciudad" required><small class="error-text">Indicá tu ciudad.</small></div>'
      +'<div class="field"><label class="label" for="cDept">Departamento *</label>'
      +'<input class="input" id="cDept" name="department" placeholder="Departamento" required><small class="error-text">Indicá tu departamento.</small></div>'
      +'</div>'
      +'<h3 class="checkout__form-title">Método de pago</h3>'
      +(payOpts.length
        ?'<div class="radio-list">'+payOpts.map(function(m,i){
          return '<label class="radio"><input type="radio" name="pay" value="'+m.id+'"'+(i===0?' checked':'')+'><span>'+UI.esc(m.label)+'</span></label>';
        }).join('')+'</div>'
        :'<p class="muted">No hay métodos de pago disponibles. Contactanos para completar tu compra.</p>')
      +'<div id="payBox"></div>'
      +'<button class="btn btn--primary btn--lg btn--block" type="submit" '+(payOpts.length?'':'disabled')+'>Confirmar compra · <span data-total></span></button>'
      +'<p class="checkout__note">Al confirmar se registrará tu pedido y se guardará en este navegador.</p>'
      +'</form>'
      +'<aside class="checkout__summary">'
      +'<h3>Tu pedido</h3>'
      +'<div class="cosum__items">'+itemsHtml+'</div>'
      +'<dl class="checkout__totals" data-totals></dl>'
      +'<div class="checkout__recap"><span>Pago</span><strong data-payrecap>—</strong></div>'
      +'</aside>'
      +'</div></div>';

    var form=container.querySelector('.checkout__form');
    var totalEl=container.querySelector('[data-total]');
    var totalsEl=container.querySelector('[data-totals]');
    var payBox=container.querySelector('#payBox');
    var payRecap=container.querySelector('[data-payrecap]');

    function currentPay(){
      return form.elements.pay?form.elements.pay.value:'';
    }
    function renderPayBox(){
      if(currentPay()==='spot')payBox.innerHTML=spotHtml();
      else payBox.innerHTML='';
      payRecap.textContent=spot.title||'Pagar en el momento';
    }
    function renderTotals(){
      totalsEl.innerHTML='<div><dt>Subtotal</dt><dd>'+UI.formatPrice(subTotal)+'</dd></div>'
        +'<div class="total"><dt>Total</dt><dd>'+UI.formatPrice(subTotal)+'</dd></div>';
      totalEl.textContent=UI.formatPrice(subTotal);
    }
    renderPayBox();
    renderTotals();
    form.addEventListener('change',function(){
      renderPayBox();
      renderTotals();
    });

    form.addEventListener('submit',function(e){
      e.preventDefault();
      var f=form.elements;
      var ok=true;
      function check(n,bad,msg){
        var el=f[n];
        el.closest('.field').classList.toggle('is-invalid',bad);
        el.closest('.field').querySelector('.error-text').textContent=msg;
        if(bad)ok=false;
      }
      var email=String(f.email.value||'').trim();
      var emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      check('name',!String(f.name.value||'').trim(),'Indicá tu nombre.');
      check('email',!emailOk,'Indicá un correo válido.');
      check('phone',!String(f.phone.value||'').trim(),'Indicá tu teléfono.');
      check('address',!String(f.address.value||'').trim(),'Indicá tu dirección.');
      check('city',!String(f.city.value||'').trim(),'Indicá tu ciudad.');
      check('department',!String(f.department.value||'').trim(),'Indicá tu departamento.');
      var payId=currentPay();
      if(payOpts.length&&!payId){ UI.toast('Elegí un método de pago.','error'); return; }
      if(!ok){ UI.toast('Revisá los campos marcados.','error'); return; }

      var paymentName=spot.title||'Pagar en el momento';
      var paymentDetails={ title:spot.title, instructions:spot.instructions, conditions:spot.conditions };
      var order=DB.addOrder({
        customer:{
          firstName:String(f.name.value||'').trim(),
          email:email,
          phone:String(f.phone.value||'').trim(),
          address:String(f.address.value||'').trim(),
          city:String(f.city.value||'').trim(),
          department:String(f.department.value||'').trim()
        },
        shippingMethod:'',
        paymentMethod:paymentName,
        paymentDetails:paymentDetails,
        items:items.map(function(it){
          return {
            productId:it.productId,
            name:it.name,
            image:it.image,
            price:Number(it.price)||0,
            qty:Number(it.qty)||1
          };
        }),
        subtotal:subTotal,
        shipping:0,
        total:subTotal
      });
      items.forEach(function(it){
        DB.decrementStock(it.productId,it.qty);
      });
      Cart.clear();
      UI.toast('¡Compra confirmada!','success');
      setTimeout(function(){ location.hash='#/exito/'+order.id; },500);
    });
    UI.reveal(container);
    document.title='Finalizar compra — '+DB.getSettings().shopName;
  }
};
