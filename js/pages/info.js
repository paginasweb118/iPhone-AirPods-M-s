window.InfoPages={
  content:{
    contacto:{
      title:'Contacto',
      body:function(){
        var s=DB.getSettings();
        var wa=s.whatsapp?'<a class="info__link" href="https://wa.me/'+UI.esc(String(s.whatsapp).replace(/[^\d]/g,''))+'" target="_blank" rel="noopener">WhatsApp: '+UI.esc(s.whatsapp)+'</a>':'';
        var ig=s.instagram?'<a class="info__link" href="https://instagram.com/'+UI.esc(String(s.instagram).replace(/^@/,''))+'" target="_blank" rel="noopener">Instagram: @'+UI.esc(String(s.instagram).replace(/^@/,''))+'</a>':'';
        return '<p>¿Tenés consultas sobre tu pedido o un producto? Escribinos y te respondemos a la brevedad.</p>'
          +'<div class="info__links">'+wa+'<a class="info__link" href="mailto:'+UI.esc(s.email||'')+'">Email: '+UI.esc(s.email||'')+'</a>'+ig+'</div>'
          +'<p>Horario de atención: lunes a viernes de 9 a 18 h.</p>';
      }
    },
    privacidad:{
      title:'Política de privacidad',
      body:function(){
        return '<p>En '+(DB.getSettings().shopName||'nuestra tienda')+' valoramos tu privacidad. Los datos que compartís al realizar una compra se utilizan únicamente para procesar tu pedido y brindarte soporte.</p>'
          +'<p>No vendemos ni compartimos tu información personal con terceros, salvo cuando sea necesario para procesar tu pedido o por obligación legal.</p>';
      }
    },
    terminos:{
      title:'Términos y condiciones',
      body:function(){
        return '<p>Al realizar una compra aceptás las condiciones publicadas en esta tienda: precios en moneda local, disponibilidad sujeta a stock y las condiciones indicadas en el checkout.</p>'
          +'<p>Los precios pueden variar sin previo aviso. Las promociones publicadas son válidas hasta agotar stock o la fecha indicada.</p>';
      }
    },
    sobre:{
      title:'Sobre nosotros',
      body:function(){
        var s=DB.getSettings();
        return '<p>Bienvenido a <strong>'+UI.esc(s.shopName||'nuestra tienda')+'</strong>, '+UI.esc(s.tagline||'una tienda de accesorios tecnológicos')+'.</p>'
          +'<p>Seleccionamos productos con diseño propio y calidad real, pensados para la ciudad. Trabajamos con atención cercana.</p>';
      }
    }
  },
  render:function(container,slug){
    var page=this.content[slug];
    if(!page){
      container.innerHTML=UI.emptyState('Página no encontrada','La página que buscás no existe.','#/tienda','Ver tienda');
      return;
    }
    var s=DB.getSettings();
    container.innerHTML='<div class="container page info"><h1 class="page__title">'+UI.esc(page.title)+'</h1>'
      +'<div class="info__body reveal">'+page.body()+'</div></div>';
    document.title=page.title+' — '+(s.shopName||'');
    UI.reveal(container);
  }
};
