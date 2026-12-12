import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {Script} from 'node:vm';
const read=x=>fs.readFileSync(x,'utf8'),write=fs.writeFileSync;
const v=read('VERSION').trim();
if(!/^v[1-9]\d*\.\d+(?:\.\d+)?$/.test(v))throw Error('无效的版本号');
const target='dist/'+v, release='release/'+v;
for(const dir of [target,release])fs.mkdirSync(dir,{recursive:true});
let source=read('src/page.html');
for(const [key,file] of Object.entries({STYLE:'style.css',ENGINE:'engine.js',QR:'qr.js',NET:'net.js',UI:'ui.js'}))
 source=source.replace('/*'+key+'*/',()=>read('src/'+file));
for(const asset of ['puppies','avatars'])
 source=source.replace('@@'+asset.toUpperCase()+'@@',fs.readFileSync('assets/'+asset+'.webp').toString('base64'));
source=source.replaceAll('@@VER@@',v).replaceAll('@@NET@@',v.replaceAll('.','-'));
if(source.includes('@@'))throw Error('资源未打包');
new Script(source.match(/<script>([\s\S]+)<\/script>/)[1]);
const htmlName='PuppyBluff-'+v+'.html',starter='PuppyBluff-'+v+'.command';
const local=source.replace('name="match" content="internet"','name="match" content="local"');
let server=read('src/lan.cjs').replace('@@ENGINE@@',()=>read('src/engine.js')).replace('@@ZIP@@',gzipSync(local,{level:9}).toString('base64')).replace('@@VER@@',v);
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
const registry='versions.json';
const versions=fs.existsSync(registry)?JSON.parse(read(registry)):{};
const hash=x=>createHash('sha256').update(x).digest('hex');
const revision={entry:'/'+v+'/',htmlName,starter,html:hash(source),mac:hash(cmd),server:hash(server)};
if(versions[v]&&JSON.stringify(versions[v])!==JSON.stringify(revision))
  throw Error(v+' 已发布，请先更新 VERSION。旧版入口与文件保持不变。');
if(!versions[v]){
  const number=s=>s.slice(1).split('.').map(Number).concat(0);
  for(const old of Object.keys(versions)){
    const a=number(old),b=number(v);
    if((b[0]-a[0]||b[1]-a[1]||b[2]-a[2])<=0)throw Error('请使用更高版本号');
  }
}
for(const [ver,meta] of Object.entries(versions)){
  if(ver===v)continue;
  const html=read('dist/'+ver+'/index.html');
  if(hash(html)!==meta.html)throw Error(ver+' 的网页与归档不一致');
  fs.mkdirSync('release/'+ver,{recursive:true});
  write('release/'+ver+'/'+meta.htmlName,html);
}
write(release+'/'+starter,cmd,{mode:0o755});fs.chmodSync(release+'/'+starter,0o755);
write(release+'/'+htmlName,source);
write(release+'/lan.cjs',server);
write(target+'/index.html',source);
write('dist/index.html',`<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>汪汪酒馆</title><a href="./${v}/">进入汪汪酒馆 ${v}</a><script>location.replace('./${v}/'+location.hash)</script></html>`);
if(process.argv.includes('--record')){
  versions[v]=revision;
  write(registry,JSON.stringify(versions,null,2)+'\n');
}
console.log('已打包',v,Buffer.byteLength(source),'bytes');

