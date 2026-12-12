export function makeTable(snapshot=null) {
  const faces=['A','K','Q'];
  const pick=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]*n/4294967296);
  const need=(ok,msg)=>{if(!ok)throw Error(msg)};
  let g=snapshot, now=0;
  const fresh=()=>({cards:[],safe:0,out:false,seal:true,left:false});
  const active=()=>g.players.filter(p=>!p.out&&!p.left);
  const holding=()=>active().filter(p=>p.cards.length>0);
  const seat=id=>g.players.find(p=>p.id===id);
  const next=(list,id)=>list.find(p=>p.id>id)||list[0];
  const forced=()=>!!g.last&&holding().length===1;
  // Only the challenge discloses ranks. Each client renders events in its own language.
  function note(event){g.log.unshift(event);g.log.length=Math.min(18,g.log.length)}
  function add(name,avatar,key,bot=false){
    need(g.players.length<4,'座位已满，最多 4 人');
    need(typeof name==='string','请输入昵称');
    name=Array.from(name.replace(/[\x00-\x1F\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,8).join('');
    need(name,'请输入昵称');
    let av=Number.isInteger(avatar)&&avatar>=0&&avatar<4?avatar:0;
    const roles=['Mochi','Cookie','Wallaby','Devil'];
    while(g.players.some(p=>p.av===av))av=(av+1)%4;
    if(bot||roles[avatar]===name)name=roles[av];
    let base=name,n=1;
    while(g.players.some(p=>p.name===name))name=Array.from(base).slice(0,7).join('')+(++n);
    const p={name,av,key,id:g.seq++,bot,seen:now,...fresh()};
    g.players.push(p);return p;
  }
  function go(p){
    g.turn=p.id;g.due=now+(p.bot?1500+pick(900):55000);
  }
  function deal(first){
    const pool=[...'AAAAAAKKKKKKQQQQQQ**'];
    g.phase='play'; g.face=faces[pick(3)];g.last=null;g.result=null;g.unlock=0;g.round++;
    for(const p of g.players){
      p.cards=[];
      if(!p.out&&!p.left)for(let i=0;i<5;i++)p.cards.push(pool.splice(pick(pool.length),1)[0]);
    }
    const live=active();
    go(live.find(p=>p.id===first) || (first==null?live[pick(live.length)]:next(live,first)));
    note({kind:'round',round:g.round,face:g.face,who:seat(g.turn).name});
  }
  function play(p,indices,seal){
    need(!forced(),'只剩你有牌，必须质疑上家');
    need(Array.isArray(indices)&&indices.length>=1&&indices.length<=3&&new Set(indices).size===indices.length&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.cards.length),'请选 1–3 张手牌');
    need(!seal||(p.seal&&g.double),'本局无法再次使用加倍');
    const cards=indices.map(i=>p.cards[i]);
    p.cards=p.cards.filter((c,i)=>!indices.includes(i));
    if(seal)p.seal=false;
    g.last={id:p.id,cards,seal:!!seal};
    note({kind:'play',who:p.name,n:cards.length,face:g.face,seal:!!seal});
    go(next(holding(),p.id));
  }
  function check(p){
    need(g.last,'首家请先出牌');
    const last=g.last, prev=seat(last.id),lie=last.cards.some(c=>c!==g.face&&c!=='*');
    let loser=lie?prev:p, before=loser.safe,draws=0;
    for(let i=0;i<(last.seal?2:1);i++){
      draws++;
      if(pick(6-loser.safe)===0){loser.out=true;loser.cards=[];break}
      loser.safe++;
    }
    g.result={prev:prev.id,acc:p.id,lie,loser:loser.id,before,draws,out:loser.out,cards:last.cards};
    note({kind:'check',who:p.name,lie,cards:last.cards.map(c=>c==='*'?'JOKER':c),loser:loser.name,out:loser.out});
    // Hold the last stick once per challenge, even when the loser draws twice.
    const leadIn=900,perDraw=2760,finalHold=1260;
    g.turn=null;g.phase='show';g.unlock=now+leadIn+perDraw*draws+finalHold;g.due=g.unlock+6300;
    if(active().length<=1)end();
  }
  function end(){
    g.phase='end';g.turn=null;g.due=0;g.winner=active()[0]?.id??null;
  }
  function advance(){
    const first=g.result.loser;deal(first);
  }
  function auto(){
    if(g.phase==='show'){advance();return}
    const p=seat(g.turn);
    let good=[],bad=[];
    p.cards.forEach((c,i)=>(c==='*'||c===g.face?good:bad).push(i));
    if(g.last&&(forced()||pick(100)<[0,14,33,62][g.last.cards.length]+(!good.length?23:0))){check(p);return}
    let idx=good.length&&pick(100)<79?good.slice(0,1+pick(3)):bad.length?bad.slice(0,1+pick(3)):good.slice(0,1);
    play(p,idx,p.bot&&g.double&&p.seal&&pick(100)<16);
  }
  function drop(p){
    p.left=true;p.out=true;p.key=null;p.cards=[];
    if(!g.players.some(x=>!x.bot&&!x.left)){g=null;return}
    if(p.id===g.host)g.host=g.players.find(x=>!x.bot&&!x.left).id;
    if(g.phase==='lobby'){g.players=g.players.filter(x=>!x.left);return}
    note({kind:'leave',who:p.name});
    if(g.phase==='end')return;
    if(active().length<2){g.result=null;end();return}
    if(g.phase==='play'&&(p.id===g.turn||p.id===g.last?.id||!holding().length))deal(p.id);
  }
  function view(me){
    return {code:g.code,me:me.id,host:g.host,phase:g.phase,double:g.double,rev:g.rev,
      turn:g.turn,round:g.round,face:g.face,winner:g.winner,log:g.log.slice(),
      forced:forced(),leftMs:g.due?Math.max(0,g.due-now):0, hand:me.cards.slice(),
      drawLeft:g.result?Math.max(0,g.unlock-now):0,result:g.result,last:g.last&&{id:g.last.id,n:g.last.cards.length,seal:g.last.seal},
      players:g.players.map(p=>({id:p.id,name:p.name,av:p.av,n:p.cards.length,out:p.out,
        left:p.left,bot:p.bot,away:!p.bot&&now-p.seen>18000,safe:p.safe,seal:p.seal}))};
  }
  function exchange(q,time=Date.now()){
    now=time;
    const {op,key,code}=q;
    need(typeof key==='string'&&/^[0-9a-f]{32}$/.test(key)&&/^\d{6}$/.test(code),'请重新打开游戏');
    if(op==='create'&&!g){
      g={code,phase:'lobby',players:[],seq:0,host:0,rev:1,round:0,double:false,log:[],turn:null,last:null,result:null};
      try{return view(add(q.name,q.av,key))}catch(e){g=null;throw e}
    }
    need(g&&g.code===code,'房间不存在或已关闭');
    let me=g.players.find(p=>p.key===key&&!p.left);
    if(op==='create'&&!me)throw Error('房间码冲突，请再试一次');
    if(op==='join'&&!me){
      need(g.phase==='lobby','已经开局，请等下一局');
      me=add(q.name,q.av,key);g.rev++;
    }
    need(me,'座位已失效，请重新加入');me.seen=now;
    if(g.due&&now>=g.due&&['play','show'].includes(g.phase)){auto();g.rev++}
    const owner=me.id===g.host;
    if(['sync','join','create'].includes(op))return view(me);
    if(op==='leave'){drop(me);if(g)g.rev++;return {bye:true}}
    need(q.rev===g.rev,'桌面已更新，请再试一次');
    if((op==='next'||op==='reset')&&g.result)need(now>=g.unlock,'等签落下再继续');
    if(op==='play'||op==='check'){
      need(g.phase==='play'&&me.id===g.turn,'还没轮到你');
      if(op==='play')play(me,q.cards,q.seal===true);else check(me);
    }else if(op==='next'){
      need(g.phase==='show','已经进入下一轮');advance();
    }else{
      if(!owner&&op==='take'){
        need(now-seat(g.host).seen>35000,'房主还在线');g.host=me.id;
      }else{
        need(owner,'只有房主可以操作');
        if(op==='reset'){
          need(g.phase==='end','本局还没结束');
          g.players=g.players.filter(x=>!x.left);
          g.players.forEach(p=>Object.assign(p,fresh()));
          Object.assign(g,{phase:'lobby',winner:null,result:null,last:null,round:0,log:[]});
        }else{
          need(g.phase==='lobby','本局已开始');
          if(op==='bot')add('Bot',pick(4),null,true);
          else if(op==='remove'){
            need(q.id!==me.id&&seat(q.id),'找不到该座位');drop(seat(q.id));
          }else if(op==='double')g.double=!g.double;
          else if(op==='start'){need(active().length>=2,'还需要一位牌友');deal(null)}
          else throw Error('无效操作');
        }
      }
    }
    g.rev++;return view(me);
  }
  return {exchange,snapshot:()=>g};
}
