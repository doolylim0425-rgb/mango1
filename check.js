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
function runtimeErrors(code){return new Promise(done=>{
 const f=document.createElement('iframe'),out=[];f.sandbox='allow-scripts';
 f.style.cssText='position:fixed;left:0;top:0;width:390px;height:600px;opacity:0;pointer-events:none;z-index:-1';
 const on=e=>{if(e.source===f.contentWindow&&e.data?.mangoError)out.push(String(e.data.mangoError).slice(0,200))};
 addEventListener('message',on);f.srcdoc=playable(code);document.body.append(f);
 setTimeout(()=>{removeEventListener('message',on);f.remove();done(out.slice(0,3))},2500);
})}
async function check(code){const s=syntaxErrors(code);return s.length?s:runtimeErrors(code)}
