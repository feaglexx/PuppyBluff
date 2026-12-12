import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {Script} from 'node:vm';
const read=x=>fs.readFileSync(x,'utf8'),write=fs.writeFileSync;
const v=read('release/VERSION').trim();
if(!/^v[1-9]\d*\.\d+(?:\.\d+)?$/.test(v))throw Error('无效的版本号');
const release='release/'+v;
fs.mkdirSync(release,{recursive:true});
let source=read('src/client/page.html');
for(const [key,file] of Object.entries({
  STYLE:'client/style.css', ENGINE:'engine.js', I18N:'client/i18n.js', QR:'client/qr.js',
  NET:'client/net.js', POLL:'client/poll.js', DRAW:'client/draw.js', UI:'client/ui.js'
}))
 source=source.replace('/*'+key+'*/',()=>read('src/'+file));
for(const asset of ['puppies','avatars'])
 source=source.replace('@@'+asset.toUpperCase()+'@@',fs.readFileSync('src/client/assets/'+asset+'.webp').toString('base64'));
source=source.replaceAll('@@VER@@',v).replaceAll('@@NET@@',v.replaceAll('.','-'));
if(source.includes('@@'))throw Error('资源未打包');
new Script(source.match(/<script>([\s\S]+)<\/script>/)[1]);
const htmlName='PuppyBluff-'+v+'.html',starter='PuppyBluff-'+v+'.command';
const local=source.replace('name="match" content="internet"','name="match" content="local"');
const registry='release/versions.json';
const versions=fs.existsSync(registry)?JSON.parse(read(registry)):{};
const hash=x=>createHash('sha256').update(x).digest('hex');
// zlib output can differ by platform. Reuse the exact published bytes only
// after verifying both the archived launcher and its uncompressed page.
let payload;
if(versions[v]){
  const original=read(release+'/'+starter);
  if(hash(original)!==versions[v].mac)throw Error(v+' 的启动器与归档不一致');
  payload=original.match(/gunzipSync\(Buffer\.from\('([A-Za-z0-9+/=]+)','base64'\)\)/)?.[1];
  if(!payload || gunzipSync(Buffer.from(payload,'base64')).toString()!==local)
    throw Error(v+' 已发布，修改游戏前请先更新 release/VERSION。');
}else payload=gzipSync(local,{level:9}).toString('base64');
const server=read('src/server/lan.cjs').replace('@@ENGINE@@',()=>read('src/engine.js')).replace('@@ZIP@@',payload).replace('@@VER@@',v);
new Script(server);
const cmd=`#!/bin/zsh
# 汪汪酒馆 ${v}，只启动局域网牌桌。按 Control + C 停止。
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "本机缺少 Node.js，请安装 Node.js 18 或以上版本。"
  read "?回车退出"
  exit 1
fi
exec node - <<'PUPPY_GAME'
${server.replace('if(require.main===module)serve(hostIP());','serve(hostIP());')}
PUPPY_GAME
`;
const revision={entry:'/'+v+'/',htmlName,starter,html:hash(source),mac:hash(cmd),server:hash(server)};
if(versions[v]&&JSON.stringify(versions[v])!==JSON.stringify(revision))
  throw Error(v+' 已发布，修改游戏前请先更新 release/VERSION。');
if(!versions[v]){
  const number=s=>s.slice(1).split('.').map(Number).concat(0);
  for(const old of Object.keys(versions)){
    const a=number(old),b=number(v);
    if((b[0]-a[0]||b[1]-a[1]||b[2]-a[2])<=0)throw Error('请使用更高版本号');
  }
}
for(const [ver,meta] of Object.entries(versions)){
  if(ver===v)continue;
  const html=read('release/'+ver+'/'+meta.htmlName);
  if(hash(html)!==meta.html)throw Error(ver+' 的网页与归档不一致');
  if(hash(fs.readFileSync('release/'+ver+'/'+meta.starter))!==meta.mac)throw Error(ver+' 的启动器与归档不一致');
}
write(release+'/'+starter,cmd,{mode:0o755});fs.chmodSync(release+'/'+starter,0o755);
write(release+'/'+htmlName,source);
write(release+'/lan.cjs',server);
fs.mkdirSync('src/server/generated',{recursive:true});
write('src/server/generated/current.html',source.replace('name="match" content="internet"','name="match" content="cloud"'));
write('src/server/generated/game.mjs','export '+read('src/engine.js'));
if(process.argv.includes('--record')){
  versions[v]=revision;
  write(registry,JSON.stringify(versions,null,2)+'\n');
}
console.log('已打包',v,Buffer.byteLength(source),'bytes');

