(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const {allies,residents,mayor,boss,maxMoney,create,deploy,advance}=MarketBattle;
  const ctx=$('stage').getContext('2d');
  const ground=343;
  const spriteScale=3;
  const streetOffset=190;
  let battle=create();
  let playing=false;
  let frame;
  let clock;
  const art=new Map([...allies,...residents,mayor,boss].map(spec=>{
    const image=new Image();
    image.src='art/'+spec.art+'.webp';
    return [spec.art,image];
  }));

  function block(c,x,y,w,h,fill,stroke) {
    c.fillStyle=fill;
    c.fillRect(x,y,w,h);
    if (stroke) {c.strokeStyle=stroke;c.strokeRect(x,y,w,h);}
  }

  function label(c,string,x,y,size,color='#243438') {
    c.font=`900 ${size}px system-ui`;
    c.fillStyle=color;
    c.textAlign='center';
    c.fillText(string,x,y);
  }

  function avatar(c,x,y,size,spec,side,step=0,flash=false,pose=0) {
    const image=art.get(spec.art);
    if(image?.naturalWidth){
      c.save();
      c.imageSmoothingEnabled=false;
      c.translate(x,y);
      c.scale(side,1);
      c.drawImage(image,pose*160,0,160,120,-size*2/3,-size*114/108,size*160/108,size*120/108);
      c.restore();
      return;
    }
    c.save();
    c.translate(x,y);
    c.scale(size/50,size/50);
    c.lineWidth=2;
    const stride=Math.sin(step)*3;
    block(c,-13,-12,9,10+stride,'#233c45');
    block(c,4,-12,9,10-stride,'#233c45');
    block(c,-15,-32,30,23,flash?'#fff3bd':spec.color,'#243c3f');
    c.fillStyle='#ffdbb6';
    c.strokeStyle='#243c3f';
    c.beginPath();
    c.ellipse(0,-39,13,12,0,0,Math.PI*2);
    c.fill();c.stroke();
    block(c,side*4-2,-40,4,4,'#253537');
    if (spec.mark==='帽'||spec.mark==='盔') {
      block(c,-14,-53,28,9,spec.color,'#243c3f');
      block(c,side===1?0:-17,-46,17,3,'#233a40');
    } else {
      block(c,-13,-50,26,5,'#514439','#243c3f');
    }
    label(c,spec.mark,-side*6,-17,14,'#fff8e8');
    c.restore();
  }

  function street() {
    block(ctx,0,0,900,410,'#b8d8cd');
    const buildings=['#c9c3a1','#e0c6a4','#e7d5b0','#b3bbaa','#d5b9a3'];
    for(let i=0;i<buildings.length;i++){
      const x=i*184-6,y=83+(i%3)*25;
      block(ctx,x,y,184,240,buildings[i],'#6a756b');
      for(let j=0;j<3;j++){
        block(ctx,x+19+j*49,y+22,32,43,'#77928e','#6a756b');
        block(ctx,x+33+j*49,y+22,3,43,'#d7e5cd');
      }
      block(ctx,x+13,235,157,18,i%2?'#b77662':'#537b73');
      for(let j=0;j<3;j++)block(ctx,x+25+j*45,256,33,54,'#71867d','#6a756b');
    }
    block(ctx,0,309,900,28,'#c9c4ac');
    block(ctx,0,337,900,73,'#667979');
    for(let x=22;x<900;x+=108)block(ctx,x,384,55,3,'#d3d4ad');
    block(ctx,25,164,114,176,battle.lift.hp?'#648f89':'#4b6260','#253f42');
    block(ctx,38,210,88,129,'#a0beba','#253f42');
    block(ctx,80,214,4,123,'#4c736e');
    block(ctx,25,178,114,25,'#335e57');
    label(ctx,'電梯',82,197,17,'#fff4d6');
    block(ctx,761,215,110,124,battle.base.hp?'#dda967':'#77614e','#253f42');
    block(ctx,774,262,82,76,'#49696d','#253f42');
    block(ctx,753,205,126,35,'#314f52','#253f42');
    label(ctx,'工務站',816,230,19,'#fff4d6');
    for(let x of [745,885]){
      block(ctx,x,315,7,23,'#9a512e');
      block(ctx,x-3,335,14,3,'#e5ad62');
    }
    for(const tower of [battle.lift,battle.base]) {
      if(tower.hit>battle.time)label(ctx,'✦',tower.x,269,28,'#ffe1a1');
      if(tower.hp===0)label(ctx,'已失守',tower.x===130?82:815,286,21,'#fff4d6');
    }
  }

  function draw() {
    block(ctx,0,0,900,600,'#b8d8cd');
    ctx.save();
    ctx.translate(0,streetOffset);
    street();
    for(const unit of battle.defeated){
      avatar(ctx,unit.x,ground,unit.spec.size*spriteScale,unit.spec,unit.side,0,false,4);
    }
    const offsets = new Map();
    for(const unit of battle.units){
      const {spec,x,side,hp}=unit;
      const slot=Math.round(x/24);
      const depth=(offsets.get(slot)||0)%4;
      offsets.set(slot,depth+1);
      const y=ground+depth*4;
      const striking=unit.strike>battle.time;
      avatar(ctx,x+(striking?side*4:0),y,spec.size*spriteScale,spec,side,battle.time*11+x*.04,unit.hit>battle.time,striking ? (unit.strike-battle.time>.08?2:3) : Math.floor(battle.time*7)%2);
      const w=spec.size*.52;
      block(ctx,x-w/2,Math.max(-streetOffset+5,y-spec.size*spriteScale*1.07),w,4,'#273c3f');
      block(ctx,x-w/2,Math.max(-streetOffset+5,y-spec.size*spriteScale*1.07),w*hp/spec.hp,4,side===1?'#f4a869':'#82d9b4');
      if(striking)label(ctx,'✦',x+side*spec.size*.38,y-spec.size*spriteScale*.52,16,'#ffe4a5');
    }
    ctx.restore();
  }

  const cards=allies.map((spec,index)=>{
    const button=document.createElement('button');
    button.className='unit';
    button.type='button';
    const portrait=document.createElement('canvas');
    portrait.width=64;portrait.height=54;
    portrait.setAttribute('aria-hidden','true');
    const portraitContext=portrait.getContext('2d');
    const paint=()=>{
      portraitContext.clearRect(0,0,64,54);
      avatar(portraitContext,32,52,Math.min(44,spec.size*.85),spec,-1);
    };
    art.get(spec.art).addEventListener('load',paint,{once:true});
    paint();
    const name=document.createElement('strong');
    name.textContent=spec.name;
    const cost=document.createElement('small');
    button.append(portrait,name,cost);
    button.addEventListener('click',()=>send(index));
    $('roster').append(button);
    return {button,cost};
  });

  function hud() {
    for(const [id,tower] of [['lift',battle.lift],['base',battle.base]]){
      $(id).textContent=`${tower.hp} / ${tower.max}`;
      $(id+'-bar').value=tower.hp;
    }
    $('money').textContent=`${Math.floor(battle.money)} / ${maxMoney}`;
    cards.forEach(({button,cost},i)=>{
      const left=Math.max(0,battle.ready[i]-battle.time);
      const spec=allies[i];
      button.disabled=!playing||left>0||battle.money<spec.cost;
      cost.textContent=left>0?`${Math.ceil(left)} 秒`:`${spec.cost} 元`;
      button.setAttribute('aria-label',`${spec.name}，${cost.textContent}，按 ${i+1}`);
    });
  }

  function send(index) {
    if(!playing||!deploy(battle,index))return;
    Arcade.sound('tap');
    $('status').textContent=`${allies[index].name}已出發。`;
    hud();
  }

  function finish() {
    playing=false;
    hud();
    const won=battle.result==='win';
    Arcade.sound(won?'win':'lose');
    const score=won?battle.base.hp:650-battle.lift.hp;
    const unit=won?'基地耐久':'電梯耐久減少';
    const slogans=won?['工程班推進成功！','工務站守住了']:['工務站失守！','下回先把隊伍補齊'];
    const slogan=slogans.join(' ');
    $('status').textContent=slogan;
    const poster=document.createElement('canvas');
    poster.width=720;poster.height=900;
    const c=poster.getContext('2d');
    block(c,0,0,720,900,won?'#b8dfcf':'#eed5b9');
    label(c,'時事遊樂場・虛構攻防',360,67,28);
    label(c,slogans[0],360,157,58);
    label(c,slogans[1],360,218,37);
    label(c,`${score} ${unit}`,360,291,38);
    avatar(c,360,693,285,won?allies[2]:residents[3],won?-1:1);
    label(c,'成功市場・電梯攻防',360,775,35);
    label(c,location.host+location.pathname,360,844,21);
    Arcade.results.open({canvas:poster,title:'成功市場・電梯攻防',score,unit,slogan,gameId:'market-lift',onReplay:start});
  }

  function loop(now) {
    if(!playing)return;
    const dt=Math.min(.05,(now-clock)/1000);
    clock=now;
    const mayorAppeared=battle.mayorAppeared;
    const bossAppeared=battle.bossAppeared;
    advance(battle,dt);
    if(!mayorAppeared && battle.mayorAppeared){
      $('status').textContent='工務站告急！市長自動出場。';
      Arcade.sound('win');
    } else if(!bossAppeared && battle.bossAppeared){
      $('status').textContent='電梯告急！守方 Boss 大里長出場。';
      Arcade.sound('hit');
    }
    draw();
    if(battle.result)finish();
    else {
      hud();
      frame=requestAnimationFrame(loop);
    }
  }

  function start() {
    cancelAnimationFrame(frame);
    Arcade.results.reset();
    Arcade.unlock();
    Arcade.sound('start');
    battle=create();
    playing=true;
    $('intro').hidden=true;
    $('status').textContent='點角色卡部署。先派便宜的巡警，再等錢包存滿。';
    clock=performance.now();
    hud();
    frame=requestAnimationFrame(loop);
  }

  $('start').addEventListener('click',start);
  document.addEventListener('keydown',event=>{
    if(!event.repeat && /^[1-6]$/.test(event.key) && !document.querySelector('dialog[open]'))send(Number(event.key)-1);
  });
  draw();
  hud();
})();
