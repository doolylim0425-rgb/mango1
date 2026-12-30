// 문법 검사 + 숨긴 화면에서 잠깐 실행해 보기
const HOOK='<script>onerror=(m,u,l)=>{parent.postMessage({mangoError:m+" (줄 "+l+")"},"*")};onunhandledrejection=e=>parent.postMessage({mangoError:String(e.reason)},"*")<\/script>';
function playable(code){
 const c=code.replace('<!--MANGO3D-->',()=>ENGINE3D);
 return /<head[^>]*>/i.test(c)?c.replace(/<head[^>]*>/i,m=>m+HOOK):HOOK+c;
}
function syntaxErrors(code){
 const d=new DOMParser().parseFromString(code,'text/html'),out=[];
 d.querySelectorAll('script:not([src])').forEach(s=>{if(s.type&&!s.type.includes('javascript'))return;
  try{new Function(s.textContent)}catch(e){if(e instanceof SyntaxError)out.push('문법 오류: '+e.message)}});
 return out;
}
// 게임 안에서 돌아가는 시험 코드: 버튼 누르기, 터치, 키 입력
function testerRuntime(){
 let frames=0;const raf=()=>{frames++;requestAnimationFrame(raf)};requestAnimationFrame(raf);
 for(const n of['setPointerCapture','releasePointerCapture']){const f=Element.prototype[n];Element.prototype[n]=function(i){try{f.call(this,i)}catch{}}}
 const wait=t=>new Promise(r=>setTimeout(r,t));
 const shown=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!='hidden'&&c.display!='none'&&!e.disabled};
 const buttons=()=>[...document.querySelectorAll('button,[onclick],input[type=button]')].filter(shown);
 const snap=()=>{let s=document.body.innerText;for(const c of document.querySelectorAll('canvas')){try{if(!c.getContext('2d'))return null;s+=c.toDataURL()}catch{return null}}return s};
 const tap=el=>{const r=el.getBoundingClientRect(),o={bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2,pointerId:1,isPrimary:true};
  el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new MouseEvent('mousedown',o));
  try{const t=new Touch({identifier:1,target:el,clientX:o.clientX,clientY:o.clientY});el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[t],changedTouches:[t]}));el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[t]}))}catch{}
  el.dispatchEvent(new PointerEvent('pointerup',o));el.dispatchEvent(new MouseEvent('mouseup',o));el.dispatchEvent(new MouseEvent('click',o))};
 addEventListener('load',async()=>{
  await wait(600);const before=snap(),done=new Set();let clicked=0,found=buttons().length;
  for(let i=0;i<5;i++){const b=buttons().find(x=>!done.has(x));if(!b)break;done.add(b);tap(b);clicked++;await wait(300)}
  const c=document.querySelector('canvas');tap(c&&shown(c)?c:document.body);
  for(const[key,code]of[[' ','Space'],['ArrowLeft','ArrowLeft'],['ArrowRight','ArrowRight'],['ArrowUp','ArrowUp'],['Enter','Enter']]){
   const o={key,code,bubbles:true};(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keydown',o));await wait(150);(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('keyup',o))}
  await wait(500);const after=snap();
  parent.postMessage({mangoTest:{found,clicked,frames,changed:before===null||after===null?null:before!==after,
   blank:!document.body.innerText.trim()&&![...document.querySelectorAll('canvas,svg,img,button,input')].some(shown),
   overflow:document.documentElement.scrollWidth>innerWidth+4}},'*')});
}
function runOnce(code,w,h){return new Promise(done=>{
 const f=document.createElement('iframe'),errors=[];f.sandbox='allow-scripts';
 f.style.cssText=`position:fixed;left:0;top:0;width:${w}px;height:${h}px;opacity:0;pointer-events:none;z-index:-1`;
 const end=result=>{clearTimeout(timer);removeEventListener('message',on);f.remove();done({errors:[...new Set(errors)].slice(0,3),result})};
 const on=e=>{if(e.source!==f.contentWindow)return;if(e.data?.mangoError)errors.push(String(e.data.mangoError).slice(0,200));if(e.data?.mangoTest)end(e.data.mangoTest)};
 const timer=setTimeout(()=>end(null),9000);
 addEventListener('message',on);f.srcdoc=playable(code)+'<script>('+testerRuntime+')()<\/script>';document.body.append(f);
})}
async function check(code){
 const errors=syntaxErrors(code),warnings=[],lines=[];
 lines.push(errors.length?'❌ 문법 검사':'✅ 문법 검사');
 if(!errors.length){
  for(const[name,w,h]of[['휴대폰',390,700],['PC',1000,600]]){
   const{errors:e,result:r}=await runOnce(code,w,h);errors.push(...e.map(x=>name+': '+x));
   lines.push(`${e.length?'❌':'✅'} ${name} 실행 오류 ${e.length}개`);
   if(!r){warnings.push(name+' 화면에서 시험 응답 없음');continue}
   if(r.blank)errors.push(name+': 화면에 아무것도 안 보임');
   if(r.overflow)warnings.push(name+' 화면이 가로로 넘침');
   if(name=='휴대폰'){lines.push(`버튼 ${r.found}개 발견, ${r.clicked}번 누름`);
    lines.push(r.changed===null?'화면 변화: 자동 확인 못함':r.changed?'✅ 입력 후 화면 변화 있음':'⚠️ 화면 변화 없음');
    if(r.changed===false)warnings.push('버튼·터치·키 입력 후에도 화면 변화가 없음')}
  }
 }
 lines.push(...errors.map(x=>'❌ '+x),...warnings.map(x=>'⚠️ '+x));
 return{errors:[...new Set(errors)],warnings,report:lines.join('\n')};
}
