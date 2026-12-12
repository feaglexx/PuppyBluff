// A browser preference, independent of the versioned seat and room data.
const languageKey='puppy.language';
let language='zh-CN';
try{if(localStorage.getItem(languageKey)==='en')language='en'}catch{}
const tr=(zh,en)=>language==='en'?en:zh;
function applyLanguage(){
  document.documentElement.lang=language;
  document.title=tr('汪汪酒馆 · 2–4 人吹牛牌','PuppyBluff · Bluffing game for 2–4 players')+' · @@VER@@';
}
applyLanguage();

const cardCount=n=>tr(n+' 张',n+(n===1?' card':' cards'));
const rankCount=(n,face)=>tr(n+' 张 '+face,n+' '+({A:'ace',K:'king',Q:'queen'}[face])+(n===1?'':'s'));
const playText=(n,face)=>n?tr('出 ','Play ')+rankCount(n,face):tr('出牌','Play');
const boostText=on=>on?tr('已加倍','Doubled'):tr('加倍','Double');
const challengeText=(who,lie)=>who+tr(lie?' 质疑成功':' 质疑失败',lie?' called it right':' called it wrong');
const playedText=(who,n)=>who+tr(' 出了 ',' played ')+cardCount(n)+tr('牌','');
function formatLog(e){
  switch(e.kind){
    case 'round':return tr(`第 ${e.round} 轮 · 目标 ${e.face} · ${e.who} 先出`,`Round ${e.round} · Target ${e.face} · ${e.who} goes first`);
    case 'play':return e.who+tr(' 声称打出 ',' claimed ')+rankCount(e.n,e.face)+(e.seal?tr(' · 加倍！',' · Doubled!'):'');
    case 'check':return challengeText(e.who,e.lie)+' · '+e.cards.join(' ')+' · '+e.loser+(e.out?tr(' 淘汰',' is out'):tr(' 过关',' is safe'));
    case 'leave':return e.who+tr(' 离开了牌桌',' left the table');
  }
}

// Keep protocol errors untouched for reconnection, expiry and cooldown logic.
const errorsEn=new Map([
  ['座位已满，最多 4 人','Room full. Up to 4 players can join.'],
  ['请输入昵称','Enter a nickname.'],
  ['只剩你有牌，必须质疑上家','Only you have cards left. Call the bluff.'],
  ['请选 1–3 张手牌','Select 1–3 cards.'],
  ['本局无法再次使用加倍','You can’t double again this game.'],
  ['首家请先出牌','You go first. Play a card.'],
  ['请重新打开游戏','Reopen the game.'],
  ['房间不存在或已关闭','Room not found or closed.'],
  ['房间码冲突，请再试一次','Room code taken. Try again.'],
  ['已经开局，请等下一局','Game in progress. Wait for the next game.'],
  ['座位已失效，请重新加入','Your seat expired. Join again.'],
  ['桌面已更新，请再试一次','The table has changed. Try again.'],
  ['等签落下再继续','Wait for the draw to finish.'],
  ['还没轮到你','It’s not your turn yet.'],
  ['已经进入下一轮','The next round has started.'],
  ['房主还在线','The host is still online.'],
  ['只有房主可以操作','Only the host can do that.'],
  ['本局还没结束','The game is still in progress.'],
  ['本局已开始','The game has already started.'],
  ['找不到该座位','Seat not found.'],
  ['还需要一位牌友','You need one more player.'],
  ['无效操作','Invalid move.'],
  ['联网组件加载失败，请检查网络或使用局域网版','Couldn’t load multiplayer. Check your connection or try the LAN version.'],
  ['联网超时，请检查网络或使用局域网版','Connection timed out. Check your network or try the LAN version.'],
  ['房间数据无效','Invalid room data.'],
  ['牌桌暂时无法连接，请重试','Can’t reach the table. Try again.'],
  ['连接中断，正在重连','Connection lost. Reconnecting…'],
  ['已取消','Cancelled.'],
  ['房间号正在使用，请稍后重试','Room code taken. Try again later.'],
  ['没找到这个房间，请确认房主在线','Room not found. Check that the host is online.'],
  ['联机失败，请切换网络或使用局域网版','Couldn’t connect. Try another network or the LAN version.'],
  ['无法连到房主','Can’t reach the host.'],
  ['联机超时，请确认房间号和网络','Connection timed out. Check the code and your network.'],
  ['房间已解散','The host closed the room.'],
  ['已退出','You left the room.'],
  ['请检查局域网连接','Check your Wi-Fi connection.'],
  ['等待房主回应超时','The host didn’t respond in time.'],
  ['房间不存在或已关闭，请重新开房','Room not found or closed. Create a new room.'],
  ['房间已关闭','Room closed.'],
  ['牌桌暂时无法连接','Can’t reach the table right now.'],
  ['请求无效','Invalid request.'],
  ['请求太长','Request too large.'],
  ['房间号或操作无效','Invalid room code or move.'],
  ['房间因长时间无人操作已关闭，请重新开房','The room closed after 15 minutes of inactivity. Create a new room.'],
  ['操作未完成','Couldn’t complete that action.'],
  ['酒馆已满，请稍后再开房。已有房间仍可加入。','All tables are full. Join an existing room or try again later.'],
  ['多人同时入座，请再试一次','Someone else just joined. Try again.'],
  ['牌桌连接中断，请稍后重试','Connection lost. Try again later.'],
  ['游戏已更新，请刷新页面后重新开房','Game updated. Refresh and create a new room.'],
  ['房间号无效','Invalid room code.'],
  ['房间太多，请重新启动','Too many rooms. Restart the LAN server.'],
  ['请求过于频繁','Too many requests.'],
  ['建房次数过多','Too many rooms created.'],
  ['加入次数过多','Too many attempts to join.']
]);
function networkError(e){
  const msg=String(e.message||'');
  if(/fetch|Load failed|NetworkError|abort|cancel/i.test(msg))return tr('网络中断了，请检查连接','Connection lost. Check your network.');
  if(language==='zh-CN')return msg.slice(0,70)||'连接失败，请重试';
  const limit=msg.match(/^(建房次数过多|加入次数过多|请求过于频繁)，请在 (\d+) 秒后重试$/);
  if(limit)return errorsEn.get(limit[1])+' Try again in '+limit[2]+'s.';
  return errorsEn.get(msg)||'Something went wrong. Please try again.';
}
