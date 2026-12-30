// 게임 안에 들어가는 3D 도우미
function m3dRuntime(){
 let scene;const add=(geo,color)=>{const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color}));m.castShadow=m.receiveShadow=true;scene.add(m);return m};
 window.M3D={
  create({sky=0x87ceeb}={}){
   scene=new THREE.Scene();scene.background=new THREE.Color(sky);
   const camera=new THREE.PerspectiveCamera(65,1,.1,500),renderer=new THREE.WebGLRenderer({antialias:true});
   camera.position.set(0,6,10);camera.lookAt(0,0,0);renderer.shadowMap.enabled=true;
   document.body.style.cssText+='margin:0;overflow:hidden;touch-action:none';document.body.append(renderer.domElement);
   const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(8,15,6);sun.castShadow=true;
   scene.add(sun,new THREE.HemisphereLight(0xffffff,0x445533,2));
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
    loop(fn){let last=performance.now();renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-last)/1000);last=now;fn(Math.max(0,dt));renderer.render(scene,camera)})}};
  },
  box:(w,h,d,color)=>add(new THREE.BoxGeometry(w,h,d),color),
  sphere:(r,color)=>add(new THREE.SphereGeometry(r,24,16),color),
  ground(size,color){const m=add(new THREE.PlaneGeometry(size,size),color);m.rotation.x=-Math.PI/2;return m},
  physics(m,dt,floor=0){m.vy=(m.vy||0)-25*dt;m.position.y+=m.vy*dt;if(m.position.y<=floor){m.position.y=floor;m.vy=0;return true}return false},
  hit:(a,b)=>new THREE.Box3().setFromObject(a).intersectsBox(new THREE.Box3().setFromObject(b))
 };
}
const ENGINE3D='<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"><\/script><script>('+m3dRuntime+')()<\/script>';
