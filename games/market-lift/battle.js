(function (root) {
  'use strict';

  const allies = [
    {name:'巡警', mark:'帽', color:'#4c76a7', hp:70, power:13, speed:67, range:20, period:.65, size:42, cost:45, cd:3},
    {name:'交通員', mark:'旗', color:'#59a394', hp:51, power:14, speed:84, range:53, period:.75, size:49, cost:65, cd:4},
    {name:'工程員', mark:'盔', color:'#eaa64d', hp:105, power:29, towerPower:41, speed:47, range:27, period:.95, size:54, cost:100, cd:5},
    {name:'盾牌班', mark:'盾', color:'#5b6380', hp:220, power:17, speed:39, range:24, period:1, size:63, cost:140, cd:6},
    {name:'機具班', mark:'輪', color:'#d97b4e', hp:175, power:49, towerPower:82, speed:34, range:55, period:1.25, size:76, cost:200, cd:8}
  ];
  const residents = [
    {name:'買菜居民', mark:'籃', color:'#d58862', hp:58, power:12, speed:55, range:19, period:.75, size:40},
    {name:'市場攤商', mark:'圍', color:'#b56b76', hp:94, power:18, speed:45, range:22, period:.9, size:51},
    {name:'路口志工', mark:'旗', color:'#93a258', hp:59, power:14, speed:68, range:42, period:.75, size:46},
    {name:'推車居民', mark:'輪', color:'#aa875f', hp:145, power:26, speed:39, range:25, period:1.1, size:62},
    {name:'自治會代表', mark:'牌', color:'#805f87', hp:110, power:31, speed:37, range:51, period:1.15, size:70},
    {name:'里長', mark:'里', color:'#a3404d', hp:174, power:16, speed:32, range:23, period:1, size:120}
  ];
  const sequence = [0,1,2,5,0,3,1,4,2,0,3,4];
  const maxMoney = 700;
  const left = 130;
  const right = 770;

  function create() {
    return {
      time:0, money:160, ready:[0,0,0,0,0], units:[], wave:0, next:2,
      lift:{x:left,hp:650,max:650}, base:{x:right,hp:780,max:780}, result:null
    };
  }

  function spawn(state, side, index) {
    const spec = (side === 1 ? residents : allies)[index];
    state.units.push({side, spec, x:side === 1 ? left+5 : right-5, hp:spec.hp, ready:0, hit:0, strike:0});
  }

  function deploy(state, index) {
    const spec = allies[index];
    if (state.result || !spec || state.money < spec.cost || state.time < state.ready[index]) return false;
    state.money -= spec.cost;
    state.ready[index] = state.time + spec.cd;
    spawn(state,-1,index);
    return true;
  }

  function advance(state, dt) {
    if (state.result) return;
    state.time += dt;
    state.money = Math.min(maxMoney,state.money+dt*20);
    if (state.time >= state.next) {
      spawn(state,1,sequence[state.wave++ % sequence.length]);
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
        if (tower.hp===0) {
          state.result=side===-1 ? 'win' : 'lose';
          break;
        }
      }
    }
    state.units=state.units.filter(unit=>unit.hp>0);
  }

  const api={allies,residents,maxMoney,create,deploy,advance};
  if (typeof module==='object') module.exports=api;
  else root.MarketBattle=api;
})(globalThis);
