(function(){
  var KEY='urbn_cart';

  function read(){
    try{
      var raw=localStorage.getItem(KEY);
      return raw?JSON.parse(raw):[];
    }catch(e){ return []; }
  }
  function write(items){
    try{ localStorage.setItem(KEY,JSON.stringify(items)); return true; }
    catch(e){ return false; }
  }
  function lineOf(productId,opts){
    return String(productId);
  }
  function emit(){
    document.dispatchEvent(new CustomEvent('cart:update'));
  }

  function stockOf(product){
    return product?Number(product.stock)||0:0;
  }
  function inCartQty(productId){
    var items=read();
    var total=0;
    items.forEach(function(it){ if(it.productId===productId)total+=Number(it.qty)||0; });
    return total;
  }
  function productAvailable(product){
    return product&&product.active!==false&&product.status!=='agotado'&&stockOf(product)>0;
  }

  window.Cart={
    get:read,
    count:function(){
      var items=read();
      var n=0;
      items.forEach(function(it){ n+=Number(it.qty)||0; });
      return n;
    },
    subtotal:function(){
      var items=read();
      var n=0;
      items.forEach(function(it){ n+=(Number(it.price)||0)*(Number(it.qty)||0); });
      return n;
    },
    shipping:function(){
      return { cost:0, isFree:true };
    },
    totals:function(){
      var sub=this.subtotal();
      return { subtotal:sub, shipping:0, total:sub };
    },
    add:function(product,opts){
      opts=opts||{};
      var qty=Math.max(1,Math.min(99,Number(opts.qty)||1));
      if(!productAvailable(product)){
        return { ok:false, reason:'Este producto no está disponible.' };
      }
      var st=stockOf(product);
      var line=lineOf(product.id,opts);
      var items=read();
      var existing=null;
      items.forEach(function(it){ if(it.line===line)existing=it; });
      if(existing){
        var newQty=Number(existing.qty)+qty;
        if(inCartQty(product.id)+qty>st){ return { ok:false, reason:'Stock disponible: '+st+' unidades.' }; }
        existing.qty=newQty;
      }else{
        if(inCartQty(product.id)+qty>st){ return { ok:false, reason:'Stock disponible: '+st+' unidades.' }; }
        items.push({
          line:line,
          productId:product.id,
          name:product.name,
          price:Number(product.price)||0,
          image:(product.images&&product.images[0])||'',
          qty:qty
        });
      }
      write(items);
      emit();
      return { ok:true };
    },
    updateQty:function(line,qty){
      var items=read();
      var it=null;
      items.forEach(function(x){ if(x.line===line)it=x; });
      if(!it)return;
      if(qty<=0){ Cart.remove(line); return; }
      var st=inCartQty(it.productId);
      var maxForLine=stockOf(DB.getProduct(it.productId))-(st-Number(it.qty));
      if(maxForLine<=0){ return; }
      it.qty=Math.max(1,Math.min(qty,maxForLine,99));
      write(items);
      emit();
    },
    remove:function(line){
      write(read().filter(function(it){ return it.line!==line; }));
      emit();
    },
    clear:function(){
      write([]);
      emit();
    },
    productAvailable:productAvailable
  };
})();
