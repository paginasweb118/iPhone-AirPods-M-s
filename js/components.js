(function(){
  function esc(s){
    return String(s==null?'':s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  }
  function currencySymbol(){ return DB.getSettings().currency||'$'; }
  function formatPrice(n){
    var num=Number(n)||0;
    if(isNaN(num))num=0;
    var decimals=(Math.round(num*100)%100===0)?0:2;
    var s=num.toFixed(decimals).split('.');
    s[0]=s[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');
    return currencySymbol()+s.join(',');
  }
  function isSoldOut(p){ return !p||p.active===false||p.status==='agotado'||(Number(p.stock)<=0); }
  function badgeList(p){
    var out=[];
    var tags=Array.isArray(p.tags)?p.tags:[];
    function hasTag(t){ for(var i=0;i<tags.length;i++){ if(String(tags[i]).toUpperCase().indexOf(t)>=0)return true; } return false; }
    if(p.isSale||(p.oldPrice&&Number(p.oldPrice)>Number(p.price))||hasTag('OFERTA'))out.push('OFERTA');
    if(p.isNew||hasTag('NUEVO'))out.push('NUEVO');
    tags.forEach(function(t){
      var u=String(t).toUpperCase();
      if(u==='OFERTA'||u==='NUEVO')return;
      if(out.length>=2)return;
      out.push(u);
    });
    return out;
  }

  function compatLine(p){
    var c=p&&Array.isArray(p.compatibility)?p.compatibility:[];
    if(!c.length)return '';
    var shown=c.slice(0,2).join(' · ')+(c.length>2?' · …':'');
    return 'Compatible con '+shown;
  }
  function compatChips(models){
    return (Array.isArray(models)?models:[]).map(function(m){
      return '<span class="compat__chip">'+esc(m)+'</span>';
    }).join('');
  }

  function svgPlaceholder(label,hue,idx,w,h,big){
    var c1='hsl('+hue+',34%,14%)';
    var c2='hsl('+((hue+40)%360)+',30%,30%)';
    var letter=(label||'?').charAt(0).toUpperCase();
    var svg="<svg xmlns='http://www.w3.org/2000/svg' width='"+w+"' height='"+h+"' viewBox='0 0 "+w+" "+h+"'>"
      +"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>"
      +"<stop offset='0' stop-color='"+c1+"'/><stop offset='1' stop-color='"+c2+"'/></linearGradient>"
      +"<radialGradient id='r' cx='0.8' cy='0.15' r='0.8'>"
      +"<stop offset='0' stop-color='rgba(255,255,255,0.14)'/><stop offset='1' stop-color='rgba(255,255,255,0)'/></radialGradient></defs>"
      +"<rect width='"+w+"' height='"+h+"' fill='url(#g)'/>"
      +"<rect width='"+w+"' height='"+h+"' fill='url(#r)'/>"
      +"<text x='50%' y='46%' font-size='"+big+"' text-anchor='middle' dominant-baseline='central' font-family='Arial Black,Arial,sans-serif' font-weight='900' fill='rgba(255,255,255,0.22)'>"+esc(letter)+"</text>"
      +"<text x='24' y='"+(h-28)+"' font-size='26' font-family='Segoe UI,Arial,sans-serif' font-weight='700' fill='rgba(255,255,255,0.85)' letter-spacing='2'>"+esc(label)+"</text></svg>";
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  function placeholderImage(label,hue,idx){
    return svgPlaceholder(label,hue||0,idx||0,800,1000,300);
  }
  function heroImage(){
    var svg="<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='800' viewBox='0 0 1600 800'>"
      +"<defs><linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>"
      +"<stop offset='0' stop-color='#101014'/><stop offset='1' stop-color='#1f1f27'/></linearGradient>"
      +"<pattern id='grid' width='80' height='80' patternUnits='userSpaceOnUse'>"
      +"<path d='M80 0H0V80' fill='none' stroke='rgba(255,255,255,0.05)' stroke-width='1'/></pattern></defs>"
      +"<rect width='1600' height='800' fill='url(#bg)'/>"
      +"<rect width='1600' height='800' fill='url(#grid)'/>"
      +"<circle cx='1280' cy='140' r='260' fill='rgba(255,255,255,0.05)'/>"
      +"<circle cx='200' cy='640' r='180' fill='rgba(255,255,255,0.04)'/>"
      +"<path d='M0 620 L1600 560' stroke='rgba(255,255,255,0.08)' stroke-width='2'/>"
      +"<path d='M0 700 L1600 640' stroke='rgba(255,255,255,0.05)' stroke-width='2'/></svg>";
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  function categoryImage(name,hue){
    var w=600,h=700;
    var letter=(name||'?').charAt(0).toUpperCase();
    var c1='hsl('+hue+',36%,16%)';
    var c2='hsl('+((hue+40)%360)+',32%,34%)';
    var svg="<svg xmlns='http://www.w3.org/2000/svg' width='"+w+"' height='"+h+"' viewBox='0 0 "+w+" "+h+"'>"
      +"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>"
      +"<stop offset='0' stop-color='"+c1+"'/><stop offset='1' stop-color='"+c2+"'/></linearGradient></defs>"
      +"<rect width='"+w+"' height='"+h+"' fill='url(#g)'/>"
      +"<text x='50%' y='45%' font-size='260' text-anchor='middle' dominant-baseline='central' font-family='Arial Black,Arial,sans-serif' font-weight='900' fill='rgba(255,255,255,0.2)'>"+esc(letter)+"</text>"
      +"<text x='28' y='"+(h-30)+"' font-size='30' font-family='Segoe UI,Arial,sans-serif' font-weight='800' fill='#fff' letter-spacing='4'>"+esc(name)+"</text></svg>";
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }

  function productCard(p,idx){
    var delay=((idx||0)%12)*50;
    var imgs=Array.isArray(p.images)?p.images:[];
    var sold=isSoldOut(p);
    var badges=badgeList(p);
    var badgesHtml=badges.map(function(b){
      return '<span class="pcard__badge'+(b==='OFERTA'?' pcard__badge--sale':'')+'">'+esc(b)+'</span>';
    }).join('');
    var second=imgs[1]?'<img class="pcard__img pcard__img--second" src="'+imgs[1]+'" alt="" loading="lazy">':'';
    var priceOld=(p.oldPrice&&Number(p.oldPrice)>Number(p.price))
      ?'<del class="pcard__old">'+formatPrice(p.oldPrice)+'</del>':'';
    var href='#/producto/'+p.id;
    return '<article class="pcard reveal" style="animation-delay:'+delay+'ms" data-id="'+p.id+'" tabindex="0" role="link" aria-label="Ver '+esc(p.name)+'">'
      +'<div class="pcard__media">'
      +'<a class="pcard__link" href="'+href+'" aria-label="Ver '+esc(p.name)+'">'
      +'<img class="pcard__img" src="'+imgs[0]+'" alt="'+esc(p.name)+'" loading="lazy">'
      +second
      +'</a>'
      +(badgesHtml?'<div class="pcard__badges">'+badgesHtml+'</div>':'')
      +(sold?'<div class="pcard__soldout"><span>AGOTADO</span></div>':'')
      +'<span class="pcard__quick">VER PRODUCTO</span>'
      +'</div>'
      +'<div class="pcard__body">'
      +'<h3 class="pcard__name"><a href="'+href+'">'+esc(p.name)+'</a></h3>'
      +'<div class="pcard__price"><span class="pcard__now">'+formatPrice(p.price)+'</span>'+priceOld+'</div>'
      +(compatLine(p)?'<span class="pcard__compat">'+esc(compatLine(p))+'</span>':'')
      +'</div></article>';
  }

  function skeletonCard(){
    return '<div class="pcard pcard--skeleton"><div class="pcard__media shimmer"></div>'
      +'<div class="pcard__body"><div class="shimmer sline" style="width:70%"></div>'
      +'<div class="shimmer sline" style="width:40%"></div></div></div>';
  }
  function skeletonGrid(count){
    var out='';
    for(var i=0;i<count;i++)out+=skeletonCard();
    return '<div class="grid">'+out+'</div>';
  }

  function emptyState(title,msg,opts,label){
    if(typeof opts==='string'){ opts={ hash:opts, label:label||'Ver tienda' }; }
    opts=opts||{};
    var cta='';
    if(opts.hash){ cta='<a class="btn btn--dark" href="'+esc(opts.hash)+'">'+esc(opts.label||'Ver tienda')+'</a>'; }
    if(opts.action){ cta='<button class="btn btn--dark" data-action>'+esc(opts.label||'Recargar')+'</button>'; }
    return '<div class="empty reveal">'
      +'<span class="empty__icon">'+esc(opts.icon||'◌')+'</span>'
      +'<h3>'+esc(title)+'</h3>'
      +'<p>'+esc(msg)+'</p>'+cta+'</div>';
  }

  function toast(msg,type){
    type=type||'success';
    var root=document.getElementById('toastRoot');
    var icon=type==='success'?'✓':(type==='error'?'✕':'i');
    var el=document.createElement('div');
    el.className='toast toast--'+type;
    el.innerHTML='<span class="toast__icon">'+icon+'</span><span>'+esc(msg)+'</span>';
    root.appendChild(el);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add('toast--show'); }); });
    setTimeout(function(){
      el.classList.remove('toast--show');
      setTimeout(function(){ el.remove(); },320);
    },2600);
  }

  function confirm(opts){
    var root=document.getElementById('modalRoot');
    root.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="'+esc(opts.title||'Confirmar')+'">'
      +'<div class="modal__card">'
      +'<h3>'+esc(opts.title||'¿Confirmar acción?')+'</h3>'
      +'<p>'+esc(opts.message||'')+'</p>'
      +'<div class="modal__actions">'
      +'<button class="btn btn--ghost" data-close>'+esc(opts.cancelLabel||'Cancelar')+'</button>'
      +'<button class="btn btn--danger" data-ok>'+esc(opts.confirmLabel||'Confirmar')+'</button>'
      +'</div></div></div>';
    var done=false;
    function close(){ if(done)return; done=true; root.innerHTML=''; }
    root.querySelector('[data-close]').addEventListener('click',close);
    root.querySelector('[data-ok]').addEventListener('click',function(){
      close();
      if(typeof opts.onConfirm==='function')opts.onConfirm();
    });
    root.querySelector('.modal').addEventListener('click',function(e){
      if(e.target===this)close();
    });
  }

  function processFile(file,maxSize){
    maxSize=maxSize||1000;
    return new Promise(function(resolve,reject){
      if(!file||!file.type||file.type.indexOf('image/')!==0){
        reject(new Error('Elige un archivo de imagen.'));
        return;
      }
      var reader=new FileReader();
      reader.onload=function(e){
        var img=new Image();
        img.onload=function(){
          var k=Math.min(1,maxSize/Math.max(img.width,img.height));
          var w=Math.round(img.width*k),h=Math.round(img.height*k);
          var cv=document.createElement('canvas');
          cv.width=w;cv.height=h;
          cv.getContext('2d').drawImage(img,0,0,w,h);
          resolve(cv.toDataURL('image/jpeg',0.78));
        };
        img.onerror=function(){ reject(new Error('No se pudo leer la imagen.')); };
        img.src=e.target.result;
      };
      reader.onerror=function(){ reject(new Error('No se pudo leer el archivo.')); };
      reader.readAsDataURL(file);
    });
  }

  var observer=null;
  function reveal(root){
    if(!window.IntersectionObserver)return;
    if(!observer){
      observer=new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(en.isIntersecting){
            en.target.classList.add('is-visible');
            observer.unobserve(en.target);
          }
        });
      },{ threshold:0.06 });
    }
    var els=root?root.querySelectorAll('.reveal'):document.querySelectorAll('.reveal');
    for(var i=0;i<els.length;i++){ observer.observe(els[i]); }
  }

  window.UI={
    esc:esc,
    escapeHtml:esc,
    formatPrice:formatPrice,
    isSoldOut:isSoldOut,
    badgeList:badgeList,
    placeholderImage:placeholderImage,
    heroImage:heroImage,
    categoryImage:categoryImage,
    compatLine:compatLine,
    compatChips:compatChips,
    card:productCard,
    skeletonCard:skeletonCard,
    skeletonGrid:skeletonGrid,
    emptyState:emptyState,
    toast:toast,
    confirm:confirm,
    processFile:processFile,
    reveal:reveal
  };
})();
