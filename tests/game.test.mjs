import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {EventEmitter} from 'node:events';
import {webcrypto} from 'node:crypto';
const v=read('release/VERSION','utf8').trim();
const {respond,page}=createRequire(import.meta.url)('../release/'+v+'/lan.cjs');
const code='789012',keys=Array.from({length:7},(_,i)=>('a'+i).repeat(16));
const names=['Mochi','Cookie','Wallaby','Devil'];
const create=vm.runInNewContext('('+read('src/engine.js','utf8')+')',{crypto:webcrypto});
function setup(n,code='321456'){
  let room=create(),time=1000;
  const q=(i,op,more={})=>room.exchange({key:keys[i],code,op,name:names[i]||'Fifth',av:i,rev:room.snapshot()?.rev,...more},time);
  q(0,'create');for(let i=1;i<n;i++)q(i,'join');
  return {q,g:()=>room.snapshot(),advance:t=>time+=t};
}
test('席位权限、重连与手牌保密',()=>{
  const {g,q}=setup(4);
  assert.throws(()=>q(4,'join'),/已满/);
  assert.throws(()=>q(1,'start'),/房主/);
  let s=q(0,'start');
  assert.equal(q(3,'join').me,3);
  let a=s.turn,b=(a+1)%4;
  assert.throws(()=>q(b,'play',{cards:[1]}),/没轮到/);
  assert.throws(()=>q(a,'check'),/首家/);
  for(const cards of [[1,1],[9],[],[1,2,3,4],['2'],[1.1],[-1]])assert.throws(()=>q(a,'play',{cards}),/请选/);
  q(a,'play',{cards:[0]});
  s=q(b,'sync');assert.equal(s.last.n,1);assert(!('cards' in s.last));assert.equal(s.hand.length,5);
  assert(s.players.every(p=>!('key' in p)&&!('cards' in p)));assert(!JSON.stringify(s).includes(keys[0]));
  assert.throws(()=>q(b,'check',{rev:1}),/更新/);
  assert.equal(q(b,'check').result.cards.length,1);
  assert.equal(g().round,1)
});
test('最后一手强制质疑、真假牌和万能牌判定',()=>{
  for(let face of ['A','Q','K','*']){
    const {g,q}=setup(2);let a=q(0,'start').turn,b=1-a;
    g().face='Q';g().players[a].cards=['A','K','K','Q',face];g().players[b].safe=5;
    q(a,'play',{cards:[0,1,2]});q(b,'play',{cards:[1]});q(a,'play',{cards:[0,1]});
    assert(q(b,'sync').forced);assert.throws(()=>q(b,'play',{cards:[0]}),/必须/);
    let r=q(b,'check');assert.equal(r.result.lie,!['*','Q'].includes(face));
    if(!r.result.lie){assert.equal(r.winner,a);assert.equal(r.phase,'end')}
  }
});
test('房主离开、托管和接管房间',()=>{
  let {q,g,advance}=setup(4);
  q(0,'leave');assert.equal(q(1,'sync').host,1);
  q(1,'bot');assert.equal(g().players.length,4);advance(40000);
  q(2,'take');q(2,'start');let rev=g().rev;advance(60000);assert(q(2,'sync').rev>rev);
  q(1,'leave');q(2,'leave');q(3,'leave');assert.equal(g(),null)
});
test('600 局模拟，两至四位真人客户端，含加倍、超时、复局和退出',()=>{
  let stats={rounds:0,moves:0,calls:0,mandatory:0,double:0};
  for(let n=2;n<=4;n++)for(let sim=0;sim<200;sim++){
    let id=String(100000+n*1000+sim),t=1000,rev;
    const request=(i,op,extra={})=>{
      const s=respond({name:names[i],av:i,key:keys[i],op,code:id,rev,...extra},t);
      rev=s.rev;return s
    };
    let s=request(0,'create');for(let i=1;i<n;i++)s=request(i,'join');
    if(sim%2===0)s=request(0,'double');
    s=request(0,'start');let count=0;
    while(s.phase!=='end'){
      assert(++count<500);assert(s.round<=6*n);assert(s.players.every(p=>p.safe<=5&&p.n<=5&&p.n>=0));
      if(s.phase==='show'){
        assert(s.result);t+=s.drawLeft+1;s=request(0,'next');continue
      }
      let k=s.turn;s=request(k,'sync');const me=s.players.find(p=>p.id===k);
      assert(s.hand.length>0&&!me.out);assert.equal(s.hand.length,me.n);
      if(!s.last){
        stats.rounds++;let deck=[];
        for(let i=0;i<n;i++)deck.push(...request(i,'sync').hand);
        assert.equal(deck.length,s.players.filter(p=>!p.out).length*5);
        for(let c of ['A','K','Q','*'])assert(deck.filter(x=>x===c).length<=(c==='*'?2:6));
      }
      if(count%19===0){t+=60000;s=request(k,'sync');continue}
      if(s.forced||(s.last&&Math.random()<.25)){
        if(s.forced)stats.mandatory++;
        s=request(k,'check');stats.calls++;
        assert.equal(s.result.lie,s.result.cards.some(c=>c!==s.face&&c!=='*'));
        assert.equal(s.result.loser,s.result.lie?s.last.id:k);
        if(s.last.seal){stats.double++;assert(s.result.draws===2||s.result.out)}
      }else{
        const cards=[0,1,2].slice(0,Math.min(me.n,1+Math.floor(Math.random()*3)));
        s=request(k,'play',{cards,seal:s.double&&me.seal&&Math.random()<.35});stats.moves++
      }
    }
    assert.equal(s.players.filter(p=>!p.out).length,1);
    assert(!s.players.find(p=>p.id===s.winner).out);
    t+=s.drawLeft+1;assert.equal(request(0,'reset').phase,'lobby');
    for(let j=0;j<n;j++)request(j,'leave');
  }
  console.log(stats)
});
test('Mac 启动器内嵌的页面和网页单文件保持一致',()=>{
  const html=read('release/'+v+'/PuppyBluff-'+v+'.html','utf8');assert.equal(page.toString(),html.replace('content="internet"','content="local"'));
  assert.equal(read('src/server/generated/current.html','utf8'),html.replace('content="internet"','content="cloud"'));
  assert.equal((html.match(/data:image\/webp;base64/g)||[]).length,2)
});
const pages=new Map();
let clientTime=Date.now();
const fakeDate=class extends Date{static now(){return clientTime}};
function newClient(html,peer,overrides={}){
  let context;
  const body={append(){},className:''},el=()=>({innerHTML:'',style:{},className:'',classList:{toggle(){}},addEventListener(){},showModal(){this.open=true},close(){this.open=false},focus(){},append(){}});
  const elements={main:el(),decoration:el(),toast:el(),modal:el(),code:el(),brand:el(),brandEn:el()},storage=new Map();
  const handlers={};
  const clickOp=(op,n)=>handlers.click({target:{closest:()=>({...el(),dataset:{op,n},setAttribute(){}})}});
  const document={documentElement:{},getElementById:id=>elements[id],addEventListener(name,fn){handlers[name]=fn},querySelectorAll(){return []},body,querySelector(s){return {focus(){},content:html.match(/name="match" content="(\w+)"/)[1]}}};
  let href='https://game.example/'+v+'/';
  context={console,clickOp,Date:fakeDate,crypto:webcrypto,document,location:new URL(href),URLSearchParams,performance,history:{replaceState(){}},setInterval(){},setTimeout,clearTimeout,TextEncoder,AbortController,addEventListener(){},Peer:peer,
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    fetch:async(_,o)=>({ok:true,json:async()=>respond(JSON.parse(o.body),clientTime)}),...overrides};
  context.window=context;vm.createContext(context);
  const run=x=>vm.runInContext(x,context);
  run(html.match(/<script>([\s\S]+)<\/script>/)[1]);
  assert.match(elements.main.innerHTML,/data-op="(create|enter)"/);
  return run;
}
test('默认中文，语言按浏览器保存且不改变邀请链接、昵称和角色',async()=>{
  const html=read('src/server/generated/current.html','utf8');
  const values=new Map();
  const overrides={location:new URL('https://game.example/'+v+'/?room=123456'),
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
  const run=newClient(html,null,overrides);
  assert.equal(run('document.documentElement.lang'),'zh-CN');
  assert.match(run('root.innerHTML'),/Switch to English/);
  run('nick="阿汪";av=2;home()');
  await run("clickOp('language')");
  assert.equal(run('document.documentElement.lang'),'en');
  assert.match(run('document.title'),/PuppyBluff/);
  assert.match(run('root.innerHTML'),/Join room 123456/);
  assert.match(run('root.innerHTML'),/value="阿汪"/);
  assert.equal(run('av'),2);
  assert.equal(run('location.search'),'?room=123456');
  assert.equal(values.size,1);
  const reload=newClient(html,null,overrides);
  assert.match(reload('root.innerHTML'),/Join room 123456/);
  assert.match(reload('ruleSheet();dialog.innerHTML'),/Call a bluff/);
  assert.match(reload('hideSheet();joinSheet();dialog.innerHTML'),/6-digit code/);
  reload('hideSheet();switchLanguage()');
  assert.match(reload('root.innerHTML'),/加入房间 123456/);
  const blocked=newClient(html,null,{localStorage:{getItem(){throw Error()},setItem(){throw Error()}}});
  assert.match(blocked('switchLanguage();root.innerHTML'),/Create room/);
  assert.match(blocked('networkError(Error("建房次数过多，请在 14 秒后重试"))'),/14s/);
  assert.match(blocked('networkError(Error("游戏已更新，请刷新页面后重新开房"))'),/Refresh/);
  assert(blocked('isClosed(Error("游戏已更新，请刷新页面后重新开房"))'));
});

test('切换语言不请求服务器，不改动选牌、加倍、座位、轮询或倒计时',async()=>{
  const html=read('src/server/generated/current.html','utf8');
  const calls=[];
  const run=newClient(html,null,{fetch:async(_,o)=>{
    calls.push(JSON.parse(o.body));
    return {ok:true,status:200,json:async()=>respond(calls.at(-1),clientTime)};
  }});
  try{
    await run("enter('create')");
    const room=run('state.code');
    await run("clickOp('language')");
    assert.match(run('root.innerHTML'),/Scan to join/);
    assert.match(run('shareSheet();dialog.innerHTML'),/Copy code/);
    run('hideSheet()');
    assert.equal(run('state.code'),room);
    assert.equal(calls.length,1);
    await run("act('bot')");await run("act('double')");await run("act('start')");
    if(!run('state.me===state.turn')){clientTime+=2600;await run('sync()')}
    assert(run('state.me===state.turn'));
    await run("clickOp('select',0)");await run("clickOp('boost')");
    run('const previous={state,link,clock,pollTimer,selected,boost,seat:getResume().key}');
    const count=calls.length;
    await run("clickOp('language')");
    assert.match(run('root.innerHTML'),/已加倍/);
    assert.match(run('root.innerHTML'),/出 1 张/);
    await run("clickOp('language')");
    assert.match(run('root.innerHTML'),/Doubled/);
    assert.match(run('root.innerHTML'),/Play 1 (ace|king|queen)/);
    assert(run('previous.state===state&&previous.link===link&&previous.clock===clock&&previous.pollTimer===pollTimer&&previous.selected===selected&&boost&&getResume().key===previous.seat'));
    assert.equal(calls.length,count);
    assert(calls.every(q=>!('language' in q)));
  }finally{await run("act('leave')");run('stop()')}
});

test('同一份牌局记录可用中英文回看，保留玩家名字，只在质疑后公开牌面',async()=>{
  const {q,g}=setup(2);
  const first=q(0,'start').turn;
  g().players[first].name='<豆豆>';
  g().players[first].cards[0]='*';
  const play=q(first,'play',{cards:[0]});
  assert.deepEqual(Object.keys(play.log[0]).sort(),['face','kind','n','seal','who']);
  const challenge=q(play.turn,'check');
  const run=newClient(page.toString(),null);
  run('state='+JSON.stringify(challenge)+';link={info:{mode:"solo"}};render()');
  await run("clickOp('log')");
  assert.match(run('dialog.innerHTML'),/&lt;豆豆&gt; 声称打出 1 张/);
  run('hideSheet();switchLanguage()');
  assert.match(run('root.innerHTML'),/No bluff!|win[s]?!/);
  await run("clickOp('log')");
  assert.match(run('dialog.innerHTML'),/&lt;豆豆&gt; claimed 1 (ace|king|queen)/);
  assert.match(run('dialog.innerHTML'),/JOKER/);
  assert.doesNotMatch(run('dialog.innerHTML'),/质疑|声称|<豆豆>/);
  assert.throws(()=>run('verified({...state,log:[{...state.log[1],cards:["A"]}]},state.code)'),/房间数据无效/);
});

class MockPeer extends EventEmitter{
  constructor(id){super();this.id=id??Math.random();pages.set(this.id,this);queueMicrotask(()=>{this.open=true;this.emit('open')})}
  connect(id){
    const a=new EventEmitter(),b=new EventEmitter();
    for(const [one,two] of [[a,b],[b,a]]){
      one.send=x=>queueMicrotask(()=>two.emit('data',JSON.parse(JSON.stringify(x))));
      one.close=()=>{one.open=false;two.open=false;one.emit('close');two.emit('close')}
    }
    queueMicrotask(()=>{pages.get(id).emit('connection',b);a.open=b.open=true;a.emit('open');b.emit('open')});return a;
  }
  destroy(){pages.delete(this.id);this.destroyed=true}
}
for(const kind of ['lan','peer'])test(kind+' 四个隔离页面的房间协议与界面流程（模拟传输）',async()=>{
  const html=kind==='lan'?page.toString():read('release/'+v+'/PuppyBluff-'+v+'.html','utf8');
  const clients=names.map((name,i)=>{let run=newClient(html,MockPeer);run('nick=animals['+i+'];av='+i);return run});
  clients[1]('switchLanguage()');clients[3]('switchLanguage()');
  const host=clients[0];await host("enter('create')");const code=host('state.code');
  for(let i=1;i<4;i++)await clients[i]("enter('join','"+code+"')");
  await host('sync()');assert.equal(host('state.players.length'),4);
  assert.match(host('root.innerHTML'),/等牌友入座/);
  assert.match(clients[1]('root.innerHTML'),/Waiting room/);
  host('shareSheet();hideSheet();ruleSheet();hideSheet()');
  await host("act('start')");
  let count=0;
  while(++count<130){
    await Promise.all(clients.map(c=>c('sync()')));
    const phase=host('state.phase');for(let c of clients)assert.equal(c('state.phase'),phase);
    assert(clients.every(c=>!c('root.innerHTML.includes("undefined")')));
    assert.match(host('state.log.map(formatLog).join(" ")'),/轮|质疑|声称/);
    assert.doesNotMatch(clients[1]('state.log.map(formatLog).join(" ")'),/\p{Script=Han}/u);
    if(phase==='end')break;
    if(phase==='show'){clientTime+=host('state.drawLeft')+1;await host("act('next')");continue}
    const active=clients[host('state.turn')];
    if(active('state.last'))await active("act('check')");
    else await active("act('play',{cards:[0,1]})");
  }
  assert.equal(host('state.phase'),'end');clientTime+=host('state.drawLeft')+1;await host("act('reset')");assert.equal(host('state.phase'),'lobby');
  for(let c of clients.reverse())c('stop()');
});
test('离线练习能直接进入牌局',async()=>{
  const run=newClient(page.toString(),null);await run("enter('practice')");
  assert.equal(run('state.phase'),'play');assert(run('state.players[1].bot'));run('stop()')
});
test('启动器处理首页、扫码房间和请求来源（模拟 HTTP 接口）',()=>{
  const cmd=read('release/'+v+'/PuppyBluff-'+v+'.command','utf8');
  const script=cmd.split("<<'PUPPY_GAME'\n")[1].split('\nPUPPY_GAME')[0];
  const loader=createRequire(import.meta.url);
  let serveURL,handler;
  vm.runInNewContext(script,{
    module:{exports:{}},Buffer,process:{platform:'darwin'},setInterval(){return {unref(){}}},
    console:{log(){},error(){assert.fail('启动失败')}},
    require:(m)=>{
      if(m==='node:os')return {networkInterfaces:()=>({en0:[{address:'192.168.1.12',family:'IPv4'}]})};
      if(m==='node:child_process')return {execFile:(_,a)=>{serveURL=new URL(a[0])}};
      if(m==='node:http')return {createServer(fn){handler=fn;return {on(){},listen(_p,ip,cb){assert.equal(ip,'192.168.1.12');cb()},address(){return {port:9012}}}}};
      return loader(m);
    }
  });
  assert.equal(serveURL.hash,'#scan');
  assert(serveURL.pathname.startsWith('/'+v+'/'));
  function hit(q,origin){
    const req=Object.assign(new EventEmitter(),{url:serveURL.pathname+(q?'turn':''),method:q?'POST':'GET',headers:{host:serveURL.host,origin,'content-type':'application/json'},setEncoding(){}});
    let r={};handler(req,{writeHead(status){r.status=status},end(d){r.out=d}});
    if(q){req.emit('data',JSON.stringify(q));req.emit('end')}
    return r
  }
  assert.equal(hit().out.toString(),page.toString());
  assert.equal(hit({},'https://other.example').status,403);
  const send=(i,op,rev)=>JSON.parse(hit({op,code,key:keys[i],av:i,name:names[i],rev},serveURL.origin).out);
  send(0,'create');let s=send(1,'join');
  s=send(0,'start',s.rev);assert.equal(s.hand.length,5);assert.equal(s.players.length,2);
  assert(!JSON.stringify(s).includes(keys[1]))
});
test('JOKER 算真牌，加倍抽签逐根判定，最后一根签多展示一秒且不可提前跳过',()=>{
  for(const [numbers,draws,out] of [[[0],1,true],[[.8,0],2,true],[[.9,.9],2,false]]){
    let rolls=[];
    const make=vm.runInNewContext('('+read('src/engine.js','utf8')+')',{crypto:{
      getRandomValues:arr=>{arr[0]=Math.floor((rolls.shift()??.4)*2**32);return arr}
    }});
    const room=make();
    const send=(i,op,extra={},t=5000)=>room.exchange({op,code,key:keys[i],name:names[i],av:i,rev:room.snapshot()?.rev,...extra},t);
    send(0,'create');send(1,'join');send(2,'join');send(0,'double');
    const a=send(0,'start').turn;
    room.snapshot().players[a].cards[0]='*';
    const b=send(a,'play',{cards:[0],seal:true}).turn;
    rolls=numbers.slice();
    const s=send(b,'check');
    assert(s.log[0].cards.includes('JOKER'));assert.equal(s.result.loser,b);
    assert.equal(s.result.draws,draws);assert.equal(s.result.out,out);
    const oldDuration=draws===1?3920:6680;
    assert.equal(s.drawLeft,oldDuration+1000);
    assert.equal(s.leftMs-s.drawLeft,6300);
    assert.equal(send(0,'sync',{},5000+oldDuration).drawLeft,1000);
    assert.throws(()=>send(0,'next',{},5000+s.drawLeft-1),/等签/);
    assert.equal(send(0,'next',{},5000+s.drawLeft).round,2)
  }
});

test('签面停留与服务端解锁同步，连抽节奏不变，重连只展示剩余时间',()=>{
  for(const [draws,remaining,starts] of [
    [1,4920,[900]], [2,7680,[900,3660]], [2,500,[-3520]]
  ]){
    const timers=[],origins=[];
    const run=newClient(page.toString(),null,{
      origins,setTimeout:(fn,ms)=>timers.push({fn,ms})
    });
    // Use the real client scheduler. Stand in for the SVG and capture each start time.
    run(`
      const cup={isConnected:true},line={dataset:{}};
      const lookup=document.getElementById;
      document.getElementById=id=>id==='drawCup'?cup:id==='drawLine'?line:lookup(id);
      animateCup=(stage,count,bad,origin)=>origins.push(origin-Date.now());
      refreshDraw=()=>{};
      render=()=>{if(stageId)playDraw(state.result)};
      link={};
      accept({phase:'show',code:'123456',round:1,rev:4,players:[],leftMs:${remaining}+6300,
        drawLeft:${remaining},result:{draws:${draws},before:0,out:false}});
    `);
    if(starts.length===2){
      const second=timers.shift();
      assert.equal(second.ms,3660);
      second.fn();
    }
    assert.deepEqual(origins,starts);
    assert.equal(timers.length,1);
    assert.equal(timers[0].ms,remaining);
    assert(run('stageId'));
    timers[0].fn();
    assert.equal(run('stageId'),'');
  }
});

test('公网大厅空闲 10 分钟，四台手机的定时同步从 2180 次降至 492 次（零延迟模拟）',async()=>{
  const html=read('src/server/generated/current.html','utf8');
  const timers=new Map();
  let serial=0, requests=0;
  const clients=names.map((name,i)=>{
    const run=newClient(html,null,{
      setTimeout(fn,ms){timers.set(++serial,{fn,at:clientTime+ms});return serial},
      clearTimeout(id){timers.delete(id)},
      fetch:async(path,opts)=>{
        assert.equal(path,'/'+v+'/turn');
        requests++;
        return {ok:true,status:200,json:async()=>respond(JSON.parse(opts.body),clientTime)};
      }
    });
    run('nick=animals['+i+'];av='+i);
    return run;
  });
  const host=clients[0];
  try{
    await host("enter('create')");
    for(const client of clients.slice(1))await client("enter('join','"+host('state.code')+"')");
    // All seats start at the same revision. Do not count admission or catch-up.
    for(const client of clients.slice(0,-1))await client('sync()');
    assert(clients.every(c=>c('state.players.length')===4));
    requests=0;
    const end=clientTime+600_000;
    while(true){
      assert.equal(timers.size,4);
      const [id,{fn,at}]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      if(at>end)break;
      timers.delete(id);clientTime=at;
      await fn();
    }
    assert.equal(requests,492);
    assert.equal(4*Math.floor(600_000/1100),2180);
    host('document.hidden=true;resumePolling()');
    assert.equal(timers.size,3);
    await host('document.hidden=false;sync()');
    assert.equal(requests,493);
    await host("act('double')");
    assert.equal(requests,494); // Action response already includes the latest state.
    assert.equal(timers.get(host('pollTimer')).at-clientTime,1500);
    for(const client of clients.slice().reverse())await client("act('leave')");
    assert.equal(timers.size,0);
  }finally{for(const client of clients)client('stop()')}
});

test('公网同步尊重 Retry-After，连续错误退避，恢复时加速，到期清空重连座位',async()=>{
  const html=read('src/server/generated/current.html','utf8');
  let requests=0, fail=false;
  const run=newClient(html,null,{Response,
    fetch:async(_,o)=>{
      requests++;
      if(fail==='limited')return Response.json({error:'请求过于频繁',scope:'turn'},{status:429,headers:{'Retry-After':'7'}});
      if(fail==='expired')return Response.json({error:'房间已关闭',code:'ROOM_CLOSED'});
      if(fail)throw Error('NetworkError');
      return Response.json(respond(JSON.parse(o.body),clientTime));
    }
  });
  try{
    await run("enter('create')");
    fail='limited';await run('sync()');
    assert.equal(run('retryAt.turn-Date.now()'),7000);
    await run('sync()');assert.equal(requests,2);
    clientTime+=7000;
    fail=true;await run('sync()');
    assert.equal(run('errCount'),2);
    assert.equal(run('pollDelay(state,unchanged,errCount)'),4000);
    assert.equal(run('pollDelay(state,unchanged,18)'),16000);
    fail=false;await run('sync()');
    assert.equal(run('errCount'),0);
    fail='expired';await run('sync()');
    assert.equal(run('state'),null);
    assert.equal(run('getResume()'),null);
    assert(run('root.innerHTML.includes("创建房间")'));
  }finally{run('stop()')}
});

test('轮到自己时减速，接近回合截止时间时及时同步',()=>{
  const run=newClient(read('src/server/generated/current.html','utf8'),null);
  assert.equal(run("pollDelay({phase:'play',turn:0,me:0,leftMs:52000},0,0)"),3500);
  assert.equal(run("pollDelay({phase:'play',turn:1,me:0,leftMs:52000},0,0)"),1100);
  assert.equal(run("pollDelay({phase:'play',turn:1,me:0,leftMs:350},8,0)"),400);
  assert.equal(run("pollDelay({phase:'show',drawLeft:1200,leftMs:7500},0,0)"),1250);
  assert.equal(run("pollDelay({phase:'end'},0,0)"),5000);
});
