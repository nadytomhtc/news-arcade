(function (root) {
  'use strict';

  const allies = [
    {art:'police',name:'小警員', mark:'帽', color:'#4c76a7', hp:70, power:13, speed:67, range:20, period:.65, size:42, cost:45, cd:3},
    {art:'truck',name:'工程車', mark:'輪', color:'#d97b4e', hp:175, power:49, towerPower:82, speed:34, range:55, period:1.25, size:76, cost:200, cd:8},
    {art:'tool',name:'帶工具工人', mark:'盔', color:'#eaa64d', hp:105, power:29, towerPower:41, speed:47, range:27, period:.95, size:54, cost:100, cd:5},
    {art:'foreman',name:'工頭', mark:'旗', color:'#59a394', hp:51, power:14, speed:84, range:53, period:.75, size:49, cost:65, cd:4},
    {art:'riot',name:'防暴警察', mark:'盾', color:'#5b6380', hp:220, power:17, speed:39, range:24, period:1, size:63, cost:140, cd:6},
    {art:'hammer',name:'榔頭工人', mark:'槌', color:'#c88a35', hp:86, power:23, towerPower:30, speed:52, range:22, period:.85, size:51, cost:75, cd:4}
  ];
  const residents = [
    {art:'elder',name:'輪椅老人', mark:'椅', color:'#d58862', hp:58, power:12, speed:55, range:19, period:.75, size:40},
    {art:'vendor',name:'攤販老闆', mark:'圍', color:'#b56b76', hp:94, power:18, speed:45, range:22, period:.9, size:51},
    {art:'basket',name:'菜籃族', mark:'籃', color:'#93a258', hp:59, power:14, speed:68, range:42, period:.75, size:46},
    {art:'chief',name:'里長', mark:'里', color:'#a3404d', hp:174, power:16, speed:32, range:23, period:1, size:120}
  ];
  const mayor = {art:'mayor',name:'市長', mark:'市', color:'#354e81', hp:allies[0].hp*10, power:38, speed:53, range:32, period:.9, size:allies[0].size*4};
  const boss = {art:'big-chief',name:'大里長', mark:'大', color:'#805f87', hp:260, power:32, speed:32, range:38, period:1, size:135};
  const sequence = [0,1,2,3,0,1,2,0,3];
  const maxMoney = 700;
  const left = 130;
  const right = 770;

  function create() {
    return {
      time:0, money:160, ready:allies.map(()=>0), units:[], defeated:[], mayorAppeared:false, bossAppeared:false, wave:0, next:2,
      lift:{x:left,hp:650,max:650}, base:{x:right,hp:780,max:780}, result:null
    };
  }

  function spawn(state, side, spec) {
    state.units.push({side, spec, x:side === 1 ? left+5 : right-5, hp:spec.hp, ready:0, hit:0, strike:0});
  }

  function deploy(state, index) {
    const spec = allies[index];
    if (state.result || !spec || state.money < spec.cost || state.time < state.ready[index]) return false;
    state.money -= spec.cost;
    state.ready[index] = state.time + spec.cd;
    spawn(state,-1,spec);
    return true;
  }

  function advance(state, dt) {
    if (state.result) return;
    state.time += dt;
    state.defeated = state.defeated.filter(unit=>unit.until>state.time);
    state.money = Math.min(maxMoney,state.money+dt*20);
    if (state.time >= state.next) {
      spawn(state,1,residents[sequence[state.wave++ % sequence.length]]);
      state.next = state.time + Math.max(2.4,4.6-state.wave*.045);
    }
    for (const unit of state.units) {
      if (unit.hp <= 0) continue;
      const {side,spec}=unit;
      const tower=side===1 ? state.base : state.lift;
      let target=tower;
      let nearest=Math.max(0,(tower.x-unit.x)*side);
      for (const other of state.units) {
        if (other.side===side || other.hp<=0) continue;
        const distance=(other.x-unit.x)*side;
        if (distance>=-1 && distance<nearest) {target=other;nearest=Math.max(0,distance);}
      }
      const reach=spec.range+(target===tower ? 0 : (spec.size+target.spec.size)*.12);
      if (nearest>reach) {
        unit.x += side*Math.min(spec.speed*dt,nearest-reach);
      } else if (state.time>=unit.ready) {
        unit.ready=state.time+spec.period;
        unit.strike=state.time+.16;
        const damage=target===tower ? (spec.towerPower ?? spec.power) : spec.power;
        target.hp=Math.max(0,target.hp-damage);
        target.hit=state.time+.18;
        if (target!==tower && target.hp===0) {
          state.defeated.push({...target,until:state.time+.45});
        }
        if (target===state.base && target.hp<20 && !state.mayorAppeared) {
          // Give the emergency reinforcement a turn even when a hit crosses zero.
          target.hp=Math.max(1,target.hp);
          state.mayorAppeared=true;
          spawn(state,-1,mayor);
          break;
        }
        if (target===state.lift && target.hp<200 && !state.bossAppeared) {
          target.hp=Math.max(1,target.hp);
          state.bossAppeared=true;
          spawn(state,1,boss);
          break;
        }
        if (tower.hp===0) {
          state.result=side===-1 ? 'win' : 'lose';
          break;
        }
      }
    }
    state.units=state.units.filter(unit=>unit.hp>0);
  }

  const api={allies,residents,mayor,boss,maxMoney,create,deploy,advance};
  if (typeof module==='object') module.exports=api;
  else root.MarketBattle=api;
})(globalThis);
