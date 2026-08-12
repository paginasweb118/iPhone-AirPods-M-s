window.PageAdmin={
  container:null,
  tab:'productos',
  editingId:null,
  messagesThreadId:null,

  render:function(container){
    this.container=container;
    if(!DB.getSession()){
      container.innerHTML=this.loginHtml();
      this.wireLogin(container);
      document.title='Panel — '+DB.getSettings().shopName;
      return;
    }
    this.tab='productos';
    this.editingId=null;
    this.messagesThreadId=null;
    container.innerHTML=this.shellHtml();
    this.wireShell(container);
    this.showTab();
    document.title='Panel — '+DB.getSettings().shopName;
  },

  /* ================= LOGIN ================= */
  loginHtml:function(){
    return '<div class="container"><div class="login-wrap reveal"><div class="login-card">'
      +'<span class="login-card__icon">🔐</span>'
      +'<h1>Panel del anfitrión</h1>'
      +'<p>Ingresá la contraseña para gestionar la tienda.</p>'
      +'<form id="loginForm" class="form" novalidate>'
      +'<div class="field"><label class="label" for="pass">Contraseña:</label>'
      +'<input class="input" id="pass" type="password" placeholder="••••••••" autocomplete="current-password" required>'
      +'<small class="error-text">Contraseña incorrecta.</small></div>'
      +'<button class="btn btn--primary btn--block" type="submit">Ingresar</button>'
      +'</form>'
      +'</div></div></div>';
  },
  wireLogin:function(container){
    var self=this;
    container.querySelector('#loginForm').addEventListener('submit',function(e){
      e.preventDefault();
      var input=this.elements.pass;
      var field=this.querySelector('.field');
      DB.hashPassword(input.value).then(function(hash){
        var settings=DB.getSettings();
        if(hash===settings.passwordHash){
          DB.setSession();
          self.render(container);
          UI.toast('Bienvenido al panel','success');
        }else{
          field.classList.add('is-invalid');
          UI.toast('Contraseña incorrecta','error');
          input.value='';
          input.focus();
        }
      });
    });
  },

  /* ================= SHELL ================= */
  shellHtml:function(){
    return '<div class="admin">'
      +'<aside class="admin__side">'
      +'<h2 class="admin__brand">Panel</h2>'
      +'<nav class="admin__nav" aria-label="Secciones del panel">'
      +'<button class="admin__tab" data-tab="productos">Productos</button>'
      +'<button class="admin__tab" data-tab="categorias">Categorías</button>'
      +'<button class="admin__tab" data-tab="pedidos">Pedidos</button>'
      +'<button class="admin__tab" data-tab="mensajes">Mensajes<span class="admin__tab-badge" data-msg-badge hidden>0</span></button>'
      +'<button class="admin__tab" data-tab="pagos">Pagos</button>'
      +'<button class="admin__tab" data-tab="config">Configuración</button>'
      +'</nav>'
      +'<div class="admin__foot">'
      +'<a class="btn btn--ghost btn--block" href="#/">Ver tienda</a>'
      +'<button class="btn btn--ghost btn--block" data-logout>Cerrar sesión</button>'
      +'</div>'
      +'</aside>'
      +'<main class="admin__main" data-content></main>'
      +'</div>';
  },
  wireShell:function(container){
    var self=this;
    container.querySelectorAll('[data-tab]').forEach(function(b){
      b.addEventListener('click',function(){
        self.tab=b.dataset.tab;
        self.editingId=null;
        self.messagesThreadId=null;
        self.showTab();
        window.scrollTo(0,0);
      });
    });
    container.querySelector('[data-logout]').addEventListener('click',function(){
      DB.clearSession();
      self.render(container);
      UI.toast('Sesión cerrada','info');
    });
    window.addEventListener('chat:update',function(){ self.refreshMsgBadge(); });
  },

  refreshMsgBadge:function(){
    var badge=this.container&&this.container.querySelector('[data-msg-badge]');
    if(!badge)return;
    var pending=window.Chat?Chat.adminUnread():0;
    badge.hidden=pending===0;
    badge.textContent=pending;
  },

  showTab:function(){
    var content=this.container.querySelector('[data-content]');
    if(!content)return;
    this.container.querySelectorAll('[data-tab]').forEach(function(t){
      t.classList.toggle('is-active',t.dataset.tab===this.tab);
    }.bind(this));
    this.refreshMsgBadge();
    if(this.tab==='productos')this.renderProducts(content);
    else if(this.tab==='categorias')this.renderCategories(content);
    else if(this.tab==='pedidos')this.renderOrders(content);
    else if(this.tab==='mensajes')this.renderMessages(content);
    else if(this.tab==='pagos')this.renderPayments(content);
    else if(this.tab==='config')this.renderConfig(content);
  },

  /* ================= EDITORES (campos dinámicos) ================= */
  chipsEditor:function(state,field,placeholder){
    var box=document.createElement('div');
    box.className='chips-editor';
    box.innerHTML='<div class="chips-editor__list" data-list></div><input class="input" type="text" placeholder="'+UI.esc(placeholder)+'">';
    function renderList(){
      var list=box.querySelector('[data-list]');
      list.innerHTML=(state[field]||[]).map(function(v,i){
        return '<span class="chip chip--edit">'+UI.esc(v)+'<button type="button" data-rm="'+i+'" aria-label="Quitar">×</button></span>';
      }).join('');
      list.querySelectorAll('[data-rm]').forEach(function(b){
        b.addEventListener('click',function(){
          state[field].splice(Number(b.dataset.rm),1);
          renderList();
        });
      });
    }
    box.querySelector('input').addEventListener('keydown',function(e){
      if(e.key==='Enter'){
        e.preventDefault();
        var v=this.value.trim();
        if(!v)return;
        state[field]=state[field]||[];
        if(state[field].indexOf(v)===-1)state[field].push(v);
        this.value='';
        renderList();
      }
    });
    renderList();
    return box;
  },
  compatEditor:function(state){
    var box=document.createElement('div');
    box.className='compat-editor';
    box.innerHTML='<div class="compat-editor__known" data-known></div>'
      +'<div class="compat-editor__chosen" data-chosen></div>'
      +'<div class="compat-editor__add"><input class="input" type="text" placeholder="Agregar modelo nuevo (ej: iPhone 17)">'
      +'<button type="button" class="btn btn--ghost btn--sm" data-add>+ Agregar</button></div>';
    var known=box.querySelector('[data-known]');
    var chosen=box.querySelector('[data-chosen]');
    function renderKnown(){
      var cur=state.compatibility||[];
      known.innerHTML=DB.getIPhoneModels().map(function(m){
        var on=cur.indexOf(m)!==-1;
        return '<button type="button" class="chip chip--compat'+(on?' is-on':'')+'" data-model="'+UI.esc(m)+'">'+UI.esc(m)+'</button>';
      }).join('');
      known.querySelectorAll('[data-model]').forEach(function(b){
        b.addEventListener('click',function(){
          var m=b.dataset.model;
          var arr=state.compatibility=state.compatibility||[];
          var i=arr.indexOf(m);
          if(i===-1)arr.push(m);else arr.splice(i,1);
          renderKnown();
        });
      });
    }
    function renderChosen(){
      chosen.innerHTML=(state.compatibility||[]).length
        ?'<span class="muted compat-editor__hint">Modelos seleccionados</span><div class="chips-editor__list">'
          +state.compatibility.map(function(m,i){
            return '<span class="chip chip--edit">'+UI.esc(m)+'<button type="button" data-rm="'+i+'" aria-label="Quitar">×</button></span>';
          }).join('')+'</div>'
        :'<span class="muted compat-editor__hint">Sin modelos seleccionados. Elegí arriba o agregá uno nuevo.</span>';
      chosen.querySelectorAll('[data-rm]').forEach(function(b){
        b.addEventListener('click',function(){
          state.compatibility.splice(Number(b.dataset.rm),1);
          renderKnown();
          renderChosen();
        });
      });
    }
    box.querySelector('[data-add]').addEventListener('click',addCustom);
    box.querySelector('input').addEventListener('keydown',function(e){
      if(e.key==='Enter'){ e.preventDefault(); addCustom(); }
    });
    function addCustom(){
      var inp=box.querySelector('input');
      var v=inp.value.trim();
      if(!v){ UI.toast('Escribí el nombre del modelo.','error'); return; }
      state.compatibility=state.compatibility||[];
      if(state.compatibility.indexOf(v)===-1)state.compatibility.push(v);
      DB.addIPhoneModel(v);
      inp.value='';
      renderKnown();
      renderChosen();
      UI.toast('Modelo agregado','success');
    }
    renderKnown();
    renderChosen();
    return box;
  },
  imagesEditor:function(state){
    var box=document.createElement('div');
    box.className='imgp';
    box.innerHTML='<div class="imgp__grid" data-grid></div>'
      +'<label class="dropzone dropzone--imgp" data-drop><input type="file" accept="image/*" multiple hidden>'
      +'<span class="dropzone__inner"><span class="dropzone__icon">🖼️</span>'
      +'<span class="dropzone__text">Arrastrá imágenes o <em>hacé clic para subir</em></span></span></label>';
    var grid=box.querySelector('[data-grid]');
    var input=box.querySelector('input[type=file]');
    function renderGrid(){
      grid.innerHTML=(state.images||[]).map(function(img,i){
        return '<div class="imgp__item"><img src="'+UI.esc(img)+'" alt=""><button type="button" class="imgp__rm" data-rm="'+i+'" aria-label="Quitar imagen">×</button></div>';
      }).join('');
      grid.querySelectorAll('[data-rm]').forEach(function(b){
        b.addEventListener('click',function(){ state.images.splice(Number(b.dataset.rm),1); renderGrid(); });
      });
    }
    function addFiles(files){
      Array.prototype.slice.call(files).forEach(function(f){
        UI.processFile(f,900).then(function(dataUrl){
          if((state.images||[]).length>=20){ UI.toast('Máximo 20 imágenes por producto','error'); return; }
          state.images=state.images||[];
          state.images.push(dataUrl);
          renderGrid();
        }).catch(function(err){ UI.toast(err.message,'error'); });
      });
    }
    input.addEventListener('change',function(){ addFiles(input.files); input.value=''; });
    var dz=box.querySelector('[data-drop]');
    ['dragover','dragenter'].forEach(function(ev){ dz.addEventListener(ev,function(e){ e.preventDefault(); dz.classList.add('is-drag'); }); });
    ['dragleave','drop'].forEach(function(ev){ dz.addEventListener(ev,function(e){ e.preventDefault(); dz.classList.remove('is-drag'); }); });
    dz.addEventListener('drop',function(e){ addFiles(e.dataTransfer.files); });
    renderGrid();
    return box;
  },

  /* ================= PRODUCTOS ================= */
  renderProducts:function(content){
    var self=this;
    if(this.editingId!==null){ this.renderProductForm(content); return; }
    content.innerHTML='<div class="admin__head">'
      +'<div><h3>Productos</h3><p class="muted" data-count></p></div>'
      +'<div class="admin__head-actions">'
      +'<input class="input" data-search type="search" placeholder="Buscar…" autocomplete="off">'
      +'<button class="btn btn--primary" data-new>+ Nuevo producto</button>'
      +'</div></div>'
      +'<div class="alist" data-alist></div>';
    content.querySelector('[data-new]').addEventListener('click',function(){ self.editingId='new'; self.showTab(); });
    var searchEl=content.querySelector('[data-search]');
    searchEl.addEventListener('input',function(){ draw(searchEl.value.trim().toLowerCase()); });
    function draw(q){
      var ps=DB.getProducts().filter(function(p){
        if(!q)return true;
        return (p.name+' '+(p.tags||[]).join(' ')+' '+(p.shortDesc||'')).toLowerCase().indexOf(q)!==-1;
      });
      content.querySelector('[data-count]').textContent=ps.length+(ps.length===1?' producto':' productos');
      var box=content.querySelector('[data-alist]');
      if(!ps.length){
        box.innerHTML=UI.emptyState('Sin productos','Publicá tu primer producto para que aparezca en la tienda.');
        return;
      }
      box.innerHTML=ps.map(function(p){
        var c=DB.getCategory(p.categoryId);
        var sold=UI.isSoldOut(p);
        return '<div class="arow">'
          +'<img class="arow__img" src="'+UI.esc((p.images&&p.images[0])||'')+'" alt="">'
          +'<div class="arow__main"><strong>'+UI.esc(p.name)+'</strong>'
          +'<span class="muted">'+UI.esc(c?c.name:'Sin categoría')+' · '+UI.formatPrice(p.price)+' · Stock: '+p.stock+'</span></div>'
          +'<div class="arow__badges">'
          +'<span class="tag'+(p.active===false?' tag--off':'')+'" data-toggle="'+p.id+'" title="Mostrar/ocultar">'+(p.active===false?'OCULTO':'PUBLICADO')+'</span>'
          +(sold?'<span class="tag tag--danger">AGOTADO</span>':'')
          +'</div>'
          +'<div class="arow__actions">'
          +'<button class="btn btn--sm btn--ghost" data-edit="'+p.id+'">Editar</button>'
          +'<button class="btn btn--sm btn--danger-ghost" data-del="'+p.id+'">Eliminar</button>'
          +'</div></div>';
      }).join('');
      box.querySelectorAll('[data-toggle]').forEach(function(b){
        b.addEventListener('click',function(){
          var prod=DB.getProduct(b.dataset.toggle);
          DB.updateProduct(prod.id,{ active: prod.active===false });
          UI.toast(prod.active===false?'Producto publicado':'Producto oculto','success');
          draw(q);
        });
      });
      box.querySelectorAll('[data-edit]').forEach(function(b){
        b.addEventListener('click',function(){ self.editingId=b.dataset.edit; self.showTab(); });
      });
      box.querySelectorAll('[data-del]').forEach(function(b){
        b.addEventListener('click',function(){
          var id=b.dataset.del;
          var prod=DB.getProduct(id);
          UI.confirm({
            title:'Eliminar producto',
            message:'¿Eliminar "'+prod.name+'" definitivamente? Esta acción no se puede deshacer.',
            confirmLabel:'Eliminar',
            onConfirm:function(){
              DB.deleteProduct(id);
              UI.toast('Producto eliminado','success');
              draw(q);
            }
          });
        });
      });
    }
    draw('');
  },

  renderProductForm:function(content){
    var self=this;
    var p=this.editingId==='new'?null:DB.getProduct(this.editingId);
    if(this.editingId!=='new'&&!p){ this.editingId=null; this.renderProducts(content); return; }
    var state={
      images:(p&&Array.isArray(p.images)?p.images.slice():[]),
      compatibility:(p&&Array.isArray(p.compatibility)?p.compatibility.slice():[]),
      tags:(p&&p.tags?p.tags.slice():[])
    };
    var cats=DB.getCategories();
    content.innerHTML='<div class="admin__head">'
      +'<div><h3>'+(p?'Editar producto':'Nuevo producto')+'</h3></div>'
      +'<button class="btn btn--ghost" data-back>← Volver a la lista</button>'
      +'</div>'
      +'<form id="productForm" class="aform" novalidate>'
      +'<div class="aform__grid">'
      +'<div class="aform__col">'
      +'<div class="field"><label class="label" for="fName">Nombre *</label>'
      +'<input class="input" id="fName" name="fName" required maxlength="80" value="'+UI.esc(p?p.name:'')+'">'
      +'<small class="error-text">El nombre es obligatorio.</small></div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="fCat">Categoría</label><select class="input" id="fCat" name="fCat">'
      +'<option value="">Sin categoría</option>'
      +cats.map(function(c){ return '<option value="'+c.id+'"'+(p&&p.categoryId===c.id?' selected':'')+'>'+UI.esc(c.name)+'</option>'; }).join('')
      +'</select></div>'
      +'<div class="field"><label class="label" for="fStock">Stock</label>'
      +'<input class="input" id="fStock" name="fStock" type="number" min="0" value="'+(p?p.stock:0)+'"></div>'
      +'</div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="fPrice">Precio *</label>'
      +'<input class="input" id="fPrice" name="fPrice" type="number" min="0" step="0.01" required value="'+(p?p.price:'')+'">'
      +'<small class="error-text">Indicá un precio válido.</small></div>'
      +'<div class="field"><label class="label" for="fOld">Precio anterior</label>'
      +'<input class="input" id="fOld" name="fOld" type="number" min="0" step="0.01" value="'+(p&&p.oldPrice?p.oldPrice:'')+'"></div>'
      +'</div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="fStatus">Estado</label><select class="input" id="fStatus" name="fStatus">'
      +'<option value="disponible"'+(p&&p.status==='disponible'?' selected':'')+'>Disponible</option>'
      +'<option value="agotado"'+(p&&p.status==='agotado'?' selected':'')+'>Agotado</option>'
      +'</select></div>'
      +'<div class="field"><label class="label">Etiquetas</label><div data-chips-tags></div></div>'
      +'</div>'
      +'<div class="checks">'
      +'<label class="check"><input type="checkbox" name="fActive"'+(p&&p.active===false?'':' checked')+'><span>Publicado en tienda</span></label>'
      +'<label class="check"><input type="checkbox" name="fNew"'+(p&&p.isNew?' checked':'')+'><span>Nuevo</span></label>'
      +'<label class="check"><input type="checkbox" name="fFeatured"'+(p&&p.isFeatured?' checked':'')+'><span>Destacado</span></label>'
      +'<label class="check"><input type="checkbox" name="fSale"'+(p&&p.isSale?' checked':'')+'><span>En oferta</span></label>'
      +'</div>'
      +'<div class="field"><label class="label">Imágenes (máx. 20)</label><div data-images></div></div>'
      +'<div class="field"><label class="label" for="fShort">Descripción breve</label>'
      +'<textarea class="input textarea" id="fShort" name="fShort" rows="2">'+UI.esc(p?p.shortDesc:'')+'</textarea></div>'
      +'<div class="field"><label class="label" for="fDesc">Descripción detallada</label>'
      +'<textarea class="input textarea" id="fDesc" name="fDesc" rows="6">'+UI.esc(p?p.description:'')+'</textarea></div>'
      +'</div>'
      +'<div class="aform__col">'
      +'<div class="field"><label class="label">Compatibilidad con iPhone</label><div data-compat></div>'
      +'<small class="muted">Elegí los modelos de iPhone compatibles con este producto. Podés agregar modelos nuevos.</small></div>'
      +'</div>'
      +'</div>'
      +'<div class="aform__footer">'
      +'<button class="btn btn--ghost" type="button" data-cancel>Cancelar</button>'
      +'<button class="btn btn--primary" type="submit">'+(p?'Guardar cambios':'Publicar producto')+'</button>'
      +'</div>'
      +'</form>';

    content.querySelector('[data-chips-tags]').appendChild(this.chipsEditor(state,'tags','Agregar etiqueta (ej: NUEVO)'));
    content.querySelector('[data-compat]').appendChild(this.compatEditor(state));
    content.querySelector('[data-images]').appendChild(this.imagesEditor(state));

    function goBack(){ self.editingId=null; self.showTab(); }
    content.querySelector('[data-back]').addEventListener('click',goBack);
    content.querySelector('[data-cancel]').addEventListener('click',goBack);

    content.querySelector('#productForm').addEventListener('submit',function(e){
      e.preventDefault();
      var f=this.elements;
      var name=f.fName.value.trim();
      var price=parseFloat(f.fPrice.value);
      if(!name){ UI.toast('El nombre es obligatorio.','error'); return; }
      if(!(price>0)){ UI.toast('Indicá un precio válido.','error'); return; }
      var oldPrice=parseFloat(f.fOld.value);
      if(!(oldPrice>0))oldPrice=null;
      var stock=Math.max(0,parseInt(f.fStock.value,10)||0);
      var data={
        name:name,
        categoryId:f.fCat.value||null,
        price:price,
        oldPrice:oldPrice,
        stock:stock,
        status:(stock<=0?'agotado':f.fStatus.value),
        images:state.images.length?state.images:[UI.placeholderImage(name)],
        compatibility:state.compatibility||[],
        tags:state.tags,
        isNew:!!f.fNew.checked,
        isFeatured:!!f.fFeatured.checked,
        isSale:!!f.fSale.checked,
        active:!!f.fActive.checked,
        shortDesc:f.fShort.value.trim(),
        description:f.fDesc.value.trim()
      };
      var saved;
      if(self.editingId!=='new')saved=DB.updateProduct(self.editingId,data);
      else saved=!!DB.addProduct(data);
      if(!saved){
        UI.toast('No se pudo guardar. El almacenamiento del navegador está lleno; usá imágenes más chicas o eliminá productos.','error');
        return;
      }
      UI.toast(self.editingId!=='new'?'Producto actualizado':'Producto publicado en la tienda','success');
      self.editingId=null;
      self.renderProducts(content);
    });
  },

  /* ================= CATEGORÍAS ================= */
  renderCategories:function(content){
    var self=this;
    content.innerHTML='<div class="admin__head"><div><h3>Categorías</h3>'
      +'<p class="muted">Se muestran en inicio y tienda, en este orden.</p></div></div>'
      +'<div class="alist" data-alist></div>'
      +'<form class="aform aform--inline" data-catform novalidate>'
      +'<div class="field"><label class="label" for="catName">Nueva categoría</label>'
      +'<input class="input" id="catName" name="catName" placeholder="Nombre (ej: Buzos)"></div>'
      +'<div class="field"><label class="label">Imagen (opcional)</label>'
      +'<input class="input" type="file" accept="image/*" data-catfile></div>'
      +'<button class="btn btn--primary" type="submit">Agregar</button>'
      +'</form>';
    function renderList(){
      var cs=DB.getCategories();
      var box=content.querySelector('[data-alist]');
      if(!cs.length){ box.innerHTML=UI.emptyState('Sin categorías','Creá tu primera categoría para organizar la tienda.'); return; }
      box.innerHTML=cs.map(function(c,i){
        var n=DB.getProducts().filter(function(p){return p.categoryId===c.id;}).length;
        return '<div class="arow">'
          +'<img class="arow__img" src="'+UI.esc(c.image||'')+'" alt="">'
          +'<div class="arow__main"><strong>'+UI.esc(c.name)+'</strong>'
          +'<span class="muted">'+n+(n===1?' producto':' productos')+'</span></div>'
          +'<div class="arow__actions">'
          +'<button class="btn btn--sm btn--ghost" data-up="'+c.id+'"'+(i===0?' disabled':'')+' title="Subir">↑</button>'
          +'<button class="btn btn--sm btn--ghost" data-down="'+c.id+'"'+(i===cs.length-1?' disabled':'')+' title="Bajar">↓</button>'
          +'<button class="btn btn--sm btn--ghost" data-editcat="'+c.id+'">Editar</button>'
          +'<button class="btn btn--sm btn--danger-ghost" data-delcat="'+c.id+'">Eliminar</button>'
          +'</div></div>';
      }).join('');
      box.querySelectorAll('[data-up]').forEach(function(b){
        b.addEventListener('click',function(){ DB.moveCategory(b.dataset.up,-1); renderList(); });
      });
      box.querySelectorAll('[data-down]').forEach(function(b){
        b.addEventListener('click',function(){ DB.moveCategory(b.dataset.down,1); renderList(); });
      });
      box.querySelectorAll('[data-editcat]').forEach(function(b){
        b.addEventListener('click',function(){
          var c=DB.getCategory(b.dataset.editcat);
          var name=prompt('Nombre de la categoría:',c.name);
          if(name===null)return;
          if(!name.trim()){ UI.toast('El nombre no puede estar vacío.','error'); return; }
          DB.updateCategory(c.id,{ name:name.trim() });
          UI.toast('Categoría actualizada','success');
          renderList();
        });
      });
      box.querySelectorAll('[data-delcat]').forEach(function(b){
        b.addEventListener('click',function(){
          var id=b.dataset.delcat;
          UI.confirm({
            title:'Eliminar categoría',
            message:'Los productos de esa categoría quedarán sin categoría. ¿Continuar?',
            confirmLabel:'Eliminar',
            onConfirm:function(){ DB.deleteCategory(id); UI.toast('Categoría eliminada','success'); renderList(); }
          });
        });
      });
    }
    content.querySelector('[data-catform]').addEventListener('submit',function(e){
      e.preventDefault();
      var name=this.elements.catName.value.trim();
      if(!name){ UI.toast('Indicá un nombre.','error'); return; }
      var fileInput=this.querySelector('[data-catfile]');
      var finish=function(image){
        DB.addCategory({ name:name, image:image });
        UI.toast('Categoría agregada','success');
        self.renderCategories(content);
      };
      if(fileInput.files&&fileInput.files[0]){
        UI.processFile(fileInput.files[0],600).then(function(dataUrl){
          finish(dataUrl);
        }).catch(function(err){ UI.toast(err.message,'error'); });
      }else{
        finish(UI.categoryImage(name,((name.length*47)%360)));
      }
    });
    renderList();
  },

  /* ================= PEDIDOS ================= */
  renderOrders:function(content){
    var os=DB.getOrders();
    content.innerHTML='<div class="admin__head"><div><h3>Pedidos</h3>'
      +'<p class="muted">'+os.length+(os.length===1?' pedido':' pedidos')+'</p></div></div>'
      +'<input class="input" data-search type="search" placeholder="Buscar por pedido o cliente…" autocomplete="off">'
      +'<div class="alist" data-alist></div>';
    var searchEl=content.querySelector('[data-search]');
    searchEl.addEventListener('input',function(){ draw(searchEl.value.trim().toLowerCase()); });
    function draw(q){
      var list=os.filter(function(o){
        if(!q)return true;
        var hay=(o.id+' '+((o.customer&&o.customer.firstName)||'')+' '+((o.customer&&o.customer.email)||'')).toLowerCase();
        return hay.indexOf(q)!==-1;
      });
      var box=content.querySelector('[data-alist]');
      if(!list.length){ box.innerHTML=UI.emptyState('Sin pedidos','Aún no hay pedidos en la tienda.'); return; }
      box.innerHTML=list.map(function(o){
        var cust=o.customer||{};
        var totalQty=o.items.reduce(function(a,b){ return a+Number(b.qty)||0; },0);
        var pd=o.paymentDetails||{};
        var payDetail='';
        if(o.paymentMethod==='Transferencia bancaria'){
          var rows=[['Titular',pd.holder],['Banco',pd.bank],['Tipo de cuenta',pd.accountType],['Número de cuenta',pd.accountNumber],['Datos adicionales',pd.extra]].filter(function(r){return r[1];});
          payDetail=rows.length?'<div class="ordpay"><strong>Datos para la transferencia</strong>'
            +rows.map(function(r){ return '<span>'+UI.esc(r[0])+': <b>'+UI.esc(r[1])+'</b></span>'; }).join('')
            +(pd.instructions?'<p class="muted">'+UI.esc(pd.instructions)+'</p>':'')
            +'</div>':'';
        }else if(pd.title||pd.instructions||pd.conditions){
          payDetail='<div class="ordpay"><strong>'+UI.esc(pd.title||'Pagar en el momento')+'</strong>'
            +(pd.instructions?'<p class="muted">'+UI.esc(pd.instructions)+'</p>':'')
            +(pd.conditions?'<p class="muted">'+UI.esc(pd.conditions)+'</p>':'')
            +'</div>';
        }
        return '<div class="ordrow">'
          +'<div class="ordrow__head" data-toggle>'
          +'<div><strong>#'+UI.esc(o.id)+'</strong>'
          +'<span class="muted">'+UI.esc(new Date(o.date).toLocaleDateString('es-UY'))+' · '+totalQty+' '+(totalQty===1?'artículo':'artículos')+' · '+UI.formatPrice(o.total)+'</span></div>'
          +'<select class="input" data-status="'+UI.esc(o.id)+'" aria-label="Estado del pedido">'
          +DB.orderStatus.map(function(st){ return '<option value="'+st+'"'+(o.status===st?' selected':'')+'>'+st+'</option>'; }).join('')
          +'</select></div>'
          +'<div class="ordrow__body" hidden>'
          +'<p><strong>'+UI.esc(cust.firstName||'')+'</strong> · '+UI.esc(cust.email||'')+' · '+UI.esc(cust.phone||'')+'</p>'
          +'<p class="muted">'+UI.esc(cust.address||'')+', '+UI.esc(cust.city||'')+' ('+UI.esc(cust.department||'')+')</p>'
          +'<p class="muted">Pago: '+UI.esc(o.paymentMethod||'')+'</p>'
          +payDetail
          +'<ul class="ordrow__items">'+o.items.map(function(it){
            return '<li>'+UI.esc(it.name)+' — '+it.qty+'× — '+UI.formatPrice(Number(it.price)*Number(it.qty))+'</li>';
          }).join('')+'</ul>'
          +'<p class="muted">Subtotal '+UI.formatPrice(o.subtotal)+' · Total <strong>'+UI.formatPrice(o.total)+'</strong></p>'
          +'</div></div>';
      }).join('');
      box.querySelectorAll('[data-status]').forEach(function(sel){
        sel.addEventListener('change',function(e){
          e.stopPropagation();
          DB.updateOrderStatus(sel.dataset.status,sel.value);
          UI.toast('Estado actualizado: '+sel.value,'success');
        });
      });
      box.querySelectorAll('.ordrow__head').forEach(function(h){
        h.addEventListener('click',function(e){
          if(e.target.closest('select'))return;
          var body=h.parentNode.querySelector('.ordrow__body');
          body.hidden=!body.hidden;
          h.classList.toggle('is-open',!body.hidden);
        });
      });
    }
    draw('');
  },

  /* ================= MENSAJES ================= */
  renderMessages:function(content){
    var self=this;
    function esc(v){ return UI.esc(v||''); }
    function prodById(id){ return DB.getProducts().filter(function(p){ return p.id===id; })[0]||null; }
    function timeStr(ts){ return new Date(ts).toLocaleString('es-UY',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }
    function draw(){
      var threads=(window.Chat?Chat.threadsForAdmin():[]);
      if(self.messagesThreadId&&!threads.some(function(t){ return t.id===self.messagesThreadId; }))self.messagesThreadId=null;
      if(self.messagesThreadId){
        self.renderThread(content,self.messagesThreadId);
        return;
      }
      var html='<div class="admin__head"><div><h3>Mensajes</h3>'
        +'<p class="muted">Consultas de los clientes.</p></div></div>'
        +'<div class="convlist">';
      if(!threads.length){
        html+='<div class="empty">No hay mensajes todavía.</div>';
      }
      threads.forEach(function(t){
        var prod=prodById(t.productId);
        var unread=window.Chat?Chat.unreadOf(t.id,'customer','adminReadAt'):0;
        var last=t.messages&&t.messages.length?t.messages[t.messages.length-1]:null;
        html+='<button class="convlist__row'+(unread?' convlist__row--unread':'')+'" data-thread="'+esc(t.id)+'" type="button">'
          +'<div class="convlist__main"><strong>'+esc(t.customerName||'Cliente')+'</strong>'
          +(prod?'<span class="convlist__prod">'+esc(prod.name)+'</span>':'')
          +'<span class="convlist__prev">'+esc(last?last.text:'')+'</span></div>'
          +'<div class="convlist__side">'
          +(unread?'<span class="convlist__badge">'+unread+'</span>':'')
          +'<span class="convlist__time">'+timeStr(t.updatedAt)+'</span>'
          +'</div>'
          +'</button>';
      });
      html+='</div>';
      content.innerHTML=html;
      content.querySelectorAll('[data-thread]').forEach(function(b){
        b.addEventListener('click',function(){ self.messagesThreadId=b.dataset.thread; self.showTab(); });
      });
    }
    draw();
  },
  renderThread:function(content,threadId){
    var self=this;
    if(!window.Chat){ self.messagesThreadId=null; self.showTab(); return; }
    var thread=Chat.findThread(threadId);
    if(!thread){ self.messagesThreadId=null; self.showTab(); return; }
    Chat.markAdminRead(threadId);
    self.refreshMsgBadge();
    var prod=DB.getProducts().filter(function(p){ return p.id===thread.productId; })[0]||null;
    var esc=function(v){ return UI.esc(v||''); };
    function timeStr(ts){ return new Date(ts).toLocaleString('es-UY',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}); }
    content.innerHTML='<div class="admin__head">'
      +'<div><button class="btn btn--ghost btn--sm" data-back type="button">← Volver</button>'
      +'<h3 style="margin-top:10px">'+esc(thread.customerName||'Cliente')+'</h3>'
      +(prod?'<p class="muted">Consultó sobre: <strong>'+esc(prod.name)+'</strong></p>':'')+'</div></div>'
      +'<div class="conv" data-conv>'
      +'<div class="conv__body" data-messages>'
      +(thread.messages||[]).map(function(m){
        return '<div class="chatmsg '+(m.from==='admin'?'chatmsg--admin':'chatmsg--you')+'">'
          +'<div class="chatmsg__bubble">'+esc(m.text).replace(/\n/g,'<br>')+'</div>'
          +'<span class="chatmsg__meta">'+timeStr(m.at)+'</span></div>';
      }).join('')
      +'</div>'
      +'<form class="conv__foot" data-form novalidate>'
      +'<input class="input" name="text" placeholder="Escribí tu respuesta…" autocomplete="off" required>'
      +'<button class="btn btn--primary" type="submit">Enviar</button>'
      +'</form>'
      +'</div>';
    content.querySelector('[data-back]').addEventListener('click',function(){ self.messagesThreadId=null; self.showTab(); });
    var form=content.querySelector('[data-form]');
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var input=form.elements.text;
      var text=input.value.trim();
      if(!text)return;
      Chat.sendAdmin(threadId,text);
      input.value='';
      self.renderThread(content,threadId);
    });
  },

  /* ================= PAGOS ================= */
  renderPayments:function(content){
    var self=this;
    var s=DB.getSettings();
    var spot=Object.assign({enabled:false,title:'Pagar en el momento',instructions:'',conditions:''},s.payOnSpot||{});
    content.innerHTML='<div class="admin__head"><div><h3>Métodos de pago</h3>'
      +'<p class="muted">El método disponible es "Pagar en el momento". Se muestra automáticamente en el checkout.</p></div>'
      +'<button class="btn btn--primary" data-save>Guardar cambios</button></div>'
      +'<form id="payForm" class="aform" novalidate>'
      +'<h4 class="aform__subtitle">Pagar en el momento</h4>'
      +'<div class="field"><label class="label" for="sTitle">Nombre del método</label>'
      +'<input class="input" id="sTitle" name="sTitle" value="'+UI.esc(spot.title||'Pagar en el momento')+'"></div>'
      +'<div class="field"><label class="label" for="sInstr">Instrucciones</label>'
      +'<textarea class="input textarea" id="sInstr" name="sInstr" rows="2">'+UI.esc(spot.instructions||'')+'</textarea></div>'
      +'<div class="field"><label class="label" for="sCond">Condiciones</label>'
      +'<textarea class="input textarea" id="sCond" name="sCond" rows="3">'+UI.esc(spot.conditions||'')+'</textarea></div>'
      +'</form>';
    function save(){
      var f=content.querySelector('#payForm').elements;
      var patch={
        payOnSpot:{
          enabled:true,
          title:f.sTitle.value.trim()||'Pagar en el momento',
          instructions:f.sInstr.value.trim(),
          conditions:f.sCond.value.trim()
        }
      };
      if(!DB.saveSettings(patch)){
        UI.toast('No se pudieron guardar los cambios (almacenamiento lleno).','error');
        return;
      }
      UI.toast('Métodos de pago actualizados','success');
      window.dispatchEvent(new CustomEvent('shop:change'));
    }
    content.querySelector('[data-save]').addEventListener('click',save);
    content.querySelector('#payForm').addEventListener('submit',function(e){ e.preventDefault(); save(); });
  },

  /* ================= CONFIGURACIÓN ================= */
  renderConfig:function(content){
    var self=this;
    var s=DB.getSettings();
    content.innerHTML='<div class="admin__head"><div><h3>Configuración de la tienda</h3></div>'
      +'<button class="btn btn--primary" data-save>Guardar cambios</button></div>'
      +'<form id="configForm" class="aform" novalidate>'
      +'<div class="aform__grid">'
      +'<div class="aform__col">'
      +'<h4 class="aform__subtitle">Identidad</h4>'
      +'<div class="field"><label class="label" for="sName">Nombre de la tienda</label>'
      +'<input class="input" id="sName" name="sName" value="'+UI.esc(s.shopName||'')+'"></div>'
      +'<div class="field"><label class="label" for="sTag">Eslogan</label>'
      +'<input class="input" id="sTag" name="sTag" value="'+UI.esc(s.tagline||'')+'"></div>'
      +'<div class="field"><label class="label">Logo</label><div data-logo></div></div>'
      +'<h4 class="aform__subtitle">Hero del inicio</h4>'
      +'<div class="field"><label class="label" for="sHeroTitle">Título del banner</label>'
      +'<input class="input" id="sHeroTitle" name="sHeroTitle" value="'+UI.esc(s.heroTitle||'')+'"></div>'
      +'<div class="field"><label class="label" for="sHeroSub">Descripción del banner</label>'
      +'<textarea class="input textarea" id="sHeroSub" name="sHeroSub" rows="2">'+UI.esc(s.heroSubtitle||'')+'</textarea></div>'
      +'<div class="field"><label class="label">Imagen del banner</label><div data-heroimg></div></div>'
      +'<div class="field"><label class="label" for="sPromo">Barra promocional superior</label>'
      +'<input class="input" id="sPromo" name="sPromo" value="'+UI.esc(s.promoBar||'')+'"></div>'
      +'</div>'
      +'<div class="aform__col">'
      +'<h4 class="aform__subtitle">Contacto y redes</h4>'
      +'<div class="field"><label class="label" for="sWa">WhatsApp</label>'
      +'<input class="input" id="sWa" name="sWa" value="'+UI.esc(s.whatsapp||'')+'" placeholder="+598 99 000 000"></div>'
      +'<div class="field"><label class="label" for="sMail">Email</label>'
      +'<input class="input" id="sMail" name="sMail" value="'+UI.esc(s.email||'')+'"></div>'
      +'<div class="field"><label class="label" for="sIg">Instagram</label>'
      +'<input class="input" id="sIg" name="sIg" value="'+UI.esc(s.instagram||'')+'"></div>'
      +'<div class="field"><label class="label" for="sFb">Facebook</label>'
      +'<input class="input" id="sFb" name="sFb" value="'+UI.esc(s.facebook||'')+'"></div>'
      +'<div class="field"><label class="label" for="sExtraNote">Información adicional</label>'
      +'<textarea class="input textarea" id="sExtraNote" name="sExtraNote" rows="2">'+UI.esc(s.extraNote||'')+'</textarea></div>'
      +'<h4 class="aform__subtitle">Pagos</h4>'
      +'<p class="muted">El método de pago disponible es "Pagar en el momento" y se configura en la sección <strong>Pagos</strong> del panel.</p>'
      +'</div>'
      +'</div>'
      +'</form>'
      +'<h4 class="aform__subtitle">Seguridad</h4>'
      +'<form id="passForm" class="aform" novalidate>'
      +'<div class="field"><label class="label" for="pCurrent">Contraseña actual</label>'
      +'<input class="input" id="pCurrent" name="pCurrent" type="password" autocomplete="current-password" required></div>'
      +'<div class="form__grid">'
      +'<div class="field"><label class="label" for="pNew">Nueva contraseña</label>'
      +'<input class="input" id="pNew" name="pNew" type="password" minlength="6" autocomplete="new-password" required></div>'
      +'<div class="field"><label class="label" for="pNew2">Repetir nueva contraseña</label>'
      +'<input class="input" id="pNew2" name="pNew2" type="password" autocomplete="new-password" required></div>'
      +'</div>'
      +'<button class="btn btn--primary" type="submit">Cambiar contraseña</button>'
      +'</form>';

    var logoState={ value:s.logo||null };
    var heroState={ value:s.heroImage||UI.heroImage() };
    function singleImage(box,state,label,maxSize){
      box.innerHTML='<div class="singleimg"><img src="'+UI.esc(state.value||'')+'" alt="">'
        +'<label class="btn btn--sm btn--ghost">'+UI.esc(label)+'<input type="file" accept="image/*" hidden></label>'
        +(state.value?'<button type="button" class="btn btn--sm btn--ghost" data-rm>Quitar</button>':'')
        +'</div>';
      box.querySelector('input[type=file]').addEventListener('change',function(){
        UI.processFile(this.files[0],maxSize).then(function(d){
          state.value=d;
          singleImage(box,state,label,maxSize);
        }).catch(function(err){ UI.toast(err.message,'error'); });
      });
      var rm=box.querySelector('[data-rm]');
      if(rm)rm.addEventListener('click',function(){ state.value=null; singleImage(box,state,label,maxSize); });
    }
    singleImage(content.querySelector('[data-logo]'),logoState,'Subir logo',400);
    singleImage(content.querySelector('[data-heroimg]'),heroState,'Subir banner',1400);

    function save(){
      var f=content.querySelector('#configForm').elements;
      var patch={
        shopName:f.sName.value.trim()||'URBN',
        tagline:f.sTag.value.trim(),
        logo:logoState.value,
        heroImage:heroState.value||UI.heroImage(),
        heroTitle:f.sHeroTitle.value.trim(),
        heroSubtitle:f.sHeroSub.value.trim(),
        promoBar:f.sPromo.value.trim(),
        whatsapp:f.sWa.value.trim(),
        email:f.sMail.value.trim(),
        instagram:f.sIg.value.trim(),
        facebook:f.sFb.value.trim(),
        extraNote:f.sExtraNote.value.trim()
      };
      if(!DB.saveSettings(patch)){
        UI.toast('No se pudieron guardar los cambios (almacenamiento lleno).','error');
        return;
      }
      UI.toast('Configuración guardada','success');
      window.dispatchEvent(new CustomEvent('shop:change'));
    }
    content.querySelector('[data-save]').addEventListener('click',save);
    content.querySelector('#configForm').addEventListener('submit',function(e){ e.preventDefault(); save(); });
    content.querySelector('#passForm').addEventListener('submit',function(e){
      e.preventDefault();
      var f=content.querySelector('#passForm').elements;
      if(f.pNew.value.length<6){ UI.toast('La nueva contraseña debe tener al menos 6 caracteres.','error'); return; }
      if(f.pNew.value!==f.pNew2.value){ UI.toast('Las contraseñas nuevas no coinciden.','error'); return; }
      DB.hashPassword(f.pCurrent.value).then(function(currentHash){
        if(currentHash!==DB.getSettings().passwordHash){
          UI.toast('La contraseña actual es incorrecta.','error');
          return;
        }
        DB.hashPassword(f.pNew.value).then(function(newHash){
          if(!DB.saveSettings({ passwordHash:newHash })){
            UI.toast('No se pudo guardar la contraseña.','error');
            return;
          }
          UI.toast('Contraseña cambiada correctamente','success');
          e.target.reset();
        });
      });
    });
  }
};
