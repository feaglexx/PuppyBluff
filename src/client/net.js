const network=document.querySelector('meta[name="match"]').content;
const lan=network==='local',cloud=network==='cloud';
const cache={
  get(k){try{return JSON.parse(localStorage.getItem('puppy.@@VER@@.'+k))}catch{return null}},
  set(k,v){try{if(v==null)localStorage.removeItem('puppy.@@VER@@.'+k);else localStorage.setItem('puppy.@@VER@@.'+k,JSON.stringify(v))}catch{}}
};
function token(){return [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function genCode(){return String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)}
function deadline(p,ms,why){
  let timer;
  return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(why)),ms)})]).finally(()=>clearTimeout(timer))
}
function loadPeer(){
  if(window.Peer)return Promise.resolve();
  return deadline(new Promise((ok,no)=>{
    const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
    s.onload=()=>ok();s.onerror=()=>no(Error('联网组件加载失败，请检查网络或使用局域网版'));document.head.append(s);
  }),10000,'联网超时，请检查网络或使用局域网版');
}
function validEvent(e){
  const validName=s=>typeof s==='string'&&s.length<=18;
  if(!e||!validName(e.who))return false;
  switch(e.kind){
    case 'round':return Number.isSafeInteger(e.round)&&['A','K','Q'].includes(e.face);
    case 'play':return [1,2,3].includes(e.n)&&['A','K','Q'].includes(e.face)&&typeof e.seal==='boolean'&&!('cards' in e);
    case 'check':return validName(e.loser)&&typeof e.lie==='boolean'&&typeof e.out==='boolean'&&
      Array.isArray(e.cards)&&[1,2,3].includes(e.cards.length)&&e.cards.every(c=>['A','K','Q','JOKER'].includes(c));
    case 'leave':return true;
    default:return false;
  }
}
// Private hands never appear in shared state. Reject foreign or malformed room messages.
function verified(data,code){
  if(!data||typeof data!=='object'||JSON.stringify(data).length>20000)throw Error('房间数据无效');
  if(data.bye===true)return {bye:true};
  if(data.code!==code||!['lobby','play','show','end'].includes(data.phase)||
      !Number.isSafeInteger(data.rev)||!Number.isSafeInteger(data.round)||
      !Array.isArray(data.players)||data.players.length>4||
      data.players.some(p=>!p||typeof p.name!=='string'||p.name.length>18||!Number.isSafeInteger(p.id)||
        ![0,1,2,3].includes(p.av)||!Number.isInteger(p.n)||p.n<0||p.n>5||!Number.isInteger(p.safe)||p.safe<0||p.safe>5)||
      !data.players.some(p=>p.id===data.me)||!Array.isArray(data.hand)||
      !Array.isArray(data.log)||data.log.length>18||!data.log.every(validEvent)||
      (data.last&&![1,2,3].includes(data.last.n))||
      (data.phase!=='lobby'&&!['A','K','Q'].includes(data.face))||
      (data.result&&(!Array.isArray(data.result.cards)||data.result.cards.length>3))||
      data.hand.length>5||[...data.hand,...(data.result?.cards||[])].some(c=>!['A','K','Q','*'].includes(c)))throw Error('房间数据无效');
  return data
}
// Cooldowns are shared by all attempts on this page. A create/join limit
// never pauses an existing seat's gameplay.
const retryAt={turn:0, create:0, join:0};
async function onlineReply(response,op){
  const data=await response.json().catch(()=>null);
  if(response.status===429){
    const seconds=Math.max(1,Number(response.headers.get('Retry-After'))||data?.retryAfter||1);
    const scope=['create','join'].includes(op)&&data?.scope===op?op:'turn';
    retryAt[scope]=Math.max(retryAt[scope],Date.now()+seconds*1000);
  }
  if(typeof data?.error==='string')throw Error(data.error);
  if(!response.ok||!data)throw Error('牌桌暂时无法连接，请重试');
  return data;
}
function transport(info) {
  const {code,key,mode}=info;
  const host=mode==='host',solo=mode==='solo',useLAN=mode==='lan'||mode==='cloud',remote=mode==='guest';
  const roomID='puppybluff-@@NET@@-'+code;
  const engine=host||solo?makeTable(cache.get('table-'+code+'-'+key)):null;
  let peer=null,channel=null,closed=false,num=0,saved=-1,opening=null;
  const pending=new Map(),connections=new Set();
  function local(q){
    const value=engine.exchange(q);
    if(value.rev!==saved){
      cache.set('table-'+code+'-'+key,engine.snapshot());saved=value.rev;
    }
    return value
  }
  const close=()=>{
    closed=true;
    for(const c of connections){try{c.send({ended:true})}catch{}}
    if(peer)setTimeout(()=>peer.destroy(),120)
  };
  const gone=()=>{for(let item of pending.values())item.no(Error('连接中断，正在重连'));pending.clear()};
  async function connect(){
    if(solo||useLAN)return;
    await loadPeer();
    if(closed)throw Error('已取消');
    if(peer&&!peer.destroyed&&!peer.disconnected&&peer.open&&(host||channel?.open))return;
    if(peer)peer.destroy();
    let current,connection;
    try{
      await deadline(new Promise((ok,no)=>{
        current=new Peer(host?roomID:undefined,{secure:true,debug:0});
        peer=current;
        current.on('error',err=>{
          if(current!==peer)return;
          no(Error(err.type==='unavailable-id'?'房间号正在使用，请稍后重试':err.type==='peer-unavailable'?'没找到这个房间，请确认房主在线':'联机失败，请切换网络或使用局域网版'));
        });
        current.on('disconnected',()=>{
          if(!closed&&current===peer&&host&&!current.destroyed){
            setTimeout(()=>{if(!closed&&current===peer&&current.disconnected&&!current.destroyed)try{current.reconnect()}catch{}},1600)
          }
        });
        current.on('connection',c=>{
          if(!host||closed||connections.size>=12){c.close();return}
          connections.add(c);c.on('close',()=>connections.delete(c));c.on('error',()=>connections.delete(c));
          let bound='';
          c.on('data',msg=>{
            if(closed||!msg||typeof msg!=='object')return;
            try{
              const q=msg.q;
              if(!q||q.code!==code||q.key===key||q.op==='create'||q.op==='take'||typeof q.key!=='string'||(bound&&q.key!==bound)||JSON.stringify(q).length>900)throw Error('请求无效');
              const value=local(q);bound=q.key;
              c.send({num:msg.num,value})
            }catch(e){if(c.open)c.send({num:msg.num,error:e.message})}
          });
        });
        current.on('open',()=>{
          if(closed||current!==peer)return;
          if(host){ok();return}
          connection=current.connect(roomID,{reliable:true,serialization:'json'});
          channel=connection;
          connection.on('open',ok);
          connection.on('close',()=>{if(channel===connection)gone()});
          connection.on('error',()=>{if(channel===connection)gone();no(Error('无法连到房主'))});
          connection.on('data',data=>{
            if(!data||connection!==channel)return;
            if(data.ended){info.ended=true;gone();return}
            const item=pending.get(data.num);
            if(!item)return;
            if(data.error)item.no(Error(data.error));else {try{item.ok(verified(data.value,code))}catch(e){item.no(e)}}
          });
        });
      }),12500,'联机超时，请确认房间号和网络');
    }catch(e){if(current)current.destroy();throw e}
  }
  async function send(action){
    if(info.ended)throw Error('房间已解散');
    const q={...action,key,code};
    if(closed)throw Error('已退出');
    if(useLAN){
      if(cloud){
        const wait=Math.max(retryAt.turn,retryAt[q.op]||0)-Date.now();
        if(wait>0)throw Error('请求过于频繁，请在 '+Math.ceil(wait/1000)+' 秒后重试');
      }
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
      try{
        let resp=await fetch(cloud?'/@@VER@@/turn':'./turn',{method:'POST',body:JSON.stringify(q),headers:{'Content-Type':'application/json'},signal:controller.signal,cache:'no-store'});
        if(cloud)return verified(await onlineReply(resp,q.op),code);
        if(!resp.ok)throw Error('请检查局域网连接');
        const data=await resp.json();
        if(data.error)throw Error(data.error);
        return verified(data,code);
      }finally{clearTimeout(timer)}
    }
    if((host&&!peer)||remote&&!channel?.open){
      if(!opening)opening=connect().finally(()=>opening=null);
      await opening;
    }
    if(!remote)return local(q);
    const id=++num;
    try{
      return await deadline(new Promise((ok,no)=>{
        pending.set(id,{ok,no});
        channel.send({num:id,q})
      }),5500,'等待房主回应超时');
    }catch(e){if(e.message.includes('超时')&&channel)channel.close();throw e}
    finally{pending.delete(id)}
  }
  return {send,close,info};
}
