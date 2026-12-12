// Exercise the public API with four disposable seats, then close the table.
import assert from 'node:assert/strict';
import {randomBytes,randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';
const v=readFileSync('release/VERSION','utf8').trim();
const base=new URL('/'+v+'/',process.argv[2]||'http://127.0.0.1:8787');
const code=String(randomInt(100000,1000000));
const keys=Array.from({length:5},()=>randomBytes(16).toString('hex'));
const names=['Mochi','Cookie','Devil','Wallaby','第五人'];
const seats=new Map();
async function send(i,op,data={}){
  const resp=await fetch(new URL('turn',base),{method:'POST',headers:{'Content-Type':'application/json','Origin':base.origin},body:JSON.stringify({code,key:keys[i],op,name:names[i],av:i,...data}),signal:AbortSignal.timeout(12000)});
  if(!resp.ok)throw Error('HTTP '+resp.status+' '+op);
  let v=await resp.json();if(!v.error&&['create','join'].includes(op))seats.set(v.me,i);
  return v
}
async function ok(i,op,data){
  const r=await send(i,op,data);
  assert(!r.error,op+': '+r.error);
  if(r.players)assert(r.players.every(p=>!('cards' in p||'key' in p)));
  return r
}
const registry = JSON.parse(readFileSync('release/versions.json','utf8'));
const paths = ['/', '/index.html', '/default-v1.0.html', '/'+v, '/'+v+'/index.html'];
for (const ver of Object.keys(registry)) {
  if (ver !== v) paths.push('/'+ver+'/', '/'+ver+'/index.html');
}
await Promise.all(paths.map(async path => {
  const old = new URL(path+'?room='+code,base);
  const resp = await fetch(old,{redirect:'manual',signal:AbortSignal.timeout(12000)});
  assert.equal(resp.status,302,path);
  assert.equal(new URL(resp.headers.get('location'),base).href,base.href+old.search,path);
}));
console.log('首页和历史入口均跳转到最新版，邀请参数保留');
const page=await fetch(base,{signal:AbortSignal.timeout(9000)});
assert(page.ok);
const src=await page.text();
assert(src.includes(' · '+v+'</title>')&&src.includes('content="cloud"')&&src.includes('JOKER')&&src.includes('试摇签筒'));
assert(src.includes('Switch to English')&&src.includes('切换到中文')&&src.includes('Call bluff!'));
console.log('匿名双语入口可用',page.url);
try{
  await ok(0,'create');
  await Promise.all([1,2,3].map(i=>ok(i,'join')));
  const all=await ok(0,'sync');assert.equal(all.players.length,4);
  assert.match((await send(4,'join')).error,/已满/);
  console.log('三位朋友并发入座成功，第五位被拒绝');
  const started=await ok(0,'start',{rev:all.rev});
  const hands=await Promise.all([0,1,2,3].map(i=>ok(i,'sync')));
  const cards=hands.flatMap(h=>h.hand);assert.equal(cards.length,20);assert.equal(cards.filter(c=>c==='*').length,2);
  const a=seats.get(started.turn);
  const play=await ok(a,'play',{rev:started.rev,cards:[0,1]});assert(!('cards' in play.last));
  assert.equal(play.log[0].kind,'play');
  assert(!('cards' in play.log[0]));
  const b=seats.get(play.turn);
  const challenge=await ok(b,'check',{rev:play.rev});
  assert.equal(challenge.drawLeft,4920);
  assert.equal(challenge.leftMs-challenge.drawLeft,6300);
  const states=await Promise.all([0,1,2,3].map(i=>ok(i,'sync')));
  for(const s of states){
    assert.deepEqual(s.result,challenge.result);
    assert.deepEqual(s.log,challenge.log);
  }
  assert.deepEqual(challenge.log[0].cards,challenge.result.cards.map(c=>c==='*'?'JOKER':c));
  assert.deepEqual(challenge.result.cards,hands[a].hand.slice(0,2));
  console.log('手牌与翻牌校验通过，四个客户端的落签结果一致');
  const early=await send(0,'next',{rev:challenge.rev});
  if(challenge.drawLeft>0&&states[0].drawLeft>500)assert.match(early.error||'',/等签/);
  if(early.error){
    await new Promise(r=>setTimeout(r,challenge.drawLeft+100));
    const s=await ok(0,'sync');
    if(s.phase==='show')assert.equal((await ok(0,'next',{rev:s.rev})).round,2);
  }
  console.log('第二轮正常进入');
}finally{
  for(const i of [...seats.values()].reverse())await send(i,'leave').catch(()=>{});
  if(seats.size)assert.match((await send(0,'sync')).error,/不存在|失效/);
  console.log('测试房间已关闭')
}
