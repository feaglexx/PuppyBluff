const $=id=>document.getElementById(id), root=$('main'),dialog=$('modal');
const animals=['Mochi','Cookie','Wallaby','Devil'],species=animals;
const names=['Milo','Bean','Luna','Toffee','Coco','Nori','Mango','Oreo','Pudding','Chips'];
let av=cache.get('avatar')??0, nick=cache.get('nick')||animals[av],sound=cache.get('sound')!==false, audio,
    link=null, state=null, selected=[], boost=false, clock=0, busy=false, polling=false, errCount=0,toastTimer, sheet='',joining='',startKey=0;
const base=cloud?location.origin+'/@@VER@@/':location.href.split('#')[0].split('?')[0], file=location.protocol==='file:', prefix='seat-'+base;
const getResume=()=>cache.get(prefix), logo=$('brand').innerHTML;
const esc=t=>String(t??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const art={
 book:'<path d="M12 6C9 3 6 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21M5.5 8L9 9M5.5 12L9 13M15 9L18.5 8M15 13L18.5 12"/>',
 sound:'<path d="M3 9H7L12 4V20L7 15H3Z" fill="#ffdc53"/><path d="M16 8Q20 12 16 16M19 4Q26 12 19 20"/>',
 mute:'<path d="M3 9H7L12 4V20L7 15H3Z"/><path d="M16 9L22 15M22 9L16 15"/>',
 dice:'<g transform="rotate(-15 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1M16 16h.1M12 12h.1M16 8h.1M8 16h.1" stroke-width="3.3"/></g>',
 plus:'<circle cx="12" cy="12" r="9.6" fill="#fff8d9"/><path d="M12 7v10M7 12h10"/>',
 user:'<circle cx="9" cy="7" r="4" fill="white"/><path d="M1 20Q1 13 9 13T17 20Z" fill="white"/><path d="M16 4Q22 7 16 10M18 13Q23 14 23 19H21"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="5" cy="9" rx="2.5" ry="3.7" transform="rotate(-30 5 9)"/><ellipse cx="19" cy="9" rx="2.5" ry="3.7" transform="rotate(30 19 9)"/><ellipse cx="10" cy="5" rx="2.5" ry="3.6"/><ellipse cx="15.5" cy="5" rx="2.4" ry="3.4"/><path d="M6 14Q12 6 18 14C24 21 18 23 15 21Q12 20 9 21C4 23 1 19 6 14"/></g>',
 bone:'<path fill="#fffdf3" d="M6 7C4 0 15 2 12 8L17 13C24 10 25 20 19 18C21 24 10 24 12 17L7 12C0 16-1 6 6 7Z"/>',
 close:'<path d="M6 6l12 12M6 18L18 6"/>',
 pen:'<path d="M4 15L16 3Q21 2 21 8L9 20L3 21Z M13 6L18 11M5 15L9 19"/>',
 crown:'<path d="M4 18L2 6L8 11L12 3L16 11L22 6L20 18Z" fill="#ffde56"/><path d="M5 21H19"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M4 16Q2 16 2 13V6Q2 2 6 2H13Q16 2 16 5"/>',
 back:'<path d="M9 3H4Q2 3 2 5V19Q2 21 4 21H9M9 12H22M17 7L22 12L17 17"/>',
 ok:'<path d="M4 12l5 5L20 6" stroke-width="3.5"/>',
 star:'<path fill="#ffdf56" d="M11 1Q13 10 22 11Q13 13 13 23Q10 13 2 13Q10 10 11 1Z"/>',
 cards:'<g transform="rotate(-14 9 12)"><rect x="3" y="4" width="12" height="17" rx="2" fill="white"/></g><g transform="rotate(11 15 12)"><rect x="9" y="3" width="12" height="17" rx="2" fill="#ffabbc"/><path d="M13 11l4 3"/></g>',
 robot:'<rect x="3" y="7" width="18" height="14" rx="5"/><path d="M12 7V3M10 3h4M8 13v2M16 13v2"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 6V12L16 14"/>'
};
const icon=(k,z=22)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none">${art[k]}</svg>`;
const pet=(a)=>`<span class="pet p${a}" role="img" aria-label="${species[a]}"></span>`;
const btn=(op,label,cls='',dis=false,attr='')=>`<button type="button" class="${cls}" data-op="${op}" ${dis?'disabled':''} ${attr}>${label}</button>`;
const round=(op,sym,label)=>btn(op,icon(sym),'round',false,`aria-label="${label}" title="${label}"`);
const sndBtn=()=>round('sound',sound?'sound':'mute',sound?'关闭音效':'打开音效');
const rulesBtn=()=>btn('rules',icon('book')+'玩法','chip');
const head=(left,center='',right='')=>`<header><div>${left}</div><b>${center}</b><div>${right}${sndBtn()}</div></header>`;
const picture='<img class="puppies" src="data:image/webp;base64,@@PUPPIES@@" alt="Mochi 和 Cookie 在薄荷绿牌桌上互相试探">';
const offline=()=>btn('practice',icon('robot',19)+'单人练习','minor');
const linkCode=code=>base+(cloud?'?room=':'#')+code;
const player=id=>state?.players.find(p=>p.id===id);
const mySeat=()=>player(state.me);
const label=id=>id===state.me?'你':esc(player(id)?.name||'牌友');
const playerName=id=>esc(player(id)?.name||'牌友');
function toast(msg,ms=2450){
  clearTimeout(toastTimer);(dialog.open?dialog:document.body).append($('toast'));$('toast').textContent=msg;$('toast').className='up';
  toastTimer=setTimeout(()=>$('toast').className='',ms)
}
function tone(type='tap'){
  if(!sound)return;
  try{
    audio=audio||new(window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const seq={tap:[466],deal:[420,633],go:[660,880],win:[392,523,659,784,1047],bad:[370,220],card:[570]}[type];
    seq.forEach((f,i)=>{
      const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+.092*i;
      o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.91,t+.12);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.105,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.15);
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.17);
    })
  }catch{}
}
$('decoration').innerHTML=['paw','bone','paw','paw','bone','paw','bone','paw'].map((k,i)=>`<span class="d${i}">${icon(k,65)}</span>`).join('');
function hideSheet(){document.body.append($('toast'));sheet='';dialog.close()}
function popup(kind,title,body){
  document.body.append($('toast'));sheet=kind;
  dialog.innerHTML=`<div class="pop"><div class="popHead"><h2 id="dlgTitle">${title}</h2>${round('close','close','关闭')}</div>${body}</div>`;
  if(!dialog.open)dialog.showModal();
}
function profile(){
  return `<div class="avatars" aria-label="选择角色">${animals.map((name,i)=>btn('avatar',pet(i)+(av===i?'<i>'+icon('ok',15)+'</i>':''),'choice c'+i+(av===i?' picked':''),false,`data-n="${i}" aria-label="${species[i]}" aria-pressed="${av===i}" title="${species[i]}"`)).join('')}</div>
  <div class="nameBox">${icon('pen',19)}<input id="nick" aria-label="我的昵称" placeholder="输入昵称" value="${esc(nick)}" maxlength="8" autocomplete="off" enterkeyhint="done">${round('dice','dice','随机昵称')}</div>`;
}
function home(){
  document.body.className='landing';
  const query=cloud?new URLSearchParams(location.search).get('room'):'';
  joining=/^\d{6}$/.test(query)?query:/^#\d{6}$/.test(location.hash)?location.hash.slice(1):'';
  const info=getResume();
  root.innerHTML=head(rulesBtn(),'',lan?'<span class="network">同网联机</span>':'')+
    `<div class="home"><div class="cover"><h1>${logo}</h1>
    <div class="sub"><span></span>2–4 人 · 好友吹牛局<span></span></div>
    ${picture}</div><div class="controls"><div id="profile">${profile()}</div>
    ${joining?btn('enter',icon('user')+'加入房间 '+joining,'btn mint wide')+btn('cancelInvite','返回首页','minor'):
    `<div class="actions">${btn('create',icon('plus',24)+'创建房间','btn yellow')}${btn('join',icon('user',24)+'加入房间','btn mint')}</div>
    <div class="minorRow">${offline()}${info?btn('resume',icon('time',18)+'继续 '+esc(info.code),'minor'):''}</div>`}
    </div><span class="version">@@VER@@</span></div>`;
}
function ruleSheet(){
  popup('rules','怎么玩？ · @@VER@@',`${!state?btn('demo',icon('paw',18)+'试摇签筒','chip demoBtn'):''}<div class="rules">
    <div class="showcards">${['A','K','Q','*'].map(c=>card(c)).join('')}</div>
    <p><b>发牌</b>　A、K、Q 各 6 张，另有 2 张 JOKER，可代替任意目标牌。每轮每人拿 5 张，随机指定 A、K 或 Q 为目标。</p>
    <p><b>吹牛</b>　轮到你时，暗出 1–3 张。所有牌都按目标牌报数，真假可以混着出。轮到下家后，只有刚出的这手牌能被质疑。</p>
    <p><b>质疑</b>　你可以不出牌，改为翻开上家刚打的牌。有一张不符，上家就输。全是目标牌或 JOKER，质疑的人就输。出完手牌可暂时跳过。只剩你有牌时，必须质疑。</p>
    <p><b>抽签</b>　每人有 6 根签，其中 1 根是厄运签。输家抽签，抽中厄运签就出局，平安签用过不放回。每次质疑后重新发牌，最后留下的人获胜。</p>
    <p><b>可选加倍</b>　房主开启后，每人每局可用一次。如果这手被质疑，输家连抽两次，抽中厄运就停。</p>
    <p class="muted">每回合 55 秒，超时由电脑代打一手。${cloud?'扫码或点邀请链接即可入座。连续 15 分钟无人操作，房间会自动关闭。':lan?'同一 Wi-Fi 下游戏，请保持电脑运行。':'联机时房主需保持页面在前台。'} 刷新后可用原浏览器恢复座位。</p>
    </div>${btn('close','懂了！','btn yellow wide')}`)
}
function joinSheet(){
  popup('join','加入房间',`<p class="muted">输入房主分享的 6 位房间号</p><input class="digits" id="code" type="text" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000" aria-label="房间号">${btn('enter','加入牌局','btn mint wide')}`);
  $('code').focus()
}
function shareSheet(){
  const c=state.code,url=linkCode(c);
  popup('invite','邀请好友',`<div class="share"><strong>${c}</strong>
    ${file?'<p>请好友用浏览器打开同一份游戏文件，点「加入房间」并输入上方房间号。</p>':qr(url)+'<p>'+(lan?'连接同一 Wi-Fi，扫码入座':'用手机相机扫码，直接入座')+'</p>'}
    ${file?'':btn('share','分享链接','btn mint wide')}
    <div class="minorRow">${file?'':btn('copyLink',icon('copy',18)+'复制链接','minor')}${btn('copy','复制房间号','minor')}</div></div>`)
}
function scan(){
  document.body.className='landing';
  root.innerHTML=head(rulesBtn())+`<div class="scan">${logo}<h2>手机扫码开玩 · @@VER@@</h2>${qr(base)}
  <p>手机和电脑连同一个 Wi-Fi<br>第一位玩家创建房间，再邀请其他人</p>
  <code>${esc(base)}</code><p class="muted">游戏期间请保持电脑唤醒，启动窗口不要关闭。</p>
  ${btn('cancelInvite','在这台设备上玩','btn yellow')}</div>`;
}
function lobby(){
  const s=state,admin=s.host===s.me,notFull=s.players.length<4;
  const cells=Array.from({length:4},(_,i)=>{
    let p=s.players[i];
    if(!p)return btn('invite',icon('plus',31)+'<span>邀请好友</span>','vacant');
    return `<div class="seat seat${p.av}">${admin&&p.id!==s.me?btn('remove',icon('close',18),'kick',false,'data-n="'+p.id+'" aria-label="移除玩家"'):''}
    ${pet(p.av)}<strong>${esc(p.name)}</strong><small>${p.id===s.host?icon('crown',16)+'房主':p.bot?'电脑':p.away?'暂离':'已就位'}${p.id===s.me?' · 我':''}</small></div>`
  }).join('');
  return `<div class="lobby"><div class="roomTitle"><h1>等牌友入座</h1><b>${s.players.length} / 4</b></div>
  ${cloud&&notFull?`<div class="pass">
    ${btn('invite',qr(linkCode(s.code)),'passQR',false,'aria-label="放大邀请二维码"')}
    <div class="passInfo"><span>扫码入座</span>${btn('copy','<strong>'+s.code+'</strong>'+icon('copy',17),'codeNum',false,'aria-label="复制房间号 '+s.code+'"')}${btn('copyLink','复制邀请链接','passCopy')}</div></div>`:btn('copy','房间号 <strong>'+s.code+'</strong>'+icon('copy',18),'roomCode') }
  <div class="grid">${cells}</div>
  <div class="options">${btn('double','<span class="switch '+(s.double?'on':'')+'"></span>加倍玩法','toggle',!admin,'aria-pressed="'+s.double+'"')}${admin&&notFull?btn('bot',icon('robot',19)+'加电脑','minor'):''}</div>
  <div class="actions">${btn(cloud?'share':'invite',icon('user',21)+(cloud?'分享房间':'邀请好友'),'btn mint',!notFull)}${btn('start',admin?'开始游戏':'等房主开局','btn yellow',!admin||s.players.length<2)}</div>
  <p class="muted">${cloud?(notFull?'用各自的手机流量就能玩，点二维码可放大。':'满员啦，准备开局！'):s.players.length===1?'再来 1 位就能开局，可加电脑陪玩。':lan?'同一 Wi-Fi 下，扫码就能加入。':'请房主保持网页在前台，避免断线。'}</p>
  ${!admin&&(lan||cloud)&&player(s.host).away?btn('take','接任房主','minor'):''}</div>`;
}
function card(c,extra=''){
  if(c==='*')return `<span class="card faceJ ${extra}"><small>★</small><strong>JOKER</strong><em>★</em></span>`;
  const t=c;
  return `<span class="card face${c} ${extra}"><small>${t}</small><strong>${t}</strong><em>${c==='A'?'♠':c==='K'?'♥':'♣'}</em></span>`
}
function renderRival(p){
  let msg=p.left?'离开':p.out?'已出局':p.away?'暂离':p.n+' 张';
  return `<div class="rival ${p.out?'out':''} ${state.turn===p.id?'active':''}">
    <div class="portrait seat${p.av}">${pet(p.av)}${state.turn===p.id?'<i>出牌中</i>':''}</div>
    <b>${esc(p.name)}</b><small>${msg}${p.out?'':' · 1/'+(6-p.safe)}</small></div>`;
}
function board(){
  let s=state,me=mySeat(),mine=s.turn===me.id,last=s.last,playable=mine&&!s.forced;
  let rivals=s.players.filter(p=>p.id!==me.id);
  rivals.sort((a,b)=>(a.id-me.id+1000)%1000-(b.id-me.id+1000)%1000);
  const caption=me.out?'你已出局，观战中':mine?s.forced?'只剩你有手牌，必须质疑':last?'轮到你了，出牌或质疑':'你先出，选 1–3 张牌':!me.n?'你已出完，等待本轮结束':'轮到 '+label(s.turn)+' 出牌';
  const backs=last?Array.from({length:last.n},()=>'<span class="back">'+icon('bone',32)+'</span>').join(''):'';
  return `<div class="board">
  <div class="rivals">${rivals.map(renderRival).join('')}</div>
  <div class="felt"><div class="target">目标牌 <b>${s.face}</b></div>
  ${last?`<div class="pile">${backs}</div><div class="claim">${label(last.id)} 说「${last.n} 张 ${s.face}」${last.seal?' ×2':''}</div>`:
    `<div class="first">${icon('paw',44)}<b>${label(s.turn)} 先出</b></div>`}</div>
  <div class="turn ${mine?'myturn':''}"><b>${caption}</b><span>${icon('time',17)}<span class="clock"></span></span></div>
  <div class="myInfo">${pet(me.av)}<b>${esc(me.name)}</b><small>${me.out?'已出局':'厄运概率 1/'+(6-me.safe)}</small>
  ${s.double&&!me.out?btn('boost',me.seal?(boost?'已加倍':'加倍'):'已用完','tag '+(boost?'pink':''),!playable||!me.seal):''}</div>
  <div class="hand" id="hand">${s.hand.map((c,i)=>btn('select',card(c),'held '+(selected.includes(i)?'selected':''),!playable,`data-n="${i}" aria-label="第 ${i+1} 张，${c==='*'?'JOKER':c}" aria-pressed="${selected.includes(i)}"`)).join('')||'<p class="muted">本轮没有手牌</p>'}</div>
  <div class="actions">${btn('check','质疑！','btn pink',!mine||!last)}${btn('play',selected.length?'出 '+selected.length+' 张 '+s.face:'出牌','btn yellow',!playable||!selected.length)}</div>
  </div>`
}
function outcome(){
  const s=state,r=s.result,over=s.phase==='end',victor=player(s.winner);
  let title=over?(s.winner===s.me?'你赢啦！':label(s.winner)+' 获胜！'):(r.lie?'抓到啦！':'说的是真话！');
  const star=over?victor:player(r.lie?r.acc:r.prev);
  return `<div class="outcome"><div class="cheer">${icon('star',38)}${pet(star?.av??0)}${icon('star',33)}</div>
    <h1>${title}</h1>
    ${r?`<p>${label(r.acc)} 质疑${r.lie?'成功':'失败'} · 目标牌 <b>${s.face}</b></p>
    <div class="reveal">${r.cards.map(c=>card(c,c!==s.face&&c!=='*'?'wrong':'')).join('')}</div>
    <p>${label(r.prev)} 出了 ${r.cards.length} 张牌</p><div class="ticket ${r.out?'danger':'fine'}">
    <b>${label(r.loser)} ${r.out?'抽中厄运签，出局':'抽到平安签！'}</b>
    <div class="bones">${Array.from({length:6},(_,i)=>`<span class="${i<r.before?'used':i<r.before+r.draws?(r.out&&i===r.before+r.draws-1?'boom':'good'):''}">${r.out&&i===r.before+r.draws-1?'×':icon('bone',23)}</span>`).join('')}</div>
    <small>${r.out?'剩余 '+s.players.filter(p=>!p.out).length+' 位玩家':'下次抽中厄运签的概率为 1/'+(6-player(r.loser).safe)}</small></div>`:'<p>其他牌友离开了牌桌。</p>'}
    ${over?(link.info.mode==='solo'?btn('again','再来一局','btn yellow wide'):
      btn('reset',s.me===s.host?'返回房间，再来一局':'等待房主再开一局','btn yellow wide',s.me!==s.host))+
      btn('leaveNow','退出房间','minor')+(!adminHere()&&(lan||cloud)&&player(s.host).away?btn('take','接任房主','minor'):''):
      btn('next','下一轮（<span class="clock"></span>）','btn yellow wide')}</div>`;
}
function adminHere(){return state.me===state.host}
function render(){
  const s=state;
  if(!s){home();return}
  document.body.className='gaming phase-'+s.phase+(cloud?' online':'');
  const wait=s.phase==='lobby',solo=link.info.mode==='solo',drawing=!!(stageId&&s.result);
  root.innerHTML=head(round('exit','back','退出房间')+(wait||drawing?'':round('log','cards','牌局记录')),wait?'':(solo?'练习 · ':'')+'第 '+s.round+' 轮',round('rules','book','玩法'))+
    (wait?lobby():s.phase==='play'?board():drawing?drawPanel(s.result,player(s.result.loser)):outcome());
  if(drawing)playDraw(s.result);
  tick();
}
function tick(){for(let c of document.querySelectorAll('.clock'))c.textContent=Math.max(0,Math.ceil((clock-Date.now())/1000))+'秒'}
function accept(v){
  if(!v||v.bye||!link)return;
  if(state&&v.rev<state.rev)return;
  const old=state;clock=Date.now()+v.leftMs;errCount=0;
  const changed=!old||v.rev!==old.rev||v.players.some((p,i)=>old.players[i]?.away!==p.away);
  unchanged=changed?0:unchanged+1;
  state=v;
  if(!v.result)stageId='';
  if(!changed)return;
  if(v.result&&v.drawLeft>0&&(!old||!old.result||old.round!==v.round)){
    stageId=v.code+':'+v.round;
    drawOrigin=Date.now()+v.drawLeft-(leadIn+perDraw*v.result.draws+260);
    if(sheet&&!['exit'].includes(sheet))hideSheet();
  }else if(stageId&&old?.rev===v.rev)return;
  if(!old||old.rev!==v.rev){
    if(!old||v.round!==old.round||v.turn!==old.turn){selected=[];boost=false}
    if(['remove','log'].includes(sheet)&&old?.phase!==v.phase||sheet==='invite'&&(v.phase!=='lobby'||v.players.length===4))hideSheet();
    if(old&&v.phase==='end'&&!v.result)tone(v.winner===v.me?'win':'bad');
    else if(old&&v.result)tone('deal');
    else if(v.turn===v.me)tone('go');
    else if(old&&v.phase==='play')tone('deal');
  }
  render()
}
function clearHash(){try{history.replaceState({},'',cloud?'/@@VER@@/':location.pathname+location.search)}catch{location.hash=''}}
function stop(forget=true){
  clearTimeout(pollTimer);unchanged=0;
  startKey++;const info=link?.info;
  if(forget&&info){
    if(getResume()?.key===info.key)cache.set(prefix,null);
    cache.set('table-'+info.code+'-'+info.key,null);
  }
  link?.close();link=null;state=null;stageId='';selected=[];boost=false;busy=false;polling=false;errCount=0;
  hideSheet();clearHash();home()
}
function networkError(e){
  const t=e.message||'';
  if(/fetch|Load failed|NetworkError|abort|cancel/i.test(t))return '网络中断了，请检查连接';
  return t.slice(0,70)||'连接失败，请重试'
}
const isClosed=e=>/失效|解散|不存在|已关闭|游戏已更新/.test(e.message);
async function sync(){
  if(!state||!link||busy||polling||document.hidden)return;
  clearTimeout(pollTimer);
  if(link.info.mode==='cloud' && retryAt.turn>Date.now()){planPoll();return}
  const conn=link;polling=true;
  try{const v=await conn.send({op:'sync'});if(link===conn)accept(v)}
  catch(e){
    if(link!==conn)return;
    if(isClosed(e)){stop();toast(networkError(e));return}
    if(++errCount%3===1)toast(retryAt.turn>Date.now()?networkError(e):'连接中断，正在重连…')
  }finally{if(conn===link){polling=false;planPoll()}}
}
async function enter(type,code){
  if(busy)return;
  if(type==='join'&&!/^\d{6}$/.test(code||'')){toast('请输入 6 位房间号');return}
  const old=getResume();
  if(type==='resume'&&!old){home();return}
  nick=($('nick')?.value||'').trim()||animals[av];cache.set('nick',nick);
  const returning=type==='resume'||type==='join'&&old&&old.code===code;
  const mode=type==='practice'?'solo':lan?'lan':cloud?'cloud':type==='join'?'guest':'host';
  const info=returning?old:{code:code||genCode(),key:token(),mode};
  const conn=transport(info),attempt=++startKey;
  link=conn;busy=true;
  popup('connecting',type==='practice'?'准备练习局':'正在入座…',`<div class="connect">${pet(av)}<p>${info.mode==='lan'?'正在连接牌桌':info.mode==='solo'?'正在洗牌':'正在连接好友牌桌'}</p></div>`);
  try{
    let v=await conn.send({op:returning?'sync':type==='join'?'join':'create',name:nick,av});
    if(type==='practice'){
      v=await conn.send({op:'bot',rev:v.rev});
      v=await conn.send({op:'start',rev:v.rev});
    }
    if(attempt!==startKey)return;
    const assigned=v.players.find(p=>p.id===v.me);
    cache.set(prefix,info);clearHash();hideSheet();accept(v);
    if(type==='join'&&assigned&&assigned.av!==av)toast('这个角色已入座，已换为 '+animals[assigned.av])
  }catch(e){
    if(attempt!==startKey)return;
    conn.close();link=null;hideSheet();
    if(returning&&isClosed(e))cache.set(prefix,null);
    home();toast(networkError(e),4200)
  }finally{if(attempt===startKey){busy=false;planPoll()}}
}
async function act(op,fields={}){
  if(!state||!link||busy)return;
  const conn=link;busy=true;let refresh=false;
  clearTimeout(pollTimer);
  try{
    const v=await conn.send({op,rev:state.rev,...fields});
    if(link!==conn)return;
    if(v.bye){stop();return}
    accept(v)
  }catch(e){
    if(link===conn){
      if(op==='leave'||isClosed(e))stop();
      if(op!=='leave')toast(networkError(e));
      refresh=true;
    }
  }finally{if(link===conn){busy=false;if(refresh)sync();else planPoll()}}
}
async function copy(value){
  try{await navigator.clipboard.writeText(value);toast('已复制')}
  catch{
    const t=document.createElement('textarea');t.value=value;(dialog.open?dialog:document.body).append(t);t.select();t.setSelectionRange(0,t.value.length);
    let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();
    if(ok)toast('已复制');else prompt('长按复制',value);
  }
}
function cancel(){
  if(sheet==='connecting'){startKey++;link?.close();link=null;busy=false}
  hideSheet()
}
dialog.addEventListener('cancel',e=>{e.preventDefault();cancel()});
dialog.addEventListener('click',e=>{if(e.target===dialog)cancel()});
document.addEventListener('input',e=>{
  if(e.target.id==='code')e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);
  if(e.target.id==='nick'){nick=e.target.value;cache.set('nick',nick)}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){
    if(e.target.id==='code')enter('join',$('code').value);
    if(e.target.id==='nick')e.target.blur()
  }
});
document.addEventListener('click',async e=>{
  const el=e.target.closest('[data-op]');if(!el||el.disabled)return;
  const op=el.dataset.op,n=Number(el.dataset.n);
  if(op!=='sound')tone(op==='select'?'card':'tap');
  switch(op){
    case 'sound':sound=!sound;cache.set('sound',sound);tone();el.outerHTML=sndBtn();toast(sound?'音效已开启':'音效已关闭');break;
    case 'close':cancel();break;
    case 'avatar':{
      if(!nick.trim()||animals.includes(nick))nick=animals[n];av=n;
      cache.set('avatar',av);cache.set('nick',nick);$('profile').innerHTML=profile();toast(species[av],1250);break}
    case 'dice':{const opts=names.filter(x=>x!==nick);nick=opts[Math.floor(Math.random()*opts.length)];$('nick').value=nick;cache.set('nick',nick);break}
    case 'rules':ruleSheet();dialog.scrollTop=0;break;
    case 'demo':demoCup();break;
    case 'join':joinSheet();break;
    case 'enter':enter('join',$('code')?.value||joining);break;
    case 'cancelInvite':clearHash();home();break;
    case 'create':case 'practice':case 'resume':enter(op);break;
    case 'invite':shareSheet();break;
    case 'share':{
      const url=linkCode(state.code);
      if(navigator.share){try{await navigator.share({title:'汪汪酒馆',text:'来玩吹牛牌！房间号 '+state.code,url})}catch(err){if(err.name!=='AbortError')copy(url)}}else copy(url);break}
    case 'copyLink':copy(linkCode(state.code));break;
    case 'copy':copy(state.code);break;
    case 'remove':popup('remove','移除牌友？',`<p>将 ${playerName(n)} 移出这个房间。</p>${btn('kick','确定移除','btn pink wide',false,'data-n="'+n+'"')}`);break;
    case 'kick':hideSheet();act('remove',{id:n});break;
    case 'start':case 'bot':case 'double':case 'next':case 'reset':case 'check':case 'take':act(op);break;
    case 'again':stop();enter('practice');break;
    case 'select':{
      if(busy)return;
      if(selected.includes(n))selected=selected.filter(i=>i!==n);
      else if(selected.length<3)selected.push(n);else {toast('每次最多出 3 张');return}
      el.classList.toggle('selected',selected.includes(n));el.setAttribute('aria-pressed',selected.includes(n));
      const play=document.querySelector('[data-op="play"]');play.disabled=!selected.length;play.textContent=selected.length?'出 '+selected.length+' 张 '+state.face:'出牌';break}
    case 'boost':boost=!boost;el.textContent=boost?'已加倍':'加倍';el.classList.toggle('pink',boost);break;
    case 'play':act('play',{cards:selected.slice(),seal:boost});break;
    case 'exit':popup('exit','退出牌桌？',`<p>${link.info.mode==='host'?'房主退出后，这个房间会关闭。':state.phase==='lobby'?'你的座位会空出来。':'退出后将放弃本局。'}</p>${btn('leaveNow','确认退出','btn pink wide')}${btn('close','继续游戏','minor')}`);break;
    case 'leaveNow':hideSheet();act('leave');break;
    case 'log':popup('log','牌局记录',`<div class="events">${state.log.map(m=>'<p>'+esc(m)+'</p>').join('')}</div>`);break;
  }
});
setInterval(tick,250);
document.addEventListener('visibilitychange',resumePolling);
window.addEventListener('pageshow',resumePolling);
window.addEventListener('online',resumePolling);
if(lan&&location.hash==='#scan')scan();
else{home();const last=getResume();if(last&&!joining&&performance.getEntriesByType?.('navigation')?.[0]?.type==='reload')enter('resume')}
