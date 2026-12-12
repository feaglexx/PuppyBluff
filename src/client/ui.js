const $=id=>document.getElementById(id), root=$('main'),dialog=$('modal');
const animals=['Mochi','Cookie','Wallaby','Devil'],species=animals;
const names=['Milo','Bean','Luna','Toffee','Coco','Nori','Mango','Oreo','Pudding','Chips'];
let av=cache.get('avatar')??0, nick=cache.get('nick')||animals[av],sound=cache.get('sound')!==false, audio,
    link=null, state=null, selected=[], boost=false, clock=0, busy=false, polling=false, errCount=0,toastTimer, sheet='',joining='',startKey=0;
const base=cloud?location.origin+'/@@VER@@/':location.href.split('#')[0].split('?')[0], file=location.protocol==='file:', prefix='seat-'+base;
const getResume=()=>cache.get(prefix), logo=()=>$(tr('brand','brandEn')).innerHTML;
const esc=t=>String(t??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const art={
 globe:'<circle cx="12" cy="12" r="10" fill="#fff5bf"/><ellipse cx="12" cy="12" rx="4.2" ry="10"/><path d="M2 12H22"/>',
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
const sndBtn=()=>round('sound',sound?'sound':'mute',sound?tr('关闭音效','Mute sound'):tr('打开音效','Unmute sound'));
const rulesTitle=()=>tr('玩法','Rules');
const rulesBtn=()=>btn('rules',icon('book')+rulesTitle(),'chip');
function languageBtn(){
  const action=tr('Switch to English','切换到中文');
  return btn('language',icon('globe',18)+tr('EN','中文'),'chip language',false,
    `lang="${tr('en','zh-CN')}" aria-label="${action}" title="${action}"`);
}
const head=(left,center='',right='')=>`<header><div>${left}</div><b>${center}</b><div>${right}${languageBtn()}${sndBtn()}</div></header>`;
const picture=()=>`<img class="puppies" src="data:image/webp;base64,@@PUPPIES@@" alt="${tr('Mochi 和 Cookie 在薄荷绿牌桌上互相试探','Mochi and Cookie playing cards at a mint-green table')}">`;
const offline=()=>btn('practice',icon('robot',19)+tr('单人练习','Practice'),'minor');
const linkCode=code=>base+(cloud?'?room=':'#')+code;
const player=id=>state?.players.find(p=>p.id===id);
const mySeat=()=>player(state.me);
const playerName=id=>esc(player(id)?.name||tr('牌友','Player'));
const label=id=>id===state.me?tr('你','You'):playerName(id);
function switchLanguage(){
  language=tr('en','zh-CN');
  try{localStorage.setItem(languageKey,language)}catch{}
  applyLanguage();
  clearTimeout(toastTimer);$('toast').className='';
  if(state)render();
  else if(lan&&location.hash==='#scan')scan();
  else home();
  document.querySelector('[data-op="language"]')?.focus({preventScroll:true});
}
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
  dialog.innerHTML=`<div class="pop"><div class="popHead"><h2 id="dlgTitle">${title}</h2>${round('close','close',tr('关闭','Close'))}</div>${body}</div>`;
  if(!dialog.open)dialog.showModal();
}
function profile(){
  return `<div class="avatars" aria-label="${tr('选择角色','Choose a character')}">${animals.map((name,i)=>btn('avatar',pet(i)+(av===i?'<i>'+icon('ok',15)+'</i>':''),'choice c'+i+(av===i?' picked':''),false,`data-n="${i}" aria-label="${species[i]}" aria-pressed="${av===i}" title="${species[i]}"`)).join('')}</div>
  <div class="nameBox">${icon('pen',19)}<input id="nick" aria-label="${tr('我的昵称','Nickname')}" placeholder="${tr('输入昵称','Enter a nickname')}" value="${esc(nick)}" maxlength="8" autocomplete="off" enterkeyhint="done">${round('dice','dice',tr('随机昵称','Random nickname'))}</div>`;
}
function home(){
  document.body.className='landing';
  const query=cloud?new URLSearchParams(location.search).get('room'):'';
  joining=/^\d{6}$/.test(query)?query:/^#\d{6}$/.test(location.hash)?location.hash.slice(1):'';
  const info=getResume();
  root.innerHTML=head(rulesBtn(),'',lan?'<span class="network">'+tr('同网联机','LAN')+'</span>':'')+
    `<div class="home"><div class="cover"><h1>${logo()}</h1>
    <div class="sub"><span></span>${tr('2–4 人 · 好友吹牛局','Bluffing for 2–4 players')}<span></span></div>
    ${picture()}</div><div class="controls"><div id="profile">${profile()}</div>
    ${joining?btn('enter',icon('user')+tr('加入房间 ','Join room ')+joining,'btn mint wide')+btn('cancelInvite',tr('返回首页','Back home'),'minor'):
    `<div class="actions">${btn('create',icon('plus',24)+tr('创建房间','Create room'),'btn yellow')}${btn('join',icon('user',24)+tr('加入房间','Join room'),'btn mint')}</div>
    <div class="minorRow">${offline()}${info?btn('resume',icon('time',18)+tr('继续 ','Resume ')+esc(info.code),'minor'):''}</div>`}
    </div><span class="version">@@VER@@</span></div>`;
}
function ruleSheet(){
  const rules=[
    [tr('发牌','Deal'),tr('A、K、Q 各 6 张，另有 2 张 JOKER，可代替任意目标牌。每轮每人拿 5 张，随机指定 A、K 或 Q 为目标。','The deck has six aces, six kings, six queens and two wild JOKERs. Each round you get five cards. The game picks A, K or Q as the target.')],
    [tr('吹牛','Bluff'),tr('轮到你时，暗出 1–3 张。所有牌都按目标牌报数，真假可以混着出。轮到下家后，只有刚出的这手牌能被质疑。','Play 1–3 cards face down. You always claim they match the target, even if some or all of them don’t. Only the next player can call your bluff.')],
    [tr('质疑','Call a bluff'),tr('你可以不出牌，改为翻开上家刚打的牌。有一张不符，上家就输。全是目标牌或 JOKER，质疑的人就输。出完手牌可暂时跳过。只剩你有牌时，必须质疑。','Instead of playing, reveal the previous play. If any card misses the target, the last player loses. If all match or are JOKERs, you lose. Players with empty hands sit out until the next deal. If only you have cards left, you must call the bluff.')],
    [tr('抽签','Draw a stick'),tr('每人有 6 根签，其中 1 根是厄运签。输家抽签，抽中厄运签就出局，平安签用过不放回。每次质疑后重新发牌，最后留下的人获胜。','Each player has six sticks. Five are safe and one knocks you out. The loser draws a stick and discards it. After each challenge, everyone still in gets a new hand. Last player standing wins!')],
    [tr('可选加倍','Double draw'),tr('房主开启后，每人每局可用一次。如果这手被质疑，输家连抽两次，抽中厄运就停。','If the host enables it, you can double one play per game. If challenged, the loser draws twice unless the first stick knocks them out.')]
  ];
  const help=cloud?tr('扫码或点邀请链接即可入座。连续 15 分钟无人操作，房间会自动关闭。','Join by QR code or invite link. Rooms close after 15 minutes of inactivity.'):
    lan?tr('同一 Wi-Fi 下游戏，请保持电脑运行。','Use the same Wi-Fi and keep the computer awake.'):tr('联机时房主需保持页面在前台。','The host must keep the game in the foreground.');
  popup('rules',tr('怎么玩？','How to play')+' · @@VER@@',`${!state?btn('demo',icon('paw',18)+tr('试摇签筒','Try a draw'),'chip demoBtn'):''}<div class="rules">
    <div class="showcards">${['A','K','Q','*'].map(c=>card(c)).join('')}</div>
    ${rules.map(([title,text])=>`<p><b>${title}</b> ${text}</p>`).join('')}
    <p class="muted">${tr('每回合 55 秒，超时由电脑代打一手。','Each turn lasts 55 seconds. A bot takes your turn if time runs out. ')}${help} ${tr('刷新后可用原浏览器恢复座位。','Refresh in the same browser to get your seat back.')}</p>
    </div>${btn('close',tr('懂了！','Got it!'),'btn yellow wide')}`)
}
function joinSheet(){
  popup('join',tr('加入房间','Join room'),`<p class="muted">${tr('输入房主分享的 6 位房间号','Enter the 6-digit code from your host.')}</p><input class="digits" id="code" type="text" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000" aria-label="${tr('房间号','Room code')}">${btn('enter',tr('加入牌局','Join game'),'btn mint wide')}`);
  $('code').focus()
}
function shareSheet(){
  const c=state.code,url=linkCode(c);
  const hint=file?tr('请好友用浏览器打开同一份游戏文件，点「加入房间」并输入上方房间号。','Ask friends to open the same game file in a browser, tap “Join room” and enter the code above.'):
    lan?tr('连接同一 Wi-Fi，扫码入座','Join the same Wi-Fi and scan to play.'):tr('用手机相机扫码，直接入座','Scan with your phone camera to join.');
  popup('invite',tr('邀请好友','Invite friends'),`<div class="share"><strong>${c}</strong>
    ${file?'':qr(url)}<p>${hint}</p>
    ${file?'':btn('share',tr('分享链接','Share link'),'btn mint wide')}
    <div class="minorRow">${file?'':btn('copyLink',icon('copy',18)+tr('复制链接','Copy link'),'minor')}${btn('copy',tr('复制房间号','Copy code'),'minor')}</div></div>`)
}
function scan(){
  document.body.className='landing';
  root.innerHTML=head(rulesBtn())+`<div class="scan">${logo()}<h2>${tr('手机扫码开玩','Scan to play')} · @@VER@@</h2>${qr(base)}
  <p>${tr('手机和电脑连同一个 Wi-Fi<br>第一位玩家创建房间，再邀请其他人','Connect phones and computer to the same Wi-Fi.<br>One player creates a room and invites the others.')}</p>
  <code>${esc(base)}</code><p class="muted">${tr('游戏期间请保持电脑唤醒，启动窗口不要关闭。','Keep the computer awake and the launcher open while playing.')}</p>
  ${btn('cancelInvite',tr('在这台设备上玩','Play on this device'),'btn yellow')}</div>`;
}
function lobby(){
  const s=state,admin=s.host===s.me,notFull=s.players.length<4;
  const cells=Array.from({length:4},(_,i)=>{
    let p=s.players[i];
    if(!p)return btn('invite',icon('plus',31)+'<span>'+tr('邀请好友','Invite')+'</span>','vacant');
    const role=p.id===s.host?icon('crown',16)+tr('房主','Host'):p.bot?tr('电脑','Bot'):p.away?tr('暂离','Away'):tr('已就位','Ready');
    return `<div class="seat seat${p.av}">${admin&&p.id!==s.me?btn('remove',icon('close',18),'kick',false,`data-n="${p.id}" aria-label="${tr('移除玩家','Remove player')} ${esc(p.name)}"`):''}
    ${pet(p.av)}<strong>${esc(p.name)}</strong><small>${role}${p.id===s.me?tr(' · 我',' · You'):''}</small></div>`
  }).join('');
  const hint=cloud?(notFull?tr('用各自的手机流量就能玩，点二维码可放大。','Mobile data works too. Tap the QR code to enlarge it.'):tr('满员啦，准备开局！','Full house! Ready to play?')):
    s.players.length===1?tr('再来 1 位就能开局，可加电脑陪玩。','Invite one more player or add a bot to start.'):
    lan?tr('同一 Wi-Fi 下，扫码就能加入。','Scan to join on the same Wi-Fi.'):tr('请房主保持网页在前台，避免断线。','The host should keep the game in the foreground.');
  return `<div class="lobby"><div class="roomTitle"><h1>${tr('等牌友入座','Waiting room')}</h1><b>${s.players.length} / 4</b></div>
  ${cloud&&notFull?`<div class="pass">
    ${btn('invite',qr(linkCode(s.code)),'passQR',false,`aria-label="${tr('放大邀请二维码','Enlarge invite QR code')}"`)}
    <div class="passInfo"><span>${tr('扫码入座','Scan to join')}</span>${btn('copy','<strong>'+s.code+'</strong>'+icon('copy',17),'codeNum',false,`aria-label="${tr('复制房间号 ','Copy room code ')}${s.code}"`)}${btn('copyLink',tr('复制邀请链接','Copy link'),'passCopy')}</div></div>`:btn('copy',tr('房间号 ','Room ')+'<strong>'+s.code+'</strong>'+icon('copy',18),'roomCode') }
  <div class="grid">${cells}</div>
  <div class="options">${btn('double','<span class="switch '+(s.double?'on':'')+'"></span>'+tr('加倍玩法','Double draw'),'toggle',!admin,'aria-pressed="'+s.double+'"')}${admin&&notFull?btn('bot',icon('robot',19)+tr('加电脑','Add bot'),'minor'):''}</div>
  <div class="actions">${btn(cloud?'share':'invite',icon('user',21)+(cloud?tr('分享房间','Share room'):tr('邀请好友','Invite')),'btn mint',!notFull)}${btn('start',admin?tr('开始游戏','Start game'):tr('等房主开局','Waiting…'),'btn yellow',!admin||s.players.length<2)}</div>
  <p class="muted">${hint}</p>
  ${!admin&&(lan||cloud)&&player(s.host).away?btn('take',tr('接任房主','Become host'),'minor'):''}</div>`;
}
function card(c,extra=''){
  if(c==='*')return `<span class="card faceJ ${extra}"><small>★</small><strong>JOKER</strong><em>★</em></span>`;
  const t=c;
  return `<span class="card face${c} ${extra}"><small>${t}</small><strong>${t}</strong><em>${c==='A'?'♠':c==='K'?'♥':'♣'}</em></span>`
}
function renderRival(p){
  const msg=p.left?tr('离开','Left'):p.out?tr('已出局','Out'):p.away?tr('暂离','Away'):cardCount(p.n);
  return `<div class="rival ${p.out?'out':''} ${state.turn===p.id?'active':''}">
    <div class="portrait seat${p.av}">${pet(p.av)}${state.turn===p.id?'<i>'+tr('出牌中','Playing')+'</i>':''}</div>
    <b>${esc(p.name)}</b><small>${msg}${p.out?'':' · 1/'+(6-p.safe)}</small></div>`;
}
function turnHint(s,me){
  if(me.out)return tr('你已出局，观战中','You’re out. Spectating…');
  if(s.turn!==me.id)return !me.n?tr('你已出完，等待本轮结束','Hand empty. Waiting for the deal…'):tr('轮到 '+label(s.turn)+' 出牌',label(s.turn)+'’s turn');
  if(s.forced)return tr('只剩你有手牌，必须质疑','Only you have cards. Call the bluff!');
  return s.last?tr('轮到你了，出牌或质疑','Your turn. Play or call the bluff.'):tr('你先出，选 1–3 张牌','You go first. Pick 1–3 cards.');
}
function board(){
  let s=state,me=mySeat(),mine=s.turn===me.id,last=s.last,playable=mine&&!s.forced;
  let rivals=s.players.filter(p=>p.id!==me.id);
  rivals.sort((a,b)=>(a.id-me.id+1000)%1000-(b.id-me.id+1000)%1000);
  const backs=last?Array.from({length:last.n},()=>'<span class="back">'+icon('bone',32)+'</span>').join(''):'';
  return `<div class="board">
  <div class="rivals">${rivals.map(renderRival).join('')}</div>
  <div class="felt"><div class="target">${tr('目标牌','Target')} <b>${s.face}</b></div>
  ${last?`<div class="pile">${backs}</div><div class="claim">${label(last.id)} ${tr('说「','claimed “')}${rankCount(last.n,s.face)}${tr('」','”')}${last.seal?' ×2':''}</div>`:
    `<div class="first">${icon('paw',44)}<b>${label(s.turn)} ${tr('先出',mine?'go first':'goes first')}</b></div>`}</div>
  <div class="turn ${mine?'myturn':''}"><b>${turnHint(s,me)}</b><span>${icon('time',17)}<span class="clock"></span></span></div>
  <div class="myInfo">${pet(me.av)}<b>${esc(me.name)}</b><small>${me.out?tr('已出局','Out'):tr('厄运概率 1/','Risk 1/')+(6-me.safe)}</small>
  ${s.double&&!me.out?btn('boost',me.seal?boostText(boost):tr('已用完','Used'),'tag '+(boost?'pink':''),!playable||!me.seal):''}</div>
  <div class="hand" id="hand">${s.hand.map((c,i)=>btn('select',card(c),'held '+(selected.includes(i)?'selected':''),!playable,`data-n="${i}" aria-label="${tr('第 '+(i+1)+' 张，','Card '+(i+1)+', ')}${c==='*'?'JOKER':c}" aria-pressed="${selected.includes(i)}"`)).join('')||'<p class="muted">'+tr('本轮没有手牌','No cards left this round')+'</p>'}</div>
  <div class="actions">${btn('check',tr('质疑！','Call bluff!'),'btn pink',!mine||!last)}${btn('play',playText(selected.length,s.face),'btn yellow',!playable||!selected.length)}</div>
  </div>`
}
function outcome(){
  const s=state,r=s.result,over=s.phase==='end',victor=player(s.winner);
  const title=over?(s.winner===s.me?tr('你赢啦！','You win!'):label(s.winner)+tr(' 获胜！',' wins!')):(r.lie?tr('抓到啦！','Bluff caught!'):tr('说的是真话！','No bluff!'));
  const star=over?victor:player(r.lie?r.acc:r.prev);
  const left=s.players.filter(p=>!p.out).length;
  return `<div class="outcome"><div class="cheer">${icon('star',38)}${pet(star?.av??0)}${icon('star',33)}</div>
    <h1>${title}</h1>
    ${r?`<p>${challengeText(label(r.acc),r.lie)} · ${tr('目标牌','Target')} <b>${s.face}</b></p>
    <div class="reveal">${r.cards.map(c=>card(c,c!==s.face&&c!=='*'?'wrong':'')).join('')}</div>
    <p>${playedText(label(r.prev),r.cards.length)}</p><div class="ticket ${r.out?'danger':'fine'}">
    <b>${label(r.loser)} ${r.out?tr('抽中厄运签，出局','drew the unlucky stick. Out!'):tr('抽到平安签！',r.draws===2?'drew two safe sticks!':'drew a safe stick!')}</b>
    <div class="bones">${Array.from({length:6},(_,i)=>`<span class="${i<r.before?'used':i<r.before+r.draws?(r.out&&i===r.before+r.draws-1?'boom':'good'):''}">${r.out&&i===r.before+r.draws-1?'×':icon('bone',23)}</span>`).join('')}</div>
    <small>${r.out?tr('剩余 '+left+' 位玩家',left+(left===1?' player left':' players left')):tr('下次抽中厄运签的概率为 1/','Risk on the next draw · 1/')+(6-player(r.loser).safe)}</small></div>`:'<p>'+tr('其他牌友离开了牌桌。','The other players left the table.')+'</p>'}
    ${over?(link.info.mode==='solo'?btn('again',tr('再来一局','Play again'),'btn yellow wide'):
      btn('reset',s.me===s.host?tr('返回房间，再来一局','Back to room'):tr('等待房主再开一局','Waiting for host…'),'btn yellow wide',s.me!==s.host))+
      btn('leaveNow',tr('退出房间','Leave room'),'minor')+(!adminHere()&&(lan||cloud)&&player(s.host).away?btn('take',tr('接任房主','Become host'),'minor'):''):
      btn('next',tr('下一轮（','Next round (')+'<span class="clock"></span>'+tr('）',')'),'btn yellow wide')}</div>`;
}
function adminHere(){return state.me===state.host}
function render(){
  const s=state;
  if(!s){home();return}
  document.body.className='gaming phase-'+s.phase+(cloud?' online':'');
  const wait=s.phase==='lobby',solo=link.info.mode==='solo',drawing=!!(stageId&&s.result);
  const nav=round('exit','back',tr('退出房间','Leave room'))+(wait||drawing?'':round('log','cards',tr('牌局记录','Game log')));
  const mode=solo?'<span class="practiceLabel">'+tr('练习 · ','Practice · ')+'</span>':'';
  const header=head(nav,wait?'':mode+tr('第 '+s.round+' 轮','Round '+s.round),round('rules','book',rulesTitle()));
  if(drawing&&$('drawCup')?.dataset.stage===stageId){
    // A language change must not restart the animation, its timers or its sound.
    root.querySelector('header').outerHTML=header;
    refreshDraw(s.result);
    return;
  }
  root.innerHTML=header+(wait?lobby():s.phase==='play'?board():drawing?drawPanel(s.result,player(s.result.loser)):outcome());
  if(drawing)playDraw(s.result);
  tick();
}
function tick(){for(let c of document.querySelectorAll('.clock'))c.textContent=Math.max(0,Math.ceil((clock-Date.now())/1000))+tr('秒','s')}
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
    if(++errCount%3===1)toast(retryAt.turn>Date.now()?networkError(e):tr('连接中断，正在重连…','Connection lost. Reconnecting…'))
  }finally{if(conn===link){polling=false;planPoll()}}
}
async function enter(type,code){
  if(busy)return;
  if(type==='join'&&!/^\d{6}$/.test(code||'')){toast(tr('请输入 6 位房间号','Enter a 6-digit room code.'));return}
  const old=getResume();
  if(type==='resume'&&!old){home();return}
  nick=($('nick')?.value||'').trim()||animals[av];cache.set('nick',nick);
  const returning=type==='resume'||type==='join'&&old&&old.code===code;
  const mode=type==='practice'?'solo':lan?'lan':cloud?'cloud':type==='join'?'guest':'host';
  const info=returning?old:{code:code||genCode(),key:token(),mode};
  const conn=transport(info),attempt=++startKey;
  link=conn;busy=true;
  popup('connecting',type==='practice'?tr('准备练习局','Practice game'):tr('正在入座…','Joining…'),`<div class="connect">${pet(av)}<p>${info.mode==='lan'?tr('正在连接牌桌','Connecting to the table…'):info.mode==='solo'?tr('正在洗牌','Shuffling…'):tr('正在连接好友牌桌','Connecting to friends…')}</p></div>`);
  try{
    let v=await conn.send({op:returning?'sync':type==='join'?'join':'create',name:nick,av});
    if(type==='practice'){
      v=await conn.send({op:'bot',rev:v.rev});
      v=await conn.send({op:'start',rev:v.rev});
    }
    if(attempt!==startKey)return;
    const assigned=v.players.find(p=>p.id===v.me);
    cache.set(prefix,info);clearHash();hideSheet();accept(v);
    if(type==='join'&&assigned&&assigned.av!==av)toast(tr('这个角色已入座，已换为 ','Character taken. You’re now ')+animals[assigned.av])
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
  try{await navigator.clipboard.writeText(value);toast(tr('已复制','Copied!'))}
  catch{
    const t=document.createElement('textarea');t.value=value;(dialog.open?dialog:document.body).append(t);t.select();t.setSelectionRange(0,t.value.length);
    let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();
    if(ok)toast(tr('已复制','Copied!'));else prompt(tr('长按复制','Press and hold to copy'),value);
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
    case 'language':switchLanguage();break;
    case 'sound':sound=!sound;cache.set('sound',sound);tone();el.outerHTML=sndBtn();toast(sound?tr('音效已开启','Sound on'):tr('音效已关闭','Sound off'));break;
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
      if(navigator.share){try{await navigator.share({title:tr('汪汪酒馆','PuppyBluff'),text:tr('来玩吹牛牌！房间号 ','Join me for PuppyBluff! Room code ')+state.code,url})}catch(err){if(err.name!=='AbortError')copy(url)}}else copy(url);break}
    case 'copyLink':copy(linkCode(state.code));break;
    case 'copy':copy(state.code);break;
    case 'remove':popup('remove',tr('移除牌友？','Remove player?'),`<p>${tr('将 '+playerName(n)+' 移出这个房间。','Remove '+playerName(n)+' from this room?')}</p>${btn('kick',tr('确定移除','Remove'),'btn pink wide',false,'data-n="'+n+'"')}`);break;
    case 'kick':hideSheet();act('remove',{id:n});break;
    case 'start':case 'bot':case 'double':case 'next':case 'reset':case 'check':case 'take':act(op);break;
    case 'again':stop();enter('practice');break;
    case 'select':{
      if(busy)return;
      if(selected.includes(n))selected=selected.filter(i=>i!==n);
      else if(selected.length<3)selected.push(n);else {toast(tr('每次最多出 3 张','Play up to 3 cards at once.'));return}
      el.classList.toggle('selected',selected.includes(n));el.setAttribute('aria-pressed',selected.includes(n));
      const play=document.querySelector('[data-op="play"]');play.disabled=!selected.length;play.textContent=playText(selected.length,state.face);break}
    case 'boost':boost=!boost;el.textContent=boostText(boost);el.classList.toggle('pink',boost);break;
    case 'play':act('play',{cards:selected.slice(),seal:boost});break;
    case 'exit':popup('exit',tr('退出牌桌？','Leave the table?'),`<p>${link.info.mode==='host'?tr('房主退出后，这个房间会关闭。','As host, leaving will close this room.'):state.phase==='lobby'?tr('你的座位会空出来。','Your seat will be free for someone else.'):tr('退出后将放弃本局。','You’ll forfeit this game if you leave.')}</p>${btn('leaveNow',tr('确认退出','Leave room'),'btn pink wide')}${btn('close',tr('继续游戏','Keep playing'),'minor')}`);break;
    case 'leaveNow':hideSheet();act('leave');break;
    case 'log':popup('log',tr('牌局记录','Game log'),`<div class="events">${state.log.map(m=>'<p>'+esc(formatLog(m))+'</p>').join('')}</div>`);break;
  }
});
setInterval(tick,250);
document.addEventListener('visibilitychange',resumePolling);
window.addEventListener('pageshow',resumePolling);
window.addEventListener('online',resumePolling);
if(lan&&location.hash==='#scan')scan();
else{home();const last=getResume();if(last&&!joining&&performance.getEntriesByType?.('navigation')?.[0]?.type==='reload')enter('resume')}
