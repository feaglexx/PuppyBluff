// Version 5-L. Byte mode with a single 108-byte data block and 26 check bytes.
function qr(text) {
  const bytes=Array.from(new TextEncoder().encode(text));
  if(bytes.length>106)return '';
  const bits=[],push=(n,l)=>{for(let i=l-1;i>=0;i--)bits.push((n>>i)&1)};
  push(4,4);push(bytes.length,8);
  for(let b of bytes)push(b,8);push(0,4);
  for(let i=0;bits.length<864;i++)push(i%2?17:236,8);
  function mul(a,b){let r=0;for(;b;b>>=1){if(b&1)r^=a;a<<=1;if(a&256)a^=285}return r}
  let gen=[1],root=1;
  for(let i=0;i<26;i++){
    let d=[...gen,0];gen.forEach((c,k)=>d[k+1]^=mul(root,c));gen=d;root=mul(root,2);
  }
  const ecc=Array(26).fill(0);
  for(let i=0;i<bits.length;i+=8){
    let b=bits.slice(i,i+8).reduce((v,a)=>v*2+a,0)^ecc.shift();ecc.push(0);
    for(let j=0;j<26;j++)ecc[j]^=mul(gen[j+1],b);
  }
  ecc.forEach(b=>push(b,8));
  const n=37,m=Array.from({length:n},()=>Array(n).fill(null));
  function box(x,y,w,pred){
    for(let i=-w;i<=w;i++)for(let j=-w;j<=w;j++)
      if(m[y+i]&&x+j>=0&&x+j<n)m[y+i][x+j]=+pred(Math.max(Math.abs(i),Math.abs(j)));
  }
  for(let i=0;i<n;i++)m[6][i]=m[i][6]=1-(i&1);
  for(let [x,y] of [[3,3],[33,3],[3,33]])box(x,y,4,d=>d!==4&&d!==2);
  box(30,30,2,d=>d!==1);
  const bit=i=>(0x77c4>>i)&1;
  for(let i=0;i<=5;i++)m[i][8]=bit(i);
  m[7][8]=bit(6);m[8][8]=bit(7);m[8][7]=bit(8);
  for(let i=9;i<15;i++)m[8][14-i]=bit(i);
  for(let i=0;i<8;i++)m[8][n-i-1]=bit(i);
  for(let i=8;i<15;i++)m[n-15+i][8]=bit(i);
  m[n-8][8]=1;
  let k=0,up=true;
  for(let r=n-1;r>0;r-=2){
    if(r===6)r--;
    for(let t=0;t<n;t++){
      let y=up?n-t-1:t;
      for(let x=r;x>=r-1;x--)if(m[y][x]===null)m[y][x]=(bits[k++]||0)^+((x+y)%2===0);
    }
    up=!up;
  }
  let path='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)path+='M'+x+' '+y+'h1v1h-1z'}));
  return '<svg class="qr" role="img" aria-label="'+tr('扫码打开游戏','Scan to open the game')+'" viewBox="-4 -4 45 45" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect x="-4" y="-4" width="45" height="45" fill="white"/><path d="'+path+'" fill="black"/></svg>';
}
