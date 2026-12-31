// 둘러보기 · 플레이 · 게시 · 리믹스
(()=>{
window.showGame=show; // 편집기 화면 새로 그리기
const api=SERVER.replace(/\/$/,''),q=s=>document.querySelector(s);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
let token=localStorage.getItem('owner');if(!token){token=crypto.randomUUID();localStorage.setItem('owner',token)}
const mine=()=>load('published',{}); // 내 게임 id -> 게시 id
const call=async(path,method='GET',body)=>{const r=await fetch(api+path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body&&JSON.stringify(body)}),j=await r.json();if(!r.ok)throw Error(j.error?.message||'오류 '+r.status);return j};
document.head.append(el('style',{textContent:`body{padding-bottom:72px!important}#feed{max-width:720px;margin:auto;padding:0 20px 24px;display:grid;gap:12px}.g{display:grid;gap:4px;text-align:left;padding:16px;border-radius:20px!important}
#nav{position:fixed;left:0;right:0;bottom:0;display:flex;gap:8px;padding:8px 20px calc(8px + env(safe-area-inset-bottom));background:#111214;z-index:4}#nav button.on{color:#ffb52e}
#play{position:fixed;inset:0;z-index:8;background:#111214;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}#play iframe{flex:1;width:100%;border:0;border-radius:0}#play .row{padding:8px}[hidden]{display:none!important}`}));
const feed=el('div',{id:'feed'}),main=q('main'),play=el('div',{id:'play',hidden:true});
const tabs=['둘러보기','만들기'].map((t,i)=>el('button',{textContent:t,onclick:()=>show(i)}));
main.before(feed);document.body.append(el('nav',{id:'nav'},...tabs),play);
function show(i){feed.hidden=i!=0;main.hidden=i!=1;tabs.forEach((b,n)=>b.classList.toggle('on',n==i));if(i==0)refresh()}
async function refresh(){
 feed.replaceChildren(el('p',{textContent:'불러오는 중…'}));
 try{const list=await call('/games');list.sort((a,b)=>b.at-a.at);
  feed.replaceChildren(...list.map(g=>el('button',{className:'g',onclick:()=>open(g.id)},el('b',{textContent:g.title}),el('small',{textContent:`${g.nick} · ${g.dim.toUpperCase()} · 플레이 ${g.plays} · 좋아요 ${g.likes}`}))));
  if(!list.length)feed.append(el('p',{textContent:'아직 게시된 게임이 없어요. 첫 게임을 만들어 보세요.'}))}
 catch(e){feed.replaceChildren(el('p',{textContent:'불러오지 못했어요. '+e.message}))}
}
async function open(id){
 try{const g=await call('/games/'+id);
  // 남이 만든 코드는 저장소에 접근 못 하는 sandbox에서 실행
  const f=el('iframe');f.setAttribute('sandbox','allow-scripts allow-pointer-lock');f.srcdoc=playable(g.code);
  const msg=el('small'),close=()=>{play.hidden=true;play.replaceChildren();refresh()};
  const act=(name,fn)=>el('button',{textContent:name,onclick:async()=>{try{await fn()}catch(e){msg.textContent=e.message}}});
  const row=el('div',{className:'row'},act('닫기',close),act('좋아요',async()=>{const r=await call(`/games/${id}/like`,'POST');msg.textContent='좋아요 '+r.likes}),
   act('리믹스',()=>{cur={id:String(Date.now()),name:g.title+' 리믹스',code:g.code,dim:g.dim};games.unshift(cur);save('games',games);play.hidden=true;play.replaceChildren();window.show_();status('리믹스했어요. 바꿀 점을 적어 보세요.')}),
   act('신고',async()=>{await call(`/games/${id}/report`,'POST');msg.textContent='신고했어요.'}));
  if(Object.values(mine()).includes(id))row.append(act('게시 취소',async()=>{await call('/games/'+id,'DELETE',{token});close()}));
  play.replaceChildren(el('div',{className:'row'},el('b',{textContent:g.title})),f,msg,row);play.hidden=false;call(`/games/${id}/play`,'POST').catch(()=>{});
 }catch(e){alert(e.message)}
}
const nick=el('input',{placeholder:'닉네임',maxLength:12,value:localStorage.getItem('nick')||''}),title=el('input',{placeholder:'게임 제목',maxLength:30});
const send=el('button',{textContent:'게시하기',onclick:async()=>{
 if(!cur)return status('게시할 게임을 먼저 만들거나 골라 주세요.');
 send.disabled=true;localStorage.setItem('nick',nick.value);
 try{const map=mine(),old=map[cur.id],g=await call(old?'/games/'+old:'/games','POST',{token,nick:nick.value,title:title.value||cur.name,dim:cur.dim,code:cur.code});
  map[cur.id]=g.id;save('published',map);status(old?'수정한 게임을 올렸어요.':'게시했어요. 둘러보기에 보이기까지 1분쯤 걸릴 수 있어요.')}
 catch(e){status('게시 실패: '+e.message)}
 send.disabled=false}});
q('#status').after(nick,title,send);
window.show_=()=>{window.showGame();show(1)};
show(0);
})();
