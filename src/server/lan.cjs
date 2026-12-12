'use strict';
const http=require('node:http');
const os=require('node:os');
const {execFile}=require('node:child_process');
const {randomBytes,webcrypto}=require('node:crypto');
const crypto=webcrypto;
const {gunzipSync}=require('node:zlib');
const page=gunzipSync(Buffer.from('@@ZIP@@','base64'));
const engine=@@ENGINE@@;
const version='@@VER@@';
const rooms=new Map();
function respond(q,now=Date.now()){
  if(!q||typeof q.code!=='string'||!/^\d{6}$/.test(q.code))throw Error('房间号无效');
  const code=q.code;
  let row=rooms.get(code);
  if(!row&&q.op==='create'){
    if(rooms.size>=200)throw Error('房间太多，请重新启动');
    row={table:engine(),at:now}
  }
  if(!row)throw Error('房间不存在或已关闭');
  const v=row.table.exchange(q,now);
  if(row.table.snapshot()){row.at=now;rooms.set(code,row)}else rooms.delete(code);
  return v
}
function serve(ip){
  const secret=randomBytes(8).toString('hex');
  const path='/'+version+'/'+secret+'/';
  let authority='';
  const srv=http.createServer((req,res)=>{
    function finish(status,type,data){
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store','X-Frame-Options':'DENY'});
      res.end(data)
    }
    if(req.headers.host!==authority||(req.headers.origin&&req.headers.origin!=='http://'+authority))return finish(403,'text/plain','请扫描电脑上的二维码');
    if(req.url===path&&req.method==='GET')return finish(200,'text/html',page);
    if(req.url!==path+'turn'||req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return finish(404,'text/plain','请扫描电脑上的二维码');
    let body='';
    req.setEncoding('utf8');
    req.on('data',s=>{body+=s;if(body.length>2048)req.destroy()});
    req.on('end',()=>{
      try{finish(200,'application/json',JSON.stringify(respond(JSON.parse(body))))}
      catch(e){finish(200,'application/json',JSON.stringify({error:e.message.slice(0,85)}))}
    })
  });
  srv.on('error',e=>{console.error('启动失败。请确认已连上 Wi-Fi，且系统允许此应用在本地网络运行。',e.code);process.exitCode=1});
  srv.listen(0,ip,()=>{
    authority=ip+':'+srv.address().port;
    const url='http://'+authority+path;
    console.log('\n汪汪酒馆 '+version+' 已开启。\n\n手机和 Mac 连接同一 Wi-Fi，扫码或输入以下地址\n\n    '+url+'\n\n游戏中请保持电脑唤醒和此窗口开启。按 Control + C 停止。\n');
    if(ip==='127.0.0.1')console.log('没有检测到可用的局域网。请连接 Wi-Fi 后重新打开。');
    if(process.platform==='darwin')execFile('/usr/bin/open',[url+'#scan'],err=>{if(err)console.log('请在浏览器打开 '+url+'#scan')});
    const cleanup=setInterval(()=>{for(const [id,v] of rooms)if(v.at<Date.now()-3*3600000)rooms.delete(id)},5*60000);
    cleanup.unref()
  })
}
function hostIP(){
  const options=Object.entries(os.networkInterfaces()).flatMap(([name,ips])=>ips.filter(i=>!i.internal&&i.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>({ip:i.address,rank:name==='en0'?3:/^en/.test(name)?2:1})));
  return options.sort((a,b)=>b.rank-a.rank)[0]?.ip||'127.0.0.1'
}
if(require.main===module)serve(hostIP());
module.exports={respond,serve,page};

