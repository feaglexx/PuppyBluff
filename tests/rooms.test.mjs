import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {turn} from '../src/server/rooms.ts';
import {checkBurst, IDLE_MS, ROOM_LIMIT} from '../src/server/limits.ts';

const edition=readFileSync('release/VERSION','utf8').trim();
const hostKey='a'.repeat(32), visitorKey='b'.repeat(32);
const seedTime=1_800_000_000_000;
function request(ip,body) {
  const headers={'content-type':'application/json','cf-connecting-ip':ip};
  return new Request('https://game.example/'+edition+'/turn',{method:'POST',headers,body:JSON.stringify(body)});
}

// Use the actual migrations in a disposable SQLite database. D1 executes
// statements in a batch in one transaction, including the conditional INSERT.
function setup(t) {
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const path='src/server/db/migrations/';
  for(const name of readdirSync(path).filter(n=>n.endsWith('.sql')).sort()){
    sql.exec(readFileSync(path+name,'utf8'));
  }
  let now=seedTime;
  t.mock.method(Date,'now',()=>now);
  const db={
    prepare(text){
      const statement=sql.prepare(text);
      return {bind(...args){
        return {
          first:async()=>statement.get(...args)??null,
          run:()=>({meta:statement.run(...args)})
        };
      }};
    },
    async batch(commands){
      sql.exec('BEGIN');
      try {
        const results=commands.map(c=>c.run());
        sql.exec('COMMIT');
        return results;
      } catch(e){sql.exec('ROLLBACK');throw e}
    }
  };
  const secret=randomUUID();
  async function send(op,{ip='192.0.2.1',code='271828',key=hostKey,...args}={}) {
    const req=request(ip,{op,code,key,name:'Mochi',av:0,...args});
    const response=await turn(req,db,edition,secret);
    return {status:response.status,retry:response.headers.get('Retry-After'),...await response.json()};
  }
  const row=()=>sql.prepare('SELECT revision, expires FROM puppy_rooms WHERE id=?').get(edition+':271828');
  return {sql,db,send,row,advance:ms=>{now+=ms}};
}

test('短时高频请求会进入冷却，页面、牌局和其他 IP 独立计数',t=>{
  const {advance}=setup(t);
  const req=request('192.0.2.100',{});
  for(let i=0;i<30;i++)assert.equal(checkBurst(req,'turn'),null);
  const denied=checkBurst(req,'turn');
  assert.equal(denied.status,429);
  assert.equal(denied.headers.get('Retry-After'),'1');
  assert.equal(checkBurst(req,'page'),null);
  assert.equal(checkBurst(request('192.0.2.101',{}),'turn'),null);
  advance(1000);
  assert.equal(checkBurst(req,'turn'),null);
});

test('D1 同分钟最多 6 次建房、30 次加入，换分钟恢复，入座和同步互不挤占',async t=>{
  const {send,advance,sql}=setup(t);
  const attempts=await Promise.all(Array.from({length:8},(_,i)=>send('create',{code:String(200000+i)})));
  assert.equal(attempts.filter(r=>r.status===200).length,6);
  const rejected=attempts.filter(r=>r.status===429);
  assert.equal(rejected.length,2);
  assert(rejected.every(r=>r.retry==='60'&&r.scope==='create'));
  const code=attempts.find(r=>r.status===200).code;
  for(let i=0;i<30;i++)assert.equal((await send('join',{code,key:visitorKey})).status,200);
  assert.equal((await send('join',{code,key:visitorKey})).status,429);
  assert.equal((await send('sync',{code,key:visitorKey})).players.length,2);
  assert.equal((await send('create',{ip:'192.0.2.2'})).status,200);
  const counters=sql.prepare('SELECT * FROM puppy_admission').all();
  assert.equal(counters.length,3);
  assert(counters.every(c=>/^[0-9a-f]{32}$/.test(c.bucket)));
  advance(60_000);
  assert.equal((await send('create',{code:'350000'})).status,200);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM puppy_admission').get().n,1);
});

test('并发争抢最后一个房间不会超额，已有牌桌仍可入座，最后一人退出释放名额',async t=>{
  const {send,sql}=setup(t);
  const seed=sql.prepare("INSERT INTO puppy_rooms VALUES (?, '{}', 1, ?)");
  for(let i=0;i<ROOM_LIMIT-1;i++)seed.run(edition+':'+(300000+i),seedTime+IDLE_MS);
  seed.run('v0.0:123456',seedTime+IDLE_MS);
  seed.run(edition+':123456',seedTime);
  const attempts=await Promise.all(['123456','123457','123458'].map(code=>send('create',{code})));
  assert.equal(attempts.filter(r=>r.status===200).length,1);
  assert.equal(attempts.filter(r=>r.status===503&&r.code==='ROOM_LIMIT').length,2);
  const code=attempts.find(r=>r.status===200).code;
  assert.equal((await send('join',{code,key:visitorKey})).players.length,2);
  assert((await send('leave',{code,key:visitorKey})).bye);
  assert.equal((await send('create')).code,'ROOM_LIMIT');
  assert((await send('leave',{code})).bye);
  assert.equal((await send('create')).phase,'lobby');
});

test('同步、重放与超时托管不续期，真人操作续期，到期后旧座位失效',async t=>{
  const {send,advance,row}=setup(t);
  const initial=await send('create');
  assert.equal(initial.phase,'lobby');
  const before=row();
  advance(4000); await send('sync'); assert.deepEqual(row(),before);
  advance(5000); await send('sync');
  assert(row().revision>before.revision);
  assert.equal(row().expires,before.expires);
  advance(10_000);await send('create');
  assert.equal(row().expires,before.expires);
  const joined=await send('join',{key:visitorKey});
  assert.equal(row().expires,before.expires+19_000);
  advance(5000);await send('join',{key:visitorKey});
  assert.equal(row().expires,before.expires+19_000);
  const started=await send('start',{rev:joined.rev});
  assert.equal(row().expires,before.expires+24_000);
  advance(56_000);
  assert((await send('sync')).rev>started.rev);
  assert.equal(row().expires,before.expires+24_000);
  advance(IDLE_MS-56_000);
  assert.equal((await send('sync')).code,'ROOM_CLOSED');
  assert.equal(row(),undefined);
  assert.equal((await send('create',{key:visitorKey})).phase,'lobby');
  assert.match((await send('sync')).error,/失效/);
});

test('错误请求不会写入计数器或房间',async t=>{
  const {db,send,sql}=setup(t);
  const bad=await turn(request('192.0.2.2',{x:'大'.repeat(1200)}),db,edition);
  assert.equal(bad.status,413);
  assert.match((await send('create',{code:'abc'})).error,/无效/);
  assert.equal(sql.prepare('SELECT count(*) AS n FROM puppy_admission').get().n,0);
});
