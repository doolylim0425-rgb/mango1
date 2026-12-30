// 기획 → 생성 → 검사 → 검토/수정
const RULES=`너는 게임 제작 AI다. 브라우저에서 바로 실행되는 단일 HTML 게임만 출력한다(설명, 마크다운 금지).
- CSS와 JS는 HTML 안에. 이미지 URL과 외부 라이브러리 금지(3D 엔진 표시는 예외).
- 한국어 UI. 아이폰 터치와 PC 키보드·마우스 둘 다 지원. 화면 크기에 맞춤.
- localStorage, alert, confirm 금지.
- 시작 화면에 조작법, 점수 또는 목표, 다시 시작. 난이도는 점점 상승.
- 효과와 애니메이션, Web Audio 효과음(첫 터치 뒤).
- 코드는 간결하게 써서 잘리지 않게 한다.`;
const RULES3D=`
3D 게임이다. <head>에 <!--MANGO3D--> 한 줄을 그대로 넣으면 Three.js(THREE)와 도우미 M3D가 준비된다. script 태그로 직접 불러오지 않는다.
const g=M3D.create({sky:0x87ceeb});  // g.scene, g.camera, g.renderer, 조명 포함, 화면 크기 자동 대응
M3D.box(w,h,d,color) / M3D.sphere(r,color)  // 장면에 추가된 Mesh 반환
M3D.ground(size,color)
g.input.x, g.input.y (-1~1, 드래그 조이스틱·방향키), g.input.jump (탭·스페이스)
M3D.physics(mesh,dt,바닥높이)  // mesh.vy 중력 적용, 바닥에 닿으면 true
M3D.hit(a,b)  // 충돌 여부
g.follow(mesh)  // 3인칭 카메라
g.loop(dt=>{ ... })  // 매 프레임, 렌더 자동
const p=M3D.character({color}) // 사람 캐릭터(발 위치가 y). p.anim('idle'|'run'|'jump'|'swing')
const r=M3D.robot() // 3D 로봇 모델, 같은 anim 사용. 애니메이션은 loop가 자동 갱신
M3D.solid(mesh) 로 벽을 등록하고 매 프레임 M3D.collide(p)
M3D.burst(position,color) // 파티클
사람은 도형을 직접 만들지 말고 M3D.character를 쓴다. 이동할 때 run, 멈추면 idle, 이동 방향으로 rotation.y를 돌린다.`;
function extract(t){const a=t.search(/<!doctype html|<html/i),b=t.toLowerCase().lastIndexOf('</html>');return a>=0&&b>a?t.slice(a,b+7):null}
// 실패하면 한 번 더, 그래도 안 되면 대체 모델
async function ask(system,user,o){
 const tries=[o.model,o.model,o.fallback].filter(Boolean);let last;
 for(let i=0;i<tries.length;i++){
  try{const out=await request(system,user,o,tries[i]);if(!out)throw Error('빈 응답이 왔어요.');return out}
  catch(e){if(o.signal.aborted||[401,402].includes(e.status))throw e;last=e;
   if(i<tries.length-1){o.notice(tries[i+1]==tries[i]?'다시 시도 중':'대체 모델로 시도 중');await new Promise(r=>setTimeout(r,2000));if(o.signal.aborted)throw new DOMException('','AbortError')}}
 }
 throw last;
}
async function request(system,user,o,model){
 const r=await fetch(SERVER?SERVER.replace(/\/$/,'')+'/chat':'https://openrouter.ai/api/v1/chat/completions',{method:'POST',signal:o.signal,headers:{Authorization:'Bearer '+o.key,'Content-Type':'application/json'},
  body:JSON.stringify({model,stream:true,usage:{include:true},max_tokens:16000,messages:[{role:'system',content:system},{role:'user',content:user}]})});
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Object.assign(Error(SERVER&&e.error?.message?e.error.message:r.status==429?'사용 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요.':r.status==401?'API 키를 확인해 주세요.':r.status==402?'크레딧이 부족해요.':e.error?.message||'오류 '+r.status),{status:r.status})}
 const rd=r.body.getReader(),dec=new TextDecoder();let buf='',out='';
 for(;;){const{done,value}=await rd.read();if(done)break;
  buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
  for(const l of lines){if(!l.startsWith('data: ')||l.includes('[DONE]'))continue;
   let j;try{j=JSON.parse(l.slice(6))}catch{continue}
   if(j.error)throw Error(j.error.message);
   if(j.usage)o.usage(j.usage.total_tokens||0,j.usage.cost||0);
   out+=j.choices?.[0]?.delta?.content||'';o.progress(out.length,j.model)}}
 return out;
}
const GENRES={
 baseball:'야구 육성: 능력치(타격·주루·수비·체력), 훈련 선택과 체력 소모, 타이밍 터치 타격, 시즌 일정과 순위, 성장 화면.',
 platform:'플랫폼: 좌우 이동과 점프(화면 버튼), 발판과 함정, 적, 수집품, 3개 이상 스테이지, 체크포인트.',
 racing:'레이싱: 좌우 조향과 가속·브레이크, 코스, 상대 차량, 충돌 감속, 부스트, 랩 타임과 순위.'};
const withGenre=(request,o)=>request+(GENRES[o.genre]?`\n\n장르 지침(${GENRES[o.genre]})`:'');
function makePlan(request,old,o){
 const sys='너는 게임 기획자다. 코드 없이 한국어 기획서를 800자 안으로 쓴다. 항목: 제목, 목표, 조작, 핵심 규칙, 캐릭터와 맵, 진행과 난이도, 화면 구성. 마크다운 기호는 쓰지 않는다.';
 const q=withGenre(request,o);
 return ask(sys,old?`기존 게임 코드:\n${old}\n\n수정 요청: ${q}`:q,{...o,model:o.planModel||o.model});
}
async function buildGame(request,old,dim,careful,o){
 const sys=RULES+(dim=='3d'?RULES3D:'');
 let plan=o.plan||'';
 if(careful&&!plan){o.step('1/3 기획 중');plan=await makePlan(request,old,o)}
 request=withGenre(request,o);
 o.step(careful?'2/3 만드는 중':'만드는 중');
 let code=extract(await ask(sys,(old?`현재 게임:\n${old}\n\n수정 요청(나머지 기능은 유지): ${request}`:request)+(plan?`\n\n기획:\n${plan}`:''),o));
 if(!code)throw Error('완성된 게임을 받지 못했어요. 더 간단하게 요청해 보세요.');
 const started=Date.now();
 o.step('자동 시험 중');let result=await check(code),tries=0;
 const score=r=>r.errors.length*10+r.warnings.length;
 const improve=async label=>{
  o.step(label);
  try{const next=extract(await ask(sys,`요청: ${request}\n\n아래 게임의 버그, 조작 문제, 빠진 기능을 고친 전체 HTML을 출력해.\n자동 시험 오류: ${result.errors.join(' / ')||'없음'}\n경고: ${result.warnings.join(' / ')||'없음'}\n\n${code}`,o));
   if(next){o.step('다시 시험 중');const r=await check(next);if(score(r)<=score(result)){code=next;result=r}}
  }catch(e){if(e.name=='AbortError')throw e}
 };
 if(careful)await improve('3/3 검토 중');
 // 횟수와 시간(5분) 제한
 while(result.errors.length&&tries<o.fixes&&Date.now()-started<300000&&!o.signal.aborted)await improve(`자동 수정 ${++tries}/${o.fixes}`);
 return{code,errors:result.errors,report:result.report+`\n자동 수정 ${tries}회`};
}
