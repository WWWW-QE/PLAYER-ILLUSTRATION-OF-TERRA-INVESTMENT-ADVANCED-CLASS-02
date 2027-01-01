'use strict';
(()=>{
  const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q));
  const keyword=$('#keyword'),pool=$('#pool'),reach=$('#reach'),sort=$('#sort'),result=$('#result');
  const dialog=$('#detail'),sheet=$('#sheet');
  const level=['普通','精英','领袖'];
  const sources={All:'常规出场',Bosses:'领袖场',Knights:'四骑士场',Kings:'双王场',Box:'仅盲盒'};
  const labels=['生命值','攻击力','防御力','法术抗性','攻击间隔','攻击距离','移动速度','元素生命'];
  const num=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:4});
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·“”]/g,'');
  const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const note=s=>safe(s).replaceAll('\n','<br>');
  const order=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
  const ranged=u=>u.far?'远程':'近战';
  const image=u=>u.icon;
  const index=new Map(encyclopedia.map(u=>[u.id,u]));
  const corpus=new Map(encyclopedia.map(u=>[u.id,norm([u.name,u.id,...u.alias,u.dmg,u.ability,sources[u.pool],ranged(u),level[u.rank]].join(' '))]));
  let rank=-1,view='grid',shown=[],focusId='',cycle=[];
  function card(u){
    return `<a class="card rank${u.rank}" href="#u-${u.id}" title="${safe(u.name)} · ${ranged(u)} · ${u.dmg}" aria-label="${safe(u.name)} ${u.id}">
      <span class="photo"><img src="${image(u)}" width="156" height="156" alt="" loading="lazy"><code>${u.id}</code></span>
      <span class="unitname">${safe(u.name)}</span></a>`;
  }
  function table(items){
    const columns=['生命','攻击','防御','法抗','间隔 / 秒','距离','移速','元素生命'];
    return '<div class="record-list compact">'+items.map(u=>`<div class="unit-record">
       <a href="#u-${u.id}" class="unit-portrait"><img src="${image(u)}" loading="lazy" alt="" width="68" height="68">
       <div class="unit-heading"><span class="unit-link">${safe(u.name)}</span><small>${u.id} · ${level[u.rank]}</small></div></a>
       <div class="unit-data"><div class="unit-metrics">${columns.map((t,i)=>`<div><span>${t}</span><b>${num(u.stats[i])}</b></div>`).join('')}</div>
       <div class="mode-facts"><span class="mode-fact">${ranged(u)} · ${u.dmg}</span><span class="mode-fact">${sources[u.pool]}</span></div>
       <div class="unit-ability"><div class="unit-line"><span class="unit-key">能力</span><div>${note(u.ability||'无')}</div></div></div></div></div>`).join('')+'</div>';
  }
  function block(items,i){
    if(!items.length)return '';
    const heading=i<0?'筛选结果':level[i]+'单位';
    return `<section class="unitgroup rank${i}" id="rank-${i}"><h2><span class="rankmark"></span>${heading}<small>${items.length}</small></h2>
      ${view==='table'?table(items):'<div class="cards">'+items.map(card).join('')+'</div>'}</section>`;
  }
  function sourceMatch(u){
    switch(pool.value){
      case '':return true;
      case 'canBox':return !!u.box;
      case 'event':return ['Bosses','Knights','Kings'].includes(u.pool);
      default:return u.pool===pool.value;
    }
  }
  function render(){
    const q=norm(keyword.value);
    const exact=encyclopedia.find(u=>norm(u.id)===q);
    const matches=encyclopedia.filter(u=>sourceMatch(u)&&(!reach.value||+reach.value===u.far)&&(exact?u===exact:corpus.get(u.id).includes(q)));
    for(const b of $$('[data-rank]')){
      const r=+b.dataset.rank;
      b.setAttribute('aria-pressed',String(rank===r));
      b.querySelector('small').textContent=matches.filter(u=>r<0||r===u.rank).length;
    }
    for(const b of $$('[data-view]'))b.setAttribute('aria-pressed',String(view===b.dataset.view));
    shown=matches.filter(u=>rank<0||rank===u.rank);
    if(sort.value==='code')shown.sort((a,b)=>order.compare(a.id,b.id));
    else if(sort.value!==''){
      const k=Number(sort.value);
      shown.sort((a,b)=>(k===4?1:-1)*(a.stats[k]-b.stats[k]));
    }else shown.sort((a,b)=>a.rank-b.rank);
    $('#total').textContent=shown.length===encyclopedia.length?'共 '+shown.length+' 个单位':'已显示 '+shown.length+' / '+encyclopedia.length+' 个单位';
    result.innerHTML=!shown.length?'<div class="empty">没有符合条件的单位。<button id="clear">清除筛选</button></div>':
      sort.value!==''&&rank===-1?block(shown,-1):level.map((_,i)=>block(shown.filter(u=>u.rank===i),i)).join('');
    if($('#clear'))$('#clear').onclick=reset;
    document.dispatchEvent(new Event('catalog-render'));
  }
  function reset(){
    for(const el of [keyword,pool,reach,sort])el.value='';
    rank=-1;render();
  }
  function display(u){
    focusId=u.id;
    if(!cycle.includes(u))cycle=shown.includes(u)?shown:encyclopedia;
    const pos=cycle.indexOf(u);
    const [cost,step]=u.cost;
    const lines=[
      ['出场来源',sources[u.pool]+(u.box&&u.pool!=='Box'?'　·　盲盒可开出':'')],
      ['盲盒分组',u.box],
      ['常规费用',u.cost.length?`首个 ${num(cost)} 分，后续每个递增 ${num(step)} 分`:''],
      ['基础免疫',u.guard.join('、')||'无']
    ];
    sheet.innerHTML=`<div class="bio rank${u.rank}"><img width="128" height="128" alt="" src="${image(u)}"><div><code>${u.id}</code>
       <h2 id="unit-title">${safe(u.name)}</h2><div class="chips"><b>${level[u.rank]}</b><span>${ranged(u)}</span><span>${u.dmg}</span></div>
       ${u.alias.length?'<p>别名或旧编号　'+safe(u.alias.join(' / '))+'</p>':''}</div></div>
       <div class="attributes">${labels.map((k,i)=>`<div>${k}<strong>${num(u.stats[i])}${i===4?' s':''}</strong></div>`).join('')}</div>
       <dl>${lines.filter(l=>l[1]).map(([k,v])=>`<dt>${k}</dt><dd>${safe(v)}</dd>`).join('')}</dl>
       <h3>能力说明<small>选手资料表</small></h3>
       <p>${note(u.ability||'无')}</p>
       ${u.desc&&u.desc!=='无'?'<p class="flavor">'+note(u.desc)+'</p>':''}`;
    $('.flip span').textContent=(pos+1)+' / '+cycle.length;
    $('#prevUnit').disabled=$('#nextUnit').disabled=cycle.length<2;
    if(!dialog.open){dialog.showModal();$('#close').focus({preventScroll:true});}
    sheet.scrollTop=0;
    $('#notice').hidden=true;
  }
  function sync(){
    const u=location.hash.startsWith('#u-')?index.get(location.hash.slice(3)):null;
    if(u){display(u);return;}
    if(dialog.open)dialog.close();
    cycle=[];
  }
  function close(){
    if(history.state?.atlasEntry){history.back();return;}
    history.replaceState(null,'',location.href.split('#')[0]);
    sync();
  }
  function flip(delta){
    if(cycle.length<2)return;
    const u=cycle[(cycle.indexOf(index.get(focusId))+delta+cycle.length)%cycle.length];
    history.replaceState(history.state,'','#u-'+u.id);display(u);
  }
  for(const b of $$('[data-rank]'))b.onclick=()=>{rank=+b.dataset.rank;render()};
  for(const b of $$('[data-view]'))b.onclick=()=>{view=b.dataset.view;render()};
  for(const s of [pool,reach,sort])s.onchange=render;
  keyword.oninput=render;
  keyword.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&shown.length===1)result.querySelector('a').click()};
  $('#reset').onclick=reset;
  $('#close').onclick=close;
  $('#nextUnit').onclick=()=>flip(1);
  $('#prevUnit').onclick=()=>flip(-1);
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onclick=e=>{if(e.target===dialog)close()};
  dialog.onkeydown=e=>{if(e.key==='ArrowRight')flip(1);if(e.key==='ArrowLeft')flip(-1)};
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||!a.hash.startsWith('#u-')||!index.has(a.hash.slice(3)))return;
    e.preventDefault();
    history.pushState({atlasEntry:true},'',a.hash);
    sync();
  });
  window.addEventListener('hashchange',sync);
  render();sync();
  if(location.hash.startsWith('#rank-'))document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
