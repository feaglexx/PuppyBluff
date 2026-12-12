import { makeTable } from './generated/game.mjs';

const lifetime = 3 * 60 * 60 * 1000;
const actions = new Set(['create','join','sync','start','bot','double','play','check','next','reset','leave','take','remove']);
const reply = (value:unknown,status=200) => Response.json(value,{status,headers:{
  'cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'no-referrer'
}});

interface Snapshot { state:string; revision:number; expires:number }
async function fingerprint(key:string):Promise<string>{
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return [...new Uint8Array(digest).slice(0,16)].map(v=>v.toString(16).padStart(2,'0')).join('');
}

// A room is a single, versioned D1 row. Revision checks serialize simultaneous joins,
// reconnects, timeouts and player actions across separate Worker instances.
export async function turn(req:Request,db:D1Database|undefined,ctx:ExecutionContext,edition:string){
  if(!db)return reply({error:'牌桌暂时无法连接'},503);
  if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json')
      ||req.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'请求无效'},403);
  if(Number(req.headers.get('Content-Length'))>2048)return reply({error:'请求太长'},413);
  const body=await req.text();
  let data;
  try {data=body.length<=2048&&JSON.parse(body)}catch{}
  if(!data||typeof data.code!=='string'||!/^\d{6}$/.test(data.code)
    ||typeof data.key!=='string'||!/^[a-f0-9]{32}$/.test(data.key)||!actions.has(data.op))
    return reply({error:'房间号或操作无效'});
  const q={...data,key:await fingerprint(data.key)};
  const id=edition+':'+q.code;
  try{
    for(let attempt=0;attempt<6;attempt++){
      const original=await db.prepare('SELECT state, revision, expires FROM puppy_rooms WHERE id=?').bind(id).first<Snapshot>();
      const now=Date.now();
      const live=original&&original.expires>now;
      if(!live&&q.op!=='create')return reply({error:'房间不存在或已关闭'});
      const current=live?JSON.parse(original.state):null;
      const table=makeTable(current);
      const oldRev=current?.rev;
      const seen=current?.players.find((p:{key:string})=>p.key===q.key)?.seen??0;
      let result;
      try {result=table.exchange(q,now)}
      catch(err) {return reply({error:err instanceof Error?err.message:'操作未完成'})}
      const after=table.snapshot() as {rev:number}|null;
      if(after && q.op==='sync' && oldRev===after.rev && now-seen<8000) return reply(result);
      let saved;
      if(!original){
        saved=await db.prepare('INSERT OR IGNORE INTO puppy_rooms (id,state,revision,expires) VALUES (?,?,1,?)')
          .bind(id,JSON.stringify(after),now+lifetime).run();
      }else if(!after){
        saved=await db.prepare('DELETE FROM puppy_rooms WHERE id=? AND revision=?').bind(id,original.revision).run();
      }else{
        saved=await db.prepare('UPDATE puppy_rooms SET state=?, revision=revision+1, expires=? WHERE id=? AND revision=?')
          .bind(JSON.stringify(after),now+lifetime,id,original.revision).run();
      }
      if(saved.meta.changes===1){
        if(q.op==='create')ctx.waitUntil(db.prepare('DELETE FROM puppy_rooms WHERE id IN (SELECT id FROM puppy_rooms WHERE expires<=? LIMIT 100)').bind(now).run());
        return reply(result);
      }
    }
    return reply({error:'多人同时入座，请再试一次'});
  }catch{return reply({error:'牌桌连接中断，请稍后重试'},503)}
}
