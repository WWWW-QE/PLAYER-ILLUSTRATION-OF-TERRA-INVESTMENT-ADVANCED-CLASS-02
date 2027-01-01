'use strict';
(() => {
  const $ = (q,root=document) => root.querySelector(q);
  const $$ = (q,root=document) => [...root.querySelectorAll(q)];
  const names = ['自娱自乐','奇象巡展','编伍拓进','军团战争','对垒弈局','主页'];
  const pages = ['solo','exhibition','advance','legion','duel','index'];
  const format = n => n.toLocaleString('en-US');
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/\s/g,'');
  const toast = $('#toast');
  let timer;
  function say(text) {
    clearTimeout(timer);
    const target=$('dialog[open] #notice')||toast;
    toast.hidden=true;target.hidden=false;target.textContent=text;
    timer=setTimeout(()=>target.hidden=true,2400);
  }
  for (const b of $$('[data-link]')) b.addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(location.href);
      say('已复制当前链接');
    } catch { window.prompt('请复制当前链接',location.href); }
  });
  const fly=$('#fly'),handle=$('.edge button');
  function toggle(open) {
    fly.classList.toggle('opened',open);
    handle.setAttribute('aria-expanded',String(open));
  }
  handle.onclick=()=>toggle(!fly.classList.contains("opened"));
  const lookup=$('.lookup'), search=$('#search'),matches=$('#matches');
  const script=document.currentScript;
  const pageBase=script.dataset.base||'';
  let waiting=false,submitOnLoad=false,entries;
  function closeSearch(){submitOnLoad=false;matches.hidden=true;search.setAttribute('aria-expanded','false');}
  function message(text){
    const p=document.createElement('p');p.textContent=text;matches.replaceChildren(p);
    matches.hidden=false;search.setAttribute('aria-expanded','true');
  }
  // 搜索索引只在访客使用全站搜索时加载。独立脚本也支持本地文件预览。
  function results(){
    if(!entries){
      if(waiting)return;
      waiting=true;message('正在加载搜索索引…');
      const loader=document.createElement('script');
      loader.src=script.dataset.search;
      loader.onload=()=>{
        waiting=false;
        entries=guideIndex.map(r=>[...r,norm(r[0]+' '+r[3]+' '+r[4]+' '+names[r[1]])]);
        if(matches.hidden)return;
        results();
        if(submitOnLoad&&norm(search.value))$('a',matches)?.click();
        submitOnLoad=false;
      };
      loader.onerror=()=>{
        loader.remove();waiting=false;submitOnLoad=false;
        if(!matches.hidden)message('加载失败，请点击搜索框重试。');
      };
      document.head.append(loader);return;
    }
    const q=norm(search.value);
    let pool=entries.filter(r=>q ? r[5].includes(q) : r[2]==='top'||['perks','dex','commands','stats'].includes(r[2]));
    if(q) {
      const score = r=>norm(r[0])===q||norm(r[2])==='u-'+q?0:norm(r[0]).startsWith(q)?1:norm(r[0]).includes(q)?2:3;
      pool.sort((a,b)=>score(a)-score(b));
    }
    matches.replaceChildren();
    for (const [title,n,id,tag] of pool.slice(0,50)){
      const a=document.createElement('a'),info=document.createElement('small');
      a.href=pageBase+pages[n]+'.html#'+id;a.textContent=title;
      info.textContent=id==='top'?tag:names[n]+' · '+tag;
      a.append(info);matches.append(a);
    }
    if (!pool.length||pool.length>50) {
      const p=document.createElement('p');
      p.textContent=pool.length?'仅显示前 50 项，请输入更具体的名称。':'没有找到条目，请尝试其他关键词。';
      matches.append(p);
    }
    matches.hidden=false;search.setAttribute('aria-expanded','true');
  }
  search.oninput=()=>{submitOnLoad=false;results()};search.onfocus=results;search.onclick=results;
  lookup.onsubmit=e=>{
    e.preventDefault();if(matches.hidden)results();
    if(!norm(search.value))return search.focus();
    if(waiting){submitOnLoad=true;return;}
    $('a',matches)?.click();
  };
  lookup.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();if(matches.hidden)results();
    const links=[search,...$$('a',matches)];
    links[(links.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+links.length)%links.length].focus();
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();toggle(false)}});
  document.addEventListener('click',e=>{
    if(!lookup.contains(e.target)||matches.contains(e.target))closeSearch();
    if(!handle.contains(e.target))toggle(false);
    const a=e.target.closest('a');
    if(a && a.href===location.href && a.hash) showAnchor();
  });
  document.addEventListener('focusin',e=>{if(!lookup.contains(e.target))closeSearch()});
  const levelPicker=$('#stat-level');
  if(levelPicker){
    const levelData=JSON.parse($('#stat-matrix').textContent);
    const display=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:3});
    function refreshStats(){
      for(const [id,levels] of Object.entries(levelData)){
        const row=document.getElementById(id);
        const attrs=$$('[data-value]',row);
        levels[Number(levelPicker.value)].forEach((v,i)=>attrs[i].textContent=display.format(v));
      }
    }
    levelPicker.onchange=refreshStats;
    refreshStats();
  }
  const lists=[];
  for(const root of $$('[data-list]')) {
    const query=$('input',root),group=$('select',root),rows=$$('tbody tr, [data-unit]',root);
    let page=0;
    const size=root.classList.contains('perks')?12:8;
    const text=rows.map(r=>norm(r.textContent+' '+(r.dataset.alias||'')+' '+(r.dataset.group||'')));
    function update(){
      let count=0;
      const q=norm(query.value);
      $$('.hit',root).forEach(el=>el.classList.remove('hit'));
      rows.forEach((r,i)=>{
        const match=(!group.value||r.dataset.group===group.value)&&text[i].includes(q);
        r.hidden=!match||Math.floor(count/size)!==page;
        if(match)count++;
      });
      $('.none',root).hidden=count>0;
      $('.prev',root).disabled=page===0;$('.next',root).disabled=(page+1)*size>=count;
      $('.pager span',root).textContent=count?(page*size+1)+'–'+Math.min(count,(page+1)*size)+' / '+count+' 项':'0 项';
    }
    function reset(){group.value='';query.value='';page=0;if(levelPicker&&root.contains(levelPicker)){levelPicker.value='0';levelPicker.onchange()}update()}
    query.oninput=group.onchange=()=>{page=0;update()};
    $('.reset',root).onclick=reset;
    for (const [dir,sign] of [['prev',-1],['next',1]]) {
      $('.'+dir,root).onclick=()=>{
        page+=sign;update();
        if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
      };
    }
    lists.push({reveal(target){
      const index=rows.indexOf(target);
      if(index<0)return;
      query.value='';group.value='';page=Math.floor(index/size);update();
    }});
    update();
  }
  function showAnchor(){
    // 旧数值表、能力表和法术章节的链接指向同一条目。
    let anchor=location.hash.slice(1);
    const mode=document.body.dataset.page;
    if(mode==='1')anchor=anchor==='stats'||anchor==='pet-list'?'dex':anchor.replace(/^stats-pet-/, 'pet-');
    if(mode==='3')anchor=anchor==='army'||anchor==='unit-list'?'stats':anchor.replace(/^unit-(\d+)$/, 'stats-unit-$1');
    if(mode==='4'&&anchor==='spell')anchor='card-poison';
    const target=document.getElementById(anchor);
    if(!target)return;
    $$('.hit').forEach(t=>t.classList.remove('hit'));
    if(target.matches('tr,[data-unit]')){
      if(target.hidden)lists.forEach(list=>list.reveal(target));
      target.classList.add('hit');
    }
    requestAnimationFrame(()=>target.scrollIntoView({block:target.matches('tr')?'center':'start'}));
  }
  window.addEventListener('hashchange',showAnchor);
  const restore=new Set();
  window.addEventListener('beforeprint',()=>{for(const el of $$('section details:not([open])')){restore.add(el);el.open=true}
    for(const img of $$('img[loading=lazy]'))img.loading='eager';
  });
  window.addEventListener('afterprint',()=>{restore.forEach(el=>el.open=false);restore.clear()});
  $('.print').onclick=()=>window.print();
  function tool(id,compute){
    const el=document.getElementById(id);
    if(!el)return;
    const out=$('output',el);
    const run=()=>{out.innerHTML=compute(el)};
    el.addEventListener('input',run);
    el.addEventListener('change',run);
    for(const b of $$('[data-wave]',el)) b.onclick=()=>{$('#wave').value=b.dataset.wave;run()};
    run();
  }
  function number(id){const el=$(id);return el.validity.valid&&el.value!==''?el.valueAsNumber:NaN}
  tool('gift-tool',()=>{
    const funds=number('#balance'),s=$('#round-no'),bet=+s.value;
    if(!Number.isInteger(funds))return '请填写 1 至 999,999,999 之间的礼物整数。';
    const normal=funds>=bet?'猜对 '+format(funds+bet)+' 点，猜错 '+format(funds-bet)+' 点'+(funds===bet?'（淘汰）':''):'余额不足，无法普通支持';
    const full=s.selectedIndex>=5||funds<bet?'猜对 '+format(funds+bet*2)+' 点，猜错 0 点（淘汰）':'本轮尚未开放';
    return '<b>普通支持</b>　'+normal+'<br><b>全力支持</b>　'+full+'<br><b>观望</b>　保持 '+format(funds)+' 点';
  });
  tool('team-tool',el=>{
    const chosen=$$('select',el).map(s=>s.selectedOptions[0]);
    const total=chosen.reduce((v,o)=>v+Number(o.value),0);
    const line=chosen.map(o=>'<img alt="" src="'+o.dataset.icon+'">'+o.dataset.attr).join('　');
    return line+'<br><b class="'+(total>7?'bad':'good')+'">'+total+' / 7 星</b>　'+(total>7?'超出 '+(total-7)+' 星，请替换队员。':'星数符合要求。');
  });
  tool('zone-tool',el=>{
    const air=$('#zone').selectedIndex===1,home=$('#home').checked,behind=$('#behind').checked;
    let count=0;
    $$('.gridmap i',el).forEach((item,x)=>{
      const ok=(home?x<6:!air&&x===0)||(air&&x>=8&&x<=10)||(behind&&x===12);
      item.classList.toggle('open',ok);
      if(ok)count++;
    });
    return '<b>可部署 9 × '+count+'</b>　'+[home?'我方 6 列':air?'':'我方出怪列',air?'敌方空降区 3 列':'',behind?'敌方出怪列':''].filter(Boolean).join('、');
  });
  tool('round-tool',()=>{
    const r=number('#wave');
    if(!Number.isInteger(r))return '请输入 1 至 9999 之间的轮次整数。';
    const boss=r>20&&r%5===0;
    const title=({5:'精英集群',10:'领袖讨伐',15:'空降突袭',20:'双领袖'})[r]||(boss?(r%10?'强化领袖':'高级领袖'):r>1&&r%5===1?'休整关':'常规作战');
    let threat=r<=5?60+25*(r-1):r<=10?135+25*(r-6):r===20?500:160+60*Math.floor((r-6)/5)+30*((r-1)%5);
    for(const k of [40,60,80,100])threat+=6*Math.max(0,r-k);
    const base=r<=5?220:r<=30?240+30*Math.floor((r-6)/5):Math.max(0,360-5*(r-30));
    const extra=r>1&&r<=26&&r%5===1?60:0;
    const awards=[];
    if(r%3===0)awards.push('普通强化');
    if(r%5===0)awards.push((r===20?'继续挑战领取':'')+'稀有强化');
    if(r%10===0)awards.push('生命 +1（上限 3）');
    if(r%5===0&&r<30)awards.push('下轮补给 +60');
    return '<b>第 '+r+' 轮 · '+title+'</b>　敌方权重 '+threat+'　补给权重 '+(base+extra)+(extra?'（含关卡奖励 60）':'')+
      (boss?'<br>领袖额外生命 +'+Math.min(100,20+r-25)+'%':'')+(r>=50?'<br>敌方攻击和生命各 +'+(r-49)+'%':'')+
      '<br>过关奖励　'+(awards.join('、')||'本轮无固定强化或关卡补给');
  });
  tool('cost-tool',()=>{
    const t=+$('#tier').value,l=+$('#level').value;
    const price=i=>Math.round(Math.fround((2.5+t)*Math.fround(1+.5*i+Math.fround(Math.fround(Math.fround(.07)*i)*i))));
    let total=0;for(let i=l;i<10;i++)total+=price(i);
    return (l===10?'<b>本阶已满级</b>':'强化至 Lv. '+(l+1)+' 需要 <b>'+price(l)+'</b> 点费用，升至满级还需 <b>'+total+'</b> 点费用。')+'<br>本阶每个兵种觉醒需要 '+(9+3*t)+' 点费用。';
  });
    const doc=document.documentElement;
  const lost=$('#lost');
  const silhouette='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#273139" d="M0 0h100v100H0z"/><path fill="#35414a" d="M0 95 95 0h5v5L5 100H0z"/><path fill="#5a6974" d="M50 12 68 22 65 46 50 57 35 46 32 22ZM30 51 49 65 70 51 88 69 91 99H9L12 69Z"/><path stroke="#7e909c" fill="none" d="M8 20V8h12m60 0h12v12m0 60v12H80"/></svg>');
  function missing(img){
    if(!(img instanceof HTMLImageElement)||!img.src.startsWith('https://media.prts.wiki/'))return;
    img.dataset.retry=img.src;
    img.src=silhouette;
    img.title='PRTS 头像暂时不可用';
    if(lost)lost.hidden=false;
  }
  function retry(){
    if(lost)lost.hidden=true;
    for(const img of $$('img[data-retry]')){
      img.src=img.dataset.retry;delete img.dataset.retry;img.removeAttribute('title');
    }
  }
  if(lost)lost.querySelector('button').onclick=retry;
  document.addEventListener('error',e=>missing(e.target),true);
  window.addEventListener('online',retry);
  for(const img of $$('img'))if(img.complete&&!img.naturalWidth)missing(img);
  const menu=$('#menu'),rail=$('#rail'),shade=$('#shade');
  function drawer(visible){
    rail.classList.toggle('opened',visible);
    menu.setAttribute('aria-expanded',String(visible));
    shade.hidden=!visible;
    doc.classList.toggle('drawer',visible);
    if(visible){toggle(false);closeSearch();}
  }
  menu.onclick=()=>drawer(shade.hidden);
  shade.onclick=()=>drawer(false);
  rail.onclick=e=>{if(e.target.closest('a'))drawer(false)};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!shade.hidden){drawer(false);menu.focus()}
    if(e.key==='/'&&!$('dialog[open]')&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input, select, textarea, [contenteditable]')){
      e.preventDefault();drawer(false);search.focus();search.select();
    }
  });
  search.addEventListener('focus',()=>drawer(false));
  lookup.addEventListener('click',e=>{if(e.target.closest('a'))search.blur()});
  for(const [id,k] of [['theme','dark'],['wide','wide']]){
    const button=$('#'+id);
    function sync(){
      const enabled=doc.classList.contains(k);
      button.setAttribute('aria-pressed',String(enabled));
      button.title=button.ariaLabel=k==='wide'?(enabled?'恢复标准布局':'宽屏阅读'):(enabled?'切换到浅色':'切换到深色');
    }
    sync();
    button.onclick=()=>{
      doc.classList.toggle(k);sync();drawer(false);
      try{localStorage.setItem('terra-'+k,doc.classList.contains(k)?'1':'0')}catch{}
      if(k==='wide')updateToc();
    };
  }
  const tocLinks=$$('#fly a');
  const backTop=$('#backTop');
  function updateToc(){
    backTop.hidden=window.scrollY<360;
    let active=null;
    for(const a of tocLinks){
      const el=document.getElementById(a.hash.substring(1));
      a.parentElement.hidden=!el||el.hidden;
      if(!a.parentElement.hidden&&(!active||el.getBoundingClientRect().top<=115))active=a;
      if(!a.parentElement.hidden&&window.scrollY>0&&window.scrollY+window.innerHeight>=doc.scrollHeight-3)active=a;
    }
    for(const a of tocLinks)a.classList.toggle('current',a===active);
  }
  window.addEventListener('scroll',updateToc,{passive:true});
  window.addEventListener('resize',()=>{if(menu.offsetWidth===0)drawer(false);updateToc()});
  document.addEventListener('catalog-render',updateToc);
  updateToc();

  if(location.hash)showAnchor();
})();
