// 게임 안에 들어가는 3D 도우미
function m3dRuntime(){
 let scene;const updaters=[],solids=[];const add=(geo,color)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color}));m.castShadow=m.receiveShadow=true;scene.add(m);return m};
 // 관절이 움직이는 기본 캐릭터
 function human(color){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const part=(w,h,d,c,x,y,parent=body)=>{const pivot=new THREE.Group();pivot.position.set(x,y,0);const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c}));m.position.y=-h/2;m.castShadow=true;pivot.add(m);parent.add(pivot);return pivot};
  part(.7,.8,.4,color,0,1.6);const legs=[part(.25,.8,.3,0x333a55,-.18,.8),part(.25,.8,.3,0x333a55,.18,.8)],arms=[part(.2,.7,.25,color,-.48,1.55),part(.2,.7,.25,color,.48,1.55)];
  const head=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16),new THREE.MeshStandardMaterial({color:0xffcc99}));head.position.y=1.92;head.castShadow=true;body.add(head);
  let mode='idle',t=0,swing=0;
  root.anim=name=>{if(name=='swing')swing=.35;else mode=name};
  root.tick=dt=>{t+=dt*(mode=='run'?11:2);const a=mode=='run'?Math.sin(t)*.9:mode=='jump'?.6:Math.sin(t)*.05;
   legs[0].rotation.x=a;legs[1].rotation.x=-a;arms[0].rotation.x=-a;arms[1].rotation.x=a;
   swing=Math.max(0,swing-dt);body.rotation.y=swing?Math.sin(swing/.35*Math.PI*2)*1.2:0;arms[1].rotation.z=swing?1.5:0};
  return root;
 }
 window.M3D={
  character({color=0x2266dd}={}){const c=human(color);scene.add(c);updaters.push(c.tick);return c},
  // GLB 로봇. 불러오기 전이나 실패하면 기본 캐릭터
  robot(){
   const c=this.character({color:0xffaa00}),base=c.anim;let mixer,clips={},now,want='idle';
   const play=n=>{const next=clips[{idle:'Idle',run:'Running',jump:'Jump',swing:'Punch'}[n]];if(!next||next===now)return;now?.fadeOut(.2);now=next.reset().fadeIn(.2).play()};
   c.anim=n=>{base(n);if(n!='swing')want=n;play(n);if(n=='swing')setTimeout(()=>play(want),500)};
   if(THREE.GLTFLoader)new THREE.GLTFLoader().load('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r147/examples/models/gltf/RobotExpressive/RobotExpressive.glb',g=>{
    c.children.forEach(o=>o.visible=false);g.scene.scale.setScalar(.45);g.scene.traverse(o=>{if(o.isMesh)o.castShadow=true});c.add(g.scene);
    mixer=new THREE.AnimationMixer(g.scene);g.animations.forEach(a=>clips[a.name]=mixer.clipAction(a));play(want);updaters.push(dt=>mixer.update(dt))},undefined,()=>{});
   return c;
  },
  solid(mesh){solids.push(mesh);return mesh},
  // 캐릭터가 벽(solid)을 통과하지 못하게 밀어냄
  collide(o,r=.4){for(const s of solids){const b=new THREE.Box3().setFromObject(s),p=o.position;
   if(p.y>=b.max.y-.05||p.y+2<b.min.y)continue;
   const l=p.x+r-b.min.x,rr=b.max.x-(p.x-r),f=p.z+r-b.min.z,k=b.max.z-(p.z-r);if(l<=0||rr<=0||f<=0||k<=0)continue;
   const m=Math.min(l,rr,f,k);if(m==l)p.x-=l;else if(m==rr)p.x+=rr;else if(m==f)p.z-=f;else p.z+=k}},
  burst(pos,color=0xffdd44,n=20){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color}));m.position.copy(pos);scene.add(m);
   const v=[(Math.random()-.5)*6,Math.random()*6,(Math.random()-.5)*6];let life=.8;
   const u=dt=>{life-=dt;v[1]-=15*dt;m.position.x+=v[0]*dt;m.position.y+=v[1]*dt;m.position.z+=v[2]*dt;if(life<=0){scene.remove(m);m.geometry.dispose();m.material.dispose();updaters.splice(updaters.indexOf(u),1)}};updaters.push(u)}},
  create({sky=0x87ceeb}={}){
   scene=new THREE.Scene();scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,30,90);
   const camera=new THREE.PerspectiveCamera(65,1,.1,500),renderer=new THREE.WebGLRenderer({antialias:true});
   camera.position.set(0,6,10);camera.lookAt(0,0,0);renderer.shadowMap.enabled=true;
   document.body.style.cssText+='margin:0;overflow:hidden;touch-action:none';document.body.append(renderer.domElement);
   const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.set(8,15,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});
   scene.add(sun,new THREE.HemisphereLight(0xffffff,0x445533,.7));
   const size=()=>{renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};size();addEventListener('resize',size);
   const input={x:0,y:0,jump:false},keys={};let start,t0;
   const key=()=>{const k=(a,b)=>keys[a]||keys[b]?1:0;input.x=k('ArrowRight','KeyD')-k('ArrowLeft','KeyA');input.y=k('ArrowUp','KeyW')-k('ArrowDown','KeyS')};
   addEventListener('keydown',e=>{keys[e.code]=1;key();if(e.code=='Space')input.jump=true});addEventListener('keyup',e=>{keys[e.code]=0;key();if(e.code=='Space')input.jump=false});
   const c=renderer.domElement,clamp=v=>Math.max(-1,Math.min(1,v/50));
   c.addEventListener('pointerdown',e=>{start=e;t0=Date.now();c.setPointerCapture(e.pointerId)});
   c.addEventListener('pointermove',e=>{if(start){input.x=clamp(e.clientX-start.clientX);input.y=clamp(start.clientY-e.clientY)}});
   const up=e=>{if(start&&Date.now()-t0<250&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<15){input.jump=true;setTimeout(()=>input.jump=false,100)}start=null;input.x=input.y=0};
   c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
   return{scene,camera,renderer,input,
    follow(o){camera.position.set(o.position.x,o.position.y+5,o.position.z+9);camera.lookAt(o.position)},
    loop(fn){let last=performance.now();renderer.setAnimationLoop(now=>{const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;fn(dt);[...updaters].forEach(u=>u(dt));renderer.render(scene,camera)})}};
  },
  box:(w,h,d,color)=>add(new THREE.BoxGeometry(w,h,d),color),
  sphere:(r,color)=>add(new THREE.SphereGeometry(r,24,16),color),
  ground(size,color){const m=add(new THREE.PlaneGeometry(size,size),color);m.rotation.x=-Math.PI/2;return m},
  physics(m,dt,floor=0){m.vy=(m.vy||0)-25*dt;m.position.y+=m.vy*dt;if(m.position.y<=floor){m.position.y=floor;m.vy=0;return true}return false},
  hit:(a,b)=>new THREE.Box3().setFromObject(a).intersectsBox(new THREE.Box3().setFromObject(b))
 };
}
const ENGINE3D='<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"><\/script><script src="https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js"><\/script><script>('+m3dRuntime+')()<\/script>';
