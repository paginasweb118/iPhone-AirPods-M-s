window.DeviceGate=(function(){
  var KEY='urbn_device';
  function read(){
    try{ return localStorage.getItem(KEY)||''; }
    catch(e){ return ''; }
  }
  function write(mode){
    try{ localStorage.setItem(KEY,mode); return true; }
    catch(e){ return false; }
  }
  function apply(mode){
    document.body.classList.remove('device-desktop','device-mobile');
    document.body.classList.add(mode==='mobile'?'device-mobile':'device-desktop');
  }
  function init(){
    var stored=read();
    apply(stored||'desktop');
    var gate=document.getElementById('deviceGate');
    if(!gate){ return Promise.resolve(); }
    if(stored){
      gate.classList.add('is-done');
      return Promise.resolve();
    }
    return new Promise(function(resolve){
      gate.querySelectorAll('[data-device]').forEach(function(b){
        b.addEventListener('click',function(){
          var mode=b.getAttribute('data-device');
          write(mode);
          apply(mode);
          gate.classList.add('is-done');
          setTimeout(resolve,320);
        });
      });
    });
  }
  return { init:init, get:read, apply:apply };
})();
