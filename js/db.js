(function(){
  var PREFIX='urbn_';
  var SEED_VERSION=4;
  var ORDER_STATUS=['Pendiente','Confirmado','Preparando','Enviado','Entregado','Cancelado'];
  var IPHONE_MODELS=[
    'iPhone 7','iPhone 7 Plus',
    'iPhone 8','iPhone 8 Plus',
    'iPhone X','iPhone XR','iPhone XS','iPhone XS Max',
    'iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max',
    'iPhone 12','iPhone 12 mini','iPhone 12 Pro','iPhone 12 Pro Max',
    'iPhone 13','iPhone 13 mini','iPhone 13 Pro','iPhone 13 Pro Max',
    'iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max',
    'iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max',
    'iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'
  ];

  function read(key,fallback){
    try{
      var raw=localStorage.getItem(PREFIX+key);
      return raw?JSON.parse(raw):fallback;
    }catch(e){ return fallback; }
  }
  function write(key,val){
    try{ localStorage.setItem(PREFIX+key,JSON.stringify(val)); return true; }
    catch(e){ return false; }
  }
  function uid(prefix){
    return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  }
  function hashPassword(text){
    return new Promise(function(resolve){
      if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
        crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)).then(function(buf){
          var s='';
          new Uint8Array(buf).forEach(function(b){ s+=('0'+b.toString(16)).slice(-2); });
          resolve(s);
        }).catch(function(){ resolve(fallbackHash(text)); });
      }else{
        resolve(fallbackHash(text));
      }
    });
  }
  function fallbackHash(text){
    var h=5381;var s='urbn|'+text;
    for(var i=0;i<s.length;i++){ h=((h<<5)+h+s.charCodeAt(i))>>>0; }
    return 'fb_'+h.toString(16);
  }

  function buildCategories(){
    var defs=[
      {name:'Fundas iPhone', hue:210},
      {name:'AirPods', hue:265},
      {name:'Auriculares', hue:285},
      {name:'Cargadores', hue:340},
      {name:'Cables', hue:200},
      {name:'Accesorios', hue:25}
    ];
    return defs.map(function(d,i){
      return {
        id:uid('c'),
        name:d.name,
        image:UI.categoryImage(d.name,d.hue),
        order:i
      };
    });
  }

  function buildProducts(cats){
    function catId(name){
      for(var i=0;i<cats.length;i++){ if(cats[i].name===name)return cats[i].id; }
      return cats[0].id;
    }
    function images(label,hue,count){
      var arr=[];
      for(var i=0;i<count;i++){
        arr.push(UI.placeholderImage(label,(hue+i*34)%360,i));
      }
      return arr;
    }
    var defs=[
      { name:'Funda Transparente MagSafe', cat:'Fundas iPhone', price:1290, oldPrice:1590, stock:30, status:'disponible', hue:210, imgs:4, isNew:true, isFeatured:true, isSale:false, tags:['NUEVO','MAGSAFE'],
        compatibility:['iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Policarbonato transparente con anillo MagSafe integrado que no amarillea.',
        description:'Funda transparente ultradelgada con tecnología MagSafe integrada. Policarbonato con tratamiento anti-UV que no amarillea con el uso, laterales flexibles y botones táctiles de precisión. Perfecta para lucir el color original de tu iPhone.\n\nCompatible con los modelos de iPhone listados.' },
      { name:'Funda Silicone Original iPhone 15 Pro Max', cat:'Fundas iPhone', price:1490, oldPrice:null, stock:18, status:'disponible', hue:230, imgs:3, isNew:false, isFeatured:true, isSale:false, tags:['SILICONE'],
        compatibility:['iPhone 15 Pro Max'],
        shortDesc:'Silicone suave al tacto con interior de microfibra para proteger tu equipo.',
        description:'Funda de silicona de tacto aterciopelado con acabado mate y interior de microfibra que cuida los laterales de tu iPhone. Compatible con carga inalámbrica y MagSafe.\n\nAjuste perfecto y preciso para iPhone 15 Pro Max.' },
      { name:'Funda Antishock Doble Capa iPhone 14', cat:'Fundas iPhone', price:990, oldPrice:1290, stock:22, status:'disponible', hue:200, imgs:3, isNew:false, isFeatured:false, isSale:true, tags:['OFERTA','PROTECCIÓN'],
        compatibility:['iPhone 14'],
        shortDesc:'Protección militar con doble capa: silicona + policarbonato rígido.',
        description:'Funda con certificación de caída militar. Doble capa de silicona amortiguadora y policarbonato rígido, con bordes elevados que protegen cámara y pantalla. Botones cómodos y agarre antideslizante.\n\nCompatible exclusivamente con iPhone 14.' },
      { name:'Funda Cuero Genuino iPhone 13 Serie', cat:'Fundas iPhone', price:1890, oldPrice:null, stock:12, status:'disponible', hue:20, imgs:3, isNew:true, isFeatured:false, isSale:false, tags:['NUEVO','CUERO'],
        compatibility:['iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max'],
        shortDesc:'Cuero genuino que envejece con estilo. Apto para carga inalámbrica.',
        description:'Funda de cuero genuino con costuras reforzadas y acabado premium. Con el uso desarrolla una pátina natural única. Forro interior suave y compatible con carga inalámbrica.\n\nElegí la versión correcta según tu modelo de iPhone 13.' },
      { name:'Funda Rígida Transparente iPhone 11', cat:'Fundas iPhone', price:590, oldPrice:790, stock:40, status:'disponible', hue:210, imgs:2, isNew:false, isFeatured:false, isSale:true, tags:['OFERTA'],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max'],
        shortDesc:'Ultra delgada y liviana, protección diaria sin agregar volumen.',
        description:'Funda rígida transparente de policarbonato de 0,8 mm. Antescaídas en las esquinas y protección de la cámara. Diseño ultra delgado que mantiene la esencia del equipo.\n\nCompatible con la familia iPhone 11.' },
      { name:'AirPods Pro 2', cat:'AirPods', price:6490, oldPrice:6990, stock:15, status:'disponible', hue:265, imgs:3, isNew:true, isFeatured:true, isSale:false, tags:['NUEVO'],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Cancelación activa de ruido, audio adaptativo y USB-C.',
        description:'AirPods Pro 2 con cancelación activa de ruido, audio adaptativo y modo Transparencia. Chip H2, resistencia al agua y estuche con carga USB-C. Conexión instantánea con tu iPhone.\n\nCompatibles con todos los modelos de iPhone listados.' },
      { name:'AirPods 3', cat:'AirPods', price:4290, oldPrice:null, stock:20, status:'disponible', hue:270, imgs:2, isNew:false, isFeatured:true, isSale:false, tags:[],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Audio espacial, batería de larga duración y estuche MagSafe.',
        description:'AirPods 3 con audio espacial personalizado, ecualización adaptativa y resistencia al agua IPX4. Hasta 30 horas de reproducción con el estuche.\n\nCompatibles con todos los modelos de iPhone listados.' },
      { name:'Auriculares In-Ear con Cable Lightning', cat:'Auriculares', price:990, oldPrice:1290, stock:35, status:'disponible', hue:285, imgs:2, isNew:false, isFeatured:false, isSale:true, tags:['OFERTA'],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max'],
        shortDesc:'Sonido balanceado y micrófono integrado. Conector Lightning.',
        description:'Auriculares in-ear con conector Lightning, sonido balanceado y micrófono integrado con controles de reproducción. Incluye control remoto para volumen y llamadas.\n\nConector Lightning: compatible con iPhone 11 a 14.' },
      { name:'Auriculares Bluetooth Over-Ear', cat:'Auriculares', price:2490, oldPrice:2990, stock:10, status:'disponible', hue:300, imgs:3, isNew:false, isFeatured:false, isSale:false, tags:[],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Sonido envolvente, 40 horas de batería y conexión multipunto.',
        description:'Auriculares over-ear Bluetooth con drivers de 40 mm, graves potentes y cancelación de ruido ambiental. Hasta 40 horas de batería y conexión multipunto para usar con varios dispositivos.\n\nCompatibles con cualquier iPhone vía Bluetooth.' },
      { name:'Cargador MagSafe 15W', cat:'Cargadores', price:1890, oldPrice:2190, stock:16, status:'disponible', hue:340, imgs:3, isNew:true, isFeatured:true, isSale:false, tags:['NUEVO','MAGSAFE'],
        compatibility:['iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Carga inalámbrica de hasta 15W con alineación magnética perfecta.',
        description:'Cargador inalámbrico MagSafe con potencia de hasta 15W. Imán de alineación precisa para carga rápida y cómoda. Incluye cable USB-C y se conecta a cualquier adaptador de 20W o superior.\n\nCompatible con los iPhone con MagSafe listados.' },
      { name:'Cargador USB-C 20W', cat:'Cargadores', price:890, oldPrice:1090, stock:28, status:'disponible', hue:345, imgs:2, isNew:false, isFeatured:false, isSale:true, tags:['OFERTA'],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Carga rápida para tu iPhone: 50% en 30 minutos.',
        description:'Adaptador USB-C de 20W compacto para carga rápida de tu iPhone. Alcanza el 50% de batería en aproximadamente 30 minutos. Protecciones contra sobrecarga y sobrecalentamiento.\n\nConector USB-C, compatible con todos los iPhone listados.' },
      { name:'Cable USB-C a Lightning 1m', cat:'Cables', price:490, oldPrice:690, stock:60, status:'disponible', hue:200, imgs:2, isNew:false, isFeatured:false, isSale:true, tags:['OFERTA'],
        compatibility:['iPhone 11','iPhone 11 Pro','iPhone 11 Pro Max','iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max'],
        shortDesc:'Conector Lightning reforzado y transmisión de datos sincronizada.',
        description:'Cable USB-C a Lightning de 1 metro con trenzado de nylon resistente y conector reforzado. Soporta carga rápida y transferencia de datos. Certificado MFi para máxima compatibilidad.\n\nConector Lightning: compatible con iPhone 11 a 14.' },
      { name:'Cable USB-C a USB-C 1m', cat:'Cables', price:450, oldPrice:null, stock:55, status:'disponible', hue:205, imgs:2, isNew:false, isFeatured:false, isSale:false, tags:[],
        compatibility:['iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Carga y datos a alta velocidad para iPhone con USB-C.',
        description:'Cable USB-C a USB-C de 1 metro con soporte para carga rápida y transferencia de datos de alta velocidad. Compatible con los iPhone con puerto USB-C.\n\nCompatible con iPhone 15 y 16 (todos sus modelos).' },
      { name:'Power Bank 10000mAh MagSafe', cat:'Accesorios', price:2490, oldPrice:2990, stock:14, status:'disponible', hue:25, imgs:3, isNew:true, isFeatured:true, isSale:false, tags:['NUEVO','MAGSAFE'],
        compatibility:['iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Batería externa con carga inalámbrica MagSafe de hasta 15W.',
        description:'Power bank de 10000mAh con carga inalámbrica MagSafe integrada de hasta 15W y puerto USB-C de salida rápida. Carga tu iPhone sobre la marcha sin cables.\n\nCompatible con los iPhone con MagSafe listados.' },
      { name:'Anillo Soporte MagSafe', cat:'Accesorios', price:390, oldPrice:null, stock:45, status:'disponible', hue:30, imgs:2, isNew:false, isFeatured:false, isSale:false, tags:['MAGSAFE'],
        compatibility:['iPhone 12','iPhone 12 Pro','iPhone 12 Pro Max','iPhone 13','iPhone 13 Pro','iPhone 13 Pro Max','iPhone 14','iPhone 14 Plus','iPhone 14 Pro','iPhone 14 Pro Max','iPhone 15','iPhone 15 Plus','iPhone 15 Pro','iPhone 15 Pro Max','iPhone 16','iPhone 16 Plus','iPhone 16 Pro','iPhone 16 Pro Max'],
        shortDesc:'Soporte magnético plegable que se adhiere a la parte trasera de tu iPhone.',
        description:'Anillo soporte magnético compatible con MagSafe. Se adhiere firmemente a la parte trasera de tu iPhone o funda MagSafe y funciona como pie de apoyo y anillo de agarre.\n\nCompatible con los iPhone con MagSafe listados.' }
    ];
    return defs.map(function(d,i){
      var now=Date.now();
      return {
        id:uid('p'),
        name:d.name,
        categoryId:catId(d.cat),
        images:images(d.name,d.hue,d.imgs),
        shortDesc:d.shortDesc,
        description:d.description,
        price:d.price,
        oldPrice:d.oldPrice,
        compatibility:(d.compatibility||[]).slice(),
        stock:d.stock,
        status:d.status,
        tags:d.tags.slice(),
        isNew:d.isNew,
        isFeatured:d.isFeatured,
        isSale:d.isSale,
        active:true,
        createdAt:now-(defs.length-i)*86400000,
        updatedAt:now
      };
    });
  }

  function seed(){
    var settings={
      seedVersion:SEED_VERSION,
      shopName:'URBN',
      tagline:'ACCESORIOS PARA IPHONE',
      logo:null,
      heroImage:UI.heroImage(),
      heroTitle:'TECNOLOGÍA CON ESTILO',
      heroSubtitle:'Fundas, AirPods, cargadores y accesorios compatibles con tu iPhone. Calidad premium para tu equipo.',
      promoBar:'GARANTÍA EN TODOS NUESTROS PRODUCTOS',
      whatsapp:'',
      email:'hola@urbn.tech',
      instagram:'',
      facebook:'',
      twitter:'',
      extraNote:'Todos nuestros productos incluyen garantía por defectos de fabricación. Ante cualquier duda escribinos por WhatsApp.',
      payOnSpot:{
        enabled:true,
        title:'Pagar en el momento',
        instructions:'Podés abonar tu pedido en el momento.',
        conditions:'El pago se realiza en el momento, en efectivo o por transferencia.'
      },
      adminName:'Anfitrión',
      passwordHash:null
    };
    return hashPassword('admin123').then(function(h){
      settings.passwordHash=h;
      write('settings',settings);
      var cats=buildCategories();
      write('categories',cats);
      var prods=buildProducts(cats);
      write('products',prods);
      write('orders',[]);
    });
  }

  window.DB={
    init:function(){
      var s=read('settings',null);
      if(!s||s.seedVersion!==SEED_VERSION){ return seed(); }
      return Promise.resolve();
    },
    /* ---------- settings ---------- */
    getSettings:function(){ return read('settings',{}); },
    saveSettings:function(patch){ return write('settings',Object.assign({},this.getSettings(),patch)); },
    /* ---------- categories ---------- */
    getCategories:function(){ return read('categories',[]); },
    getCategory:function(id){
      var cs=this.getCategories();
      for(var i=0;i<cs.length;i++){ if(cs[i].id===id)return cs[i]; }
      return null;
    },
    addCategory:function(data){
      var cs=this.getCategories();
      var c=Object.assign({ id:uid('c'), order:cs.length },data);
      cs.push(c);
      return write('categories',cs)?c:null;
    },
    updateCategory:function(id,data){
      var cs=this.getCategories();
      var i=-1;
      for(var k=0;k<cs.length;k++){ if(cs[k].id===id){ i=k; break; } }
      if(i===-1)return false;
      cs[i]=Object.assign({},cs[i],data,{ id:id });
      return write('categories',cs);
    },
    deleteCategory:function(id){
      var cs=this.getCategories().filter(function(c){return c.id!==id;});
      var ps=this.getProducts().map(function(p){
        if(p.categoryId===id){ p.categoryId=null; p.updatedAt=Date.now(); }
        return p;
      });
      write('products',ps);
      return write('categories',cs);
    },
    moveCategory:function(id,dir){
      var cs=this.getCategories();
      var i=-1;
      for(var k=0;k<cs.length;k++){ if(cs[k].id===id){ i=k; break; } }
      var j=i+dir;
      if(i===-1||j<0||j>=cs.length)return false;
      var t=cs[i];cs[i]=cs[j];cs[j]=t;
      cs.forEach(function(c,n){ c.order=n; });
      return write('categories',cs);
    },
    /* ---------- products ---------- */
    getProducts:function(){ return read('products',[]); },
    getProduct:function(id){
      var ps=this.getProducts();
      for(var i=0;i<ps.length;i++){ if(ps[i].id===id)return ps[i]; }
      return null;
    },
    getActiveProducts:function(){
      return this.getProducts().filter(function(p){ return p.active!==false; });
    },
    addProduct:function(data){
      var ps=this.getProducts();
      var p=Object.assign({ id:uid('p'), createdAt:Date.now(), updatedAt:Date.now() },data);
      ps.unshift(p);
      return write('products',ps)?p:null;
    },
    updateProduct:function(id,data){
      var ps=this.getProducts();
      var i=-1;
      for(var k=0;k<ps.length;k++){ if(ps[k].id===id){ i=k; break; } }
      if(i===-1)return false;
      ps[i]=Object.assign({},ps[i],data,{ id:id, updatedAt:Date.now() });
      return write('products',ps);
    },
    deleteProduct:function(id){
      return write('products',this.getProducts().filter(function(p){return p.id!==id;}));
    },
    decrementStock:function(id,qty){
      var p=this.getProduct(id);
      if(!p)return;
      var st=Math.max(0,(Number(p.stock)||0)-Number(qty));
      var patch={ stock:st };
      if(st<=0){ patch.status='agotado'; }
      this.updateProduct(id,patch);
    },
    restoreStock:function(id,qty){
      var p=this.getProduct(id);
      if(!p)return;
      var st=(Number(p.stock)||0)+Number(qty);
      var patch={ stock:st };
      if(p.status==='agotado'&&st>0){ patch.status='disponible'; }
      this.updateProduct(id,patch);
    },
    /* ---------- orders ---------- */
    getOrders:function(){ return read('orders',[]); },
    getOrder:function(id){
      var os=this.getOrders();
      for(var i=0;i<os.length;i++){ if(os[i].id===id)return os[i]; }
      return null;
    },
    addOrder:function(data){
      var os=this.getOrders();
      var num=(1000+os.length);
      var o=Object.assign({ id:'ORD-'+num, num:num, date:new Date().toISOString(), status:'Pendiente' },data);
      os.unshift(o);
      write('orders',os);
      return o;
    },
    updateOrderStatus:function(id,status){
      var os=this.getOrders();
      var i=-1;
      for(var k=0;k<os.length;k++){ if(os[k].id===id){ i=k; break; } }
      if(i===-1)return false;
      os[i]=Object.assign({},os[i],{ status:status });
      return write('orders',os);
    },
    /* ---------- auth ---------- */
    setSession:function(){ try{ sessionStorage.setItem(PREFIX+'auth','1'); }catch(e){} },
    getSession:function(){ try{ return sessionStorage.getItem(PREFIX+'auth')==='1'; }catch(e){ return false; } },
    clearSession:function(){ try{ sessionStorage.removeItem(PREFIX+'auth'); }catch(e){} },
    hashPassword:hashPassword,
    /* ---------- constants ---------- */
    orderStatus:ORDER_STATUS,
    iphoneModels:IPHONE_MODELS,
    getIPhoneModels:function(){
      var custom=read('iphoneModels',[]);
      var out=IPHONE_MODELS.slice();
      custom.forEach(function(m){ if(out.indexOf(m)===-1)out.push(m); });
      return out;
    },
    addIPhoneModel:function(name){
      var custom=read('iphoneModels',[]);
      name=String(name||'').trim();
      if(!name)return false;
      if(custom.indexOf(name)===-1)custom.push(name);
      return write('iphoneModels',custom);
    }
  };
})();
