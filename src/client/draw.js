// The timeline is measured from the challenge, never from a local random roll.
const perDraw=2760, finalHold=1260;
let stageId='',drawUntil=0;
function fortuneIllustration(count) {
  const sticks=Array.from({length:count-1},(_,i)=>{
    const lanes=[-37,37,-23,21,-9],a=lanes[i],top=[-72,-66,-82,-78,-64][i];
    return `<g transform="translate(${a} 0) rotate(${a*.37})"><g data-reed="${i}"><rect x="-7" y="${top}" width="14" height="127" rx="5" fill="#ffe5a3"/><path d="M-6 ${top+13}H6" stroke="#f48065" stroke-width="6"/><path d="M-2 ${top+29}v15" stroke="#d59b51" stroke-width="2.5"/></g></g>`;
  }).join('');
  return `<svg class="bamboo" viewBox="0 0 340 244" fill="none" stroke="#231e19" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="109" cy="218" rx="61" ry="8" fill="#decfaa" opacity=".53" stroke="none"/>
    <ellipse data-shadow cx="248" cy="217" rx="32" ry="6" fill="#decfaa" opacity="0" stroke="none"/>
    <g data-cup transform="translate(109 116)">
      <ellipse cy="-4" rx="55" ry="15" fill="#c5884e"/>
      ${sticks}
      <g data-chosen transform="translate(6 -12)"><rect x="-9" y="-61" width="18" height="122" rx="6" fill="#ffe5a3"/><path d="M-6 -45H6" stroke="#f48065" stroke-width="7"/><path d="M0 -27V-10" stroke="#c9874b" stroke-width="2.8"/></g>
      <path d="M-55-4C-54 14 50 18 55-4L47 87C45 108-44 108-47 87Z" fill="#ffb97b"/>
      <path d="M-38 14L-32 86M35 16L31 85M-18 13L-16 94M17 15L16 92" stroke="#df8950" stroke-width="3.4"/>
      <path d="M-56-6C-56 12 51 15 56-6L56 9C52 29-53 26-56 9ZM-48 73C-44 89 44 89 48 73L47 89C40 106-38 106-47 89Z" fill="#ff8379"/>
      <circle cy="51" r="28" fill="#fff6d6"/>
      <g fill="#291f1c" stroke="none" transform="translate(-20 31) scale(1.65)">${art.paw}</g>
      <path stroke="#fff3bf" stroke-width="4" d="M-41 29l2 23"/>
    </g>
    <g data-jitter opacity="0"><path d="M26 49Q16 60 20 74M12 46L7 55M182 63Q198 70 195 87M204 64L209 71"/></g>
    <g data-prize opacity="0">
      <rect x="-20" y="-64" width="40" height="128" rx="9" fill="#ffe4a0"/>
      <path d="M-18-44H18M-18 44H18" stroke="#f48370" stroke-width="7"/>
      <path d="M-16-33Q-11-30-11-16M14 15L12 26" stroke="#d59950" stroke-width="2.4"/>
      <g data-backmark><g transform="translate(-14 -14) scale(1.2)" fill="#b28143" stroke="none" color="#b28143">${art.paw}</g></g>
      <g data-stamp opacity="0">
        <rect x="-19" y="-38" width="38" height="76" rx="5" fill="#aff2ce" stroke="none"/>
        <g font-family="PingFang SC,Microsoft Yahei,sans-serif" font-weight="900" fill="#211d19" stroke="none" text-anchor="middle" font-size="25"><text y="-5"></text><text y="25"></text></g>
      </g>
    </g>
    <g data-sparks opacity="0">
      <path fill="#ffdf57" d="M288 57Q291 74 306 75Q292 79 289 96Q286 80 272 78Q286 74 288 57ZM202 94Q204 105 216 106Q205 110 204 120Q201 109 191 107Q202 104 202 94Z"/>
      <path d="M289 174l15-8M284 187l18 5M204 183l-12 6"/>
    </g>
  </svg>`
}
function woodenTick(f=670,volume=.066){
  if(!sound||!audio||audio.state!=='running')return;
  const t=audio.currentTime;
  [f,f*1.48].forEach((hz,i)=>{
    const src=audio.createOscillator(),amp=audio.createGain();
    src.type='triangle';src.frequency.setValueAtTime(hz,t);
    src.frequency.exponentialRampToValueAtTime(hz*.63,t+.048);
    amp.gain.setValueAtTime(volume/(i+1),t);
    amp.gain.exponentialRampToValueAtTime(.0001,t+.072);
    src.connect(amp).connect(audio.destination);src.start(t);src.stop(t+.08);
  });
}
function animateCup(mount,count,curse,origin,done){
  mount.innerHTML=fortuneIllustration(count);
  const match=s=>mount.querySelector('[data-'+s+']');
  const [cup,chosen,prize,jitter,stamp,sparks,backmark,shadow]=['cup','chosen','prize','jitter','stamp','sparks','backmark','shadow'].map(match);
  const reeds=mount.querySelectorAll('[data-reed]');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const move=(el,t)=>el.setAttribute('transform',t),show=(el,x)=>el.setAttribute('opacity',String(x));
  const clamp=x=>Math.min(1,Math.max(0,x)),out=x=>1-(1-x)**3;
  let beat=-1,landed=false,flipped=false;
  function frame(){
    if(!mount.isConnected||cup!==match('cup'))return;
    const ms=Date.now()-origin;
    const t=clamp(ms/1120),wave=Math.sin(t*Math.PI*10),lift=Math.min(1,Math.sin(t*Math.PI)*3.5);
    const wiggle=reduced?0:lift*wave,hop=reduced?0:Math.abs(lift*wave);
    move(cup,`translate(${109+wiggle*7} ${116-hop*7}) rotate(${13*wiggle} 0 50)`);
    show(jitter,hop);
    reeds.forEach((el,i)=>move(el,`translate(0 ${reduced?0:-Math.abs(Math.sin(27*t+i)*lift)*(5+2*i)}) rotate(${-wiggle*(5+i)})`));
    move(chosen,`translate(6 ${-12-hop*9-12*clamp((ms-960)/160)}) rotate(${-wiggle*8})`);
    const k=Math.floor(ms/113);
    if(ms>=0&&ms<1110&&k>beat){beat=k;woodenTick(540+(k%3)*150)}
    const u=clamp((ms-1120)/640);
    show(chosen,ms<1120?1:0);show(prize,ms>=1120?1:0);
    if(ms>=1120){
      const bounce=clamp((ms-1760)/245);
      const flip=clamp((ms-2000)/315);
      const spin=reduced?8:(368*u-7*Math.sin(bounce*Math.PI*2));
      const x=reduced?248:115+133*u;
      const y=reduced?150:92+58*u-185*u*(1-u)-Math.sin(bounce*Math.PI)*13*(1-bounce*.55);
      const scale=(.48+.52*out(u))*(reduced?1:Math.max(.025,Math.abs(Math.cos(flip*Math.PI))));
      move(prize,`translate(${x} ${y}) rotate(${spin}) scale(${scale} 1)`);
      show(shadow,u*.8);
      if(ms>=1760&&!landed){landed=true;woodenTick(325,.14)}
      if(flip>=.5&&!flipped){
        flipped=true;
        stamp.dataset.result=curse?'out':'safe';
        stampText(stamp);
        stamp.querySelector('rect').setAttribute('fill',curse?'#ff9fa8':'#a5efca');
        show(stamp,1);show(backmark,0);
        if(curse)sparks.querySelector('path').setAttribute('fill','#ff8e8e');
        tone(curse?'bad':'go');
        done(curse)
      }
      show(sparks,out(clamp((ms-2190)/180)));
    }
    if(ms<2430)requestAnimationFrame(frame)
  }
  frame()
}
function stampText(stamp){
  const out=stamp.dataset.result==='out';
  const [top,bottom]=stamp.querySelectorAll('text');
  top.textContent=tr(out?'厄':'平',out?'OUT':'SAFE');
  top.setAttribute('transform',tr('','rotate(90) translate(0 12) scale(.83)'));
  bottom.textContent=tr(out?'运':'安','');
}
function drawPanel(r,loser){
  return `<div class="drawScene">
    <h2 id="drawHeading"></h2>
    <div class="reveal">${r.cards.map(c=>card(c,c!==state.face&&c!=='*'?'wrong':'')).join('')}</div>
    <p id="drawDetails"></p>
    <div class="drawWho">${pet(loser.av)}<b id="drawPlayer"></b></div>
    <div class="cupStage" id="drawCup" data-stage="${stageId}"></div>
    <div id="drawLine" role="status"></div>
  </div>`
}
function refreshDraw(r){
  $('drawHeading').innerHTML=challengeText(label(r.acc),r.lie)+tr('！','!');
  $('drawDetails').innerHTML=tr('目标牌 ','Target ')+state.face+' · '+playedText(label(r.prev),r.cards.length);
  $('drawPlayer').innerHTML=label(r.loser)+tr(' 抽签',r.loser===state.me?' draw a stick':' draws a stick');
  const line=$('drawLine'),i=Number(line.dataset.index);
  const stamp=$('drawCup').querySelector('[data-stamp][data-result]');
  if(stamp){
    stampText(stamp);
    line.textContent=stamp.dataset.result==='out'?tr('厄运签，出局！','Unlucky stick. Out!'):
      i+1<r.draws?tr('平安！还有一签','Safe! One more draw…'):tr('平安签，过关！','Safe this time!');
  }else{
    const action=state.last?.seal?tr('加倍 · 第 '+(i+1)+' 签','Double · Draw '+(i+1)):tr('摇签中…','Shaking…');
    line.textContent=action+tr('　厄运概率 1/',' · Risk 1/')+(6-r.before-i);
  }
}
function playDraw(r){
  // Work back from the server's unlock time so a late join keeps only the remaining hold.
  const first=drawUntil-r.draws*perDraw-finalHold;
  const stage=$('drawCup'),line=$('drawLine');
  if(!stage||!line)return;
  function run(i){
    if(!stage.isConnected||stage!==$('drawCup'))return;
    const count=6-r.before-i;
    line.className='drawLabel';
    line.dataset.index=String(i);
    animateCup(stage,count,r.out&&i===r.draws-1,first+i*perDraw,bad=>{
      line.className='drawLabel '+(bad?'pink':'mint');
      refreshDraw(r);
    });
    refreshDraw(r);
    if(i+1<r.draws)setTimeout(()=>run(i+1),Math.max(0,first+(i+1)*perDraw-Date.now()))
  }
  run(Math.min(r.draws-1,Math.max(0,Math.floor((Date.now()-first)/perDraw))));
  setTimeout(()=>{
    if(!stage.isConnected||stage!==$('drawCup'))return;
    stageId='';render();
    if(state.phase==='end'&&state.winner===state.me)tone('win')
  },Math.max(0,drawUntil-Date.now()))
}
function demoCup(){
  const bad=crypto.getRandomValues(new Uint32Array(1))[0]%6===0;
  popup('demo',tr('试摇签筒','Try a draw'),`<div class="cupStage" id="demoCup"></div><div class="drawLabel" role="status" id="testLine">${tr('摇签中…','Shaking…')}</div>
    <p class="muted">${tr('试摇不影响牌局','This practice draw won’t affect your game.')}</p>${btn('demo',tr('再摇一次','Shake again'),'btn yellow wide',true)}${btn('rules',tr('返回玩法','Back to rules'),'minor')}`);
  dialog.scrollTop=0;
  animateCup($('demoCup'),6,bad,Date.now(),lose=>{
    const l=$('testLine');
    if(!l)return;
    l.className='drawLabel '+(lose?'pink':'mint');l.textContent=lose?tr('厄运签！','Unlucky stick!'):tr('平安签！','Safe stick!');
    dialog.querySelector('[data-op="demo"]').disabled=false
  })
}
