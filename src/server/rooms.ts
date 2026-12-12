import { makeTable } from './generated/game.mjs';
import { checkAdmission, IDLE_MS, ROOM_LIMIT } from './limits.ts';

const actions = new Set(['create','join','sync','start','bot','double','play','check','next','reset','leave','take','remove']);
const reply = (value:unknown,status=200) => Response.json(value,{status,headers:{
  'cache-control':'no-store, private','x-content-type-options':'nosniff','referrer-policy':'no-referrer'
}});
const closed = () => reply({error:'房间不存在或已关闭，请重新开房', code:'ROOM_CLOSED'});
interface Snapshot { state:string; revision:number; expires:number }
async function fingerprint(key:string):Promise<string>{
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return [...new Uint8Array(digest).slice(0,16)].map(v=>v.toString(16).padStart(2,'0')).join('');
}

async function readBody(req:Request) {
  const max = 2048;
  if (Number(req.headers.get('Content-Length')) > max) return null;
  const reader = req.body?.getReader();
  if (!reader) return '';
  const buffer = new Uint8Array(max);
  let length = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) return new TextDecoder().decode(buffer.subarray(0, length));
    if (length + value.byteLength > max) {
      await reader.cancel();
      return null;
    }
    buffer.set(value, length);
    length += value.byteLength;
  }
}

// Expiry and capacity are checked inside the same D1 transaction as insertion.
// The time predicate releases idle slots even before physical cleanup catches up.
async function openRoom(db:D1Database, edition:string, id:string, state:string, now:number) {
  const [, inserted] = await db.batch([
    db.prepare(`DELETE FROM puppy_rooms WHERE id IN
       (SELECT id FROM puppy_rooms WHERE expires <= ? ORDER BY expires LIMIT 100)`).bind(now),
    db.prepare(`INSERT INTO puppy_rooms (id, state, revision, expires)
      SELECT ?, ?, 1, ? WHERE
        (SELECT count(*) FROM puppy_rooms WHERE expires > ? AND id GLOB ?) < ?
      ON CONFLICT(id) DO UPDATE SET state=excluded.state, revision=revision+1,
        expires=excluded.expires WHERE expires <= ?`)
      .bind(id, state, now + IDLE_MS, now, edition + ':*', ROOM_LIMIT, now)
  ]);
  return inserted.meta.changes === 1;
}

export async function turn(req:Request,db:D1Database|undefined,edition:string,secret?:string){
  if(!db)return reply({error:'牌桌暂时无法连接'},503);
  if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json')
      ||req.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'请求无效'},403);
  let data;
  try {
    const body=await readBody(req);
    if(body===null)return reply({error:'请求太长'},413);
    data=JSON.parse(body);
  }catch{return reply({error:'请求无效'},400)}
  if(!data||typeof data.code!=='string'||!/^\d{6}$/.test(data.code)
    ||typeof data.key!=='string'||!/^[a-f0-9]{32}$/.test(data.key)||!actions.has(data.op))
    return reply({error:'房间号或操作无效'});

  const id=edition+':'+data.code;
  try{
    if(data.op==='create'||data.op==='join'){
      const denied=await checkAdmission(req,db,data.op,secret);
      if(denied)return denied;
    }
    const q={...data,key:await fingerprint(data.key)};
    for(let attempt=0;attempt<6;attempt++){
      const row=await db.prepare('SELECT state, revision, expires FROM puppy_rooms WHERE id=?').bind(id).first<Snapshot>();
      const now=Date.now();
      const original=row && row.expires>now ? row : null;
      if(!original && q.op!=='create'){
        if(row){
          await db.prepare('DELETE FROM puppy_rooms WHERE id=? AND expires<=?').bind(id,now).run();
          return reply({error:'房间因长时间无人操作已关闭，请重新开房',code:'ROOM_CLOSED'});
        }
        return closed();
      }

      const current=original?JSON.parse(original.state):null;
      const table=makeTable(current);
      const oldRev=current?.rev;
      const member=current?.players.find((p:{key:string})=>p.key===q.key);
      const seen=member?.seen??0;
      let result;
      try {result=table.exchange(q,now)}
      catch(err) {return reply({error:err instanceof Error?err.message:'操作未完成'})}
      const after=table.snapshot() as {rev:number}|null;
      if(!original){
        if(await openRoom(db,edition,id,JSON.stringify(after),now))return reply(result);
        // Another caller may have won this code rather than the last slot.
        const clash=await db.prepare('SELECT 1 FROM puppy_rooms WHERE id=? AND expires>?').bind(id,now).first();
        if(clash)continue;
        return reply({code:'ROOM_LIMIT',error:'酒馆已满，请稍后再开房。已有房间仍可加入。'},503);
      }

      // A heartbeat updates player presence, never the room's idle deadline.
      // Replayed joins/creates and automatic turns are not human actions.
      const passive=q.op==='sync' || q.op==='create' || (q.op==='join' && !!member);
      if(after && passive && oldRev===after.rev && now-seen<8000)return reply(result);
      const saved=after
        ? await db.prepare(`UPDATE puppy_rooms SET state=?, revision=revision+1, expires=?
            WHERE id=? AND revision=? AND expires=?`)
          .bind(JSON.stringify(after),passive?original.expires:now+IDLE_MS,id,original.revision,original.expires).run()
        : await db.prepare('DELETE FROM puppy_rooms WHERE id=? AND revision=? AND expires=?')
          .bind(id,original.revision,original.expires).run();
      if(saved.meta.changes===1)return reply(result);
    }
    return reply({error:'多人同时入座，请再试一次'});
  }catch{return reply({error:'牌桌连接中断，请稍后重试'},503)}
}
