'use strict';
const menu=document.querySelector('#toggle');
const nav=document.querySelector('#nav');
const mobile=matchMedia('(max-width:800px)');
function setMenu(open) {
  menu.hidden=!mobile.matches;
  nav.hidden=mobile.matches&&!open;
  menu.setAttribute('aria-expanded',String(open));
}
menu.addEventListener('click',()=>setMenu(nav.hidden));
mobile.addEventListener('change',()=>setMenu(false));
nav.addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&mobile.matches&&!nav.hidden){setMenu(false);menu.focus()}
});
setMenu(false);
