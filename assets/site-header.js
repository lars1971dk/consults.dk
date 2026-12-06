// Fælles topmenu på undersider (samme opførsel som forsiden)
(function(){
  var hdr = document.querySelector('.site-header');
  if (!hdr) return;
  var last = false;
  addEventListener('scroll', function(){
    var s = scrollY > 24;
    if (s !== last) { hdr.classList.toggle('scrolled', s); last = s; }
  }, {passive:true});
  function setOpen(open){
    var panel = document.getElementById('nav-panel');
    panel.classList.toggle('open', open);
    panel.querySelector('.nav-main').classList.toggle('open', open);
    panel.querySelector('.nav-actions').classList.toggle('open', open);
    var btn = hdr.querySelector('.menu-btn');
    if (btn) btn.setAttribute('aria-expanded', open);
  }
  window.toggleMenu = function(){
    setOpen(!document.getElementById('nav-panel').classList.contains('open'));
  };
  document.querySelectorAll('#nav-panel a').forEach(function(a){
    a.addEventListener('click', function(){ setOpen(false); });
  });
})();
