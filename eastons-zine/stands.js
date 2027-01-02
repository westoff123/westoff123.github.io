// A short website reaction. No player data or connection to the game.
(() => {
  const canvas = document.querySelector('#fans');
  if (!canvas) return;
  const stands = document.querySelector('#stands') || canvas.parentElement;
  const c = canvas.getContext('2d');
  const {width:w,height:h} = canvas;
  const lessMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const buttons = Array.from(document.querySelectorAll('.moves button'));
  const black = '#110d1b', bone='#fff3d5', pink='#ff3185', lime='#d8fc41';
  const lines = {
    cheer:['“EAS-TON! EAS-TON!”','“One more fight! One more fight!”','“We came for the lion!”','“LOUDER! LOUDER!”'],
    boo:['“BOOO! Bring back the candle!”','“The lion was robbed!”','“We want a rematch!”'],
    rate:['“All tens! Wait… someone gave it a one.”','“That was a nine. I’m merciful.”','“We want a rematch!”'],
  };
  const holdLines = ['“EAS-TON! EAS-TON!”','“Don’t stop! Don’t stop!”','“Make them hear it in the High Box!”'];
  const taps = {cheer:0,boo:0,rate:0};
  let holdTap = 0;
  let seed = 48;
  const rnd = max => Math.floor(((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*max);
  function block(x,y,b,d,fill){
    c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),b,d);
  }
  function line(x,y,endX,endY,size,col){
    const steps=Math.max(Math.abs(endX-x),Math.abs(endY-y),1);
    for(let i=0;i<=steps;i++)block(x+(endX-x)*i/steps,y+(endY-y)*i/steps,size,size,col);
  }
  function torch(x,y){
    for(let i=22;i>0;i-=2){
      c.fillStyle='#ff69070f';c.beginPath();c.arc(x,y-5,i,0,Math.PI*2);c.fill();
    }
    block(x-2,y,4,14,'#865242');block(x-5,y,10,3,'#2c1523');
    for(let i=0;i<10;i++)block(x-5+i,y-2,1,-rnd(7)-3,'#f65414');
    block(x-3,y-6,6,6,'#ff922b');block(x-1,y-8,3,7,'#ffeeb6');
  }
  function colosseum(){
    block(0,0,w,h,'#311635');
    for(let y=0;y<50;y+=5)for(let x=y%2?-8:0;x<w;x+=16){
      block(x,y,15,4,['#5b3646','#64404b','#46293c'][rnd(3)]);
      block(x+1,y,6,1,'#965054');
    }
    for(let x=0;x<370;x+=60){
      block(x+10,19,40,30,black);block(x+13,12,34,12,black);
      block(x+19,8,22,6,black);block(x+23,6,14,6,black);
      block(x+11,19,2,21,'#954249');block(x+47,19,2,21,'#954249');
      block(x-7,0,14,38,'#80133d');block(x-5,0,10,35,'#c71959');
      line(x-5,32,x,39,3,'#ae194f');line(x,39,x+5,32,3,'#ae194f');
      line(x-4,9,x+3,17,2,'#ffbd55');line(x-4,17,x+3,9,2,'#ffbd55');
      torch(x+30,29);
    }
    for(let j=0;j<3;j++)for(let x=0;x<w;x+=6){
      let y=32+j*7+rnd(5);
      block(x,y+4,6,9,black);block(x+1,y,4,6,'#301a29');
      block(x+1,y+2,3,2,['#f28765','#b45750','#74374a'][rnd(3)]);
    }
    block(0,53,w,5,'#523243');block(0,53,w,1,'#aa6663');
  }
  // Remain still between clicks. Cache the masonry and distant spectators.
  colosseum();
  const background=c.getImageData(0,0,w,h);
  const skins=[['#dfa074','#9e5651'],['#a6553e','#6f3135'],['#ffcc91','#c27357'],['#864138','#512333'],['#ee9366','#a04b40']];
  const cloth=['#9e1648','#552b48','#176172','#443756','#9a5136','#6d1951','#c73957'];
  const fans=[];
  for(let row=0;row<2;row++){
    const gap=row?24:18;
    for(let x=gap/2;x<w;x+=gap){
      fans.push({x,y:(row?81:58)+rnd(7),row,skin:skins[rnd(5)],coat:cloth[rnd(7)],hair:[black,'#512833','#802c29','#e8bd72','#292135'][rnd(5)],style:rnd(6),phase:rnd(18)});
    }
  }
  function fan(f,index,mode,time,loud){
    const {x,row,skin:[skin,shade],hair,coat,phase,style}=f;
    const active=time<1 || loud;
    const up=mode==='cheer' || loud;
    const boo=mode==='boo' && !loud;
    const card=mode==='rate' && row && index%3===0 && !loud;
    const jump=Math.max(0,Math.sin((loud?28:19)*time-.027*x+phase*.2));
    const y=f.y-(active?Math.round(((up?9:4)+(loud?4:0))*jump):0);
    c.save();c.translate(x,y);
    if(!row)c.scale(.78,.78);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      const raised=card||up||(!mode&&(index+sign*3)%4===0)||(!boo&&phase%5===0&&sign===1);
      const end=raised? -6:boo?10:22;
      const delta=active?Math.round(Math.cos((loud?30:21)*time+phase+sign)*3):0;
      const hand=card?7:raised?9+delta:11;
      line(5,13,10,13,5,black);line(10,13,hand,end,5,black);
      line(6,14,11,14,3,shade);line(11,14,hand+1,end+1,3,skin);
      block(hand-1,end-2,6,6,black);block(hand,end-1,4,4,skin);
      block(hand,end-1,3,1,'#ffc589');
      if(boo)block(hand,end+2,2,5,skin);
      c.restore();
    }
    block(-8,12,17,18,black);block(-7,13,15,15,coat);
    block(-4,13,3,14,'#19122d85');block(-2,11,5,5,shade);
    block(-6,0,13,11,black);block(-5,2,11,9,shade);block(-4,2,8,9,skin);
    block(-6,6,2,3,shade);block(5,6,2,3,shade);
    block(-5,-2,11,5,hair);block(-6,0,3,5,hair);block(4,1,3,4,hair);
    if(style===0){block(-2,-6,5,8,pink);block(-1,-7,2,3,'#ff87ac')}
    if(style===1){block(-6,1,13,3,'#ab1445');block(-5,1,11,1,'#f74069')}
    if(style===2){block(-5,8,11,4,hair);block(-3,12,7,2,hair)}
    if(style===3){block(-6,1,13,2,'#eca334');block(-1,-1,3,4,'#ffd87d')}
    if(style===4){block(4,1,3,12,hair);block(-6,1,3,12,hair)}
    if(style===5){block(-6,-1,13,5,'#747086');block(-4,-3,9,3,'#aeacb0');block(-6,3,13,1,'#d69c62')}
    block(-3,5,2,2,black);block(2,5,2,2,black);
    block(-2,8,5,mode==='rate'?1:3,black);
    if(!boo)block(-2,8,5,1,bone);
    else{block(-4,3,3,1,black);block(2,3,3,1,black)}
    if(card){
      const one=x===180;
      block(-11,-20,23,16,black);block(-10,-19,21,14,one?lime:bone);
      const start=one?-2:-6;
      block(start,-16,3,9,black);block(start-1,-15,2,2,black);
      if(!one){block(-1,-16,8,9,black);block(1,-14,4,5,bone)}
    }
    c.restore();
  }
  function render(mode,time,loud){
    c.putImageData(background,0,0);
    fans.forEach((f,i)=>fan(f,i,mode,time,loud));
    block(0,102,w,14,'#382638');block(0,102,w,2,'#a9625b');block(0,107,w,1,black);
    for(let x=0;x<w;x+=21)block(x,108,1,8,black);
    for(const x of [32,328]){block(x-6,95,12,21,'#241725');torch(x,91)}
    if(mode==='cheer'||mode==='boo'||loud){
      const count=loud?22:14;
      for(let k=0;k<count;k++){
        const x=(k*93+16)%350;
        const y=time<1||loud?88-((time*184+k*31)%96):13+(k*29)%41;
        c.fillStyle=mode==='boo'&&!loud?lime:pink;
        c.font='bold 15px monospace';c.fillText(mode==='boo'&&!loud?'!':'♥',x,y);
      }
    }
  }
  let current=0;
  let holding=false;
  let holdStart=0;
  function play(mode,{hold=false,line}={}){
    cancelAnimationFrame(current);
    for(const el of buttons)el.setAttribute('aria-pressed',String(!hold && el.dataset.move===mode));
    if(line) document.querySelector('#line').textContent=line;
    else if(!hold) document.querySelector('#line').textContent=lines[mode][taps[mode]++%lines[mode].length];
    const start=performance.now();
    function frame(now){
      if(hold && !holding){
        render('',1,false);
        return;
      }
      const elapsed=lessMotion.matches?1:hold?((now-start)/900)%1:Math.min(1,(now-start)/1850);
      render(hold?'cheer':mode,elapsed,hold);
      if(hold || elapsed<1) current=requestAnimationFrame(frame);
    }
    frame(start);
  }
  for(const b of buttons){
    b.addEventListener('click',()=>play(b.dataset.move));
  }
  function startHold(e){
    if(e.button!=null && e.button!==0) return;
    holding=true;
    stands.classList.add('holding');
    holdStart=performance.now();
    play('cheer',{hold:true,line:holdLines[holdTap++%holdLines.length]});
  }
  function endHold(){
    if(!holding) return;
    holding=false;
    stands.classList.remove('holding');
    cancelAnimationFrame(current);
    if(lessMotion.matches || performance.now()-holdStart<120){
      render('',1,false);
      return;
    }
    const start=performance.now();
    function settle(now){
      const elapsed=Math.min(1,(now-start)/700);
      render('cheer',elapsed,false);
      if(elapsed<1) current=requestAnimationFrame(settle);
      else render('',1,false);
    }
    settle(start);
  }
  stands.addEventListener('mousedown',startHold);
  stands.addEventListener('touchstart',startHold,{passive:true});
  window.addEventListener('mouseup',endHold);
  window.addEventListener('touchend',endHold);
  window.addEventListener('blur',endHold);
  render('',1);
})();
