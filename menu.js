const b=document.querySelector('.menu-toggle'),n=document.getElementById('menu-mobile');
if(b&&n)b.addEventListener('click',()=>{n.hidden=!n.hidden;b.setAttribute('aria-expanded',String(!n.hidden));b.setAttribute('aria-label',n.hidden?'Ouvrir le menu':'Fermer le menu')});
