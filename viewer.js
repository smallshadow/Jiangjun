const $=s=>document.querySelector(s),T=THREE,V=(...v)=>new T.Vector3(...v),canvas=$('canvas'),msg=$('#status'),svg=$('svg')
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function start(){
const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,0.8,50000)
cam.up.set(0,0,1);cam.position.set(-1,-2,1)
const ctl=new OrbitControls(cam,canvas);ctl.minDistance=12;ctl.maxDistance=18000
r.localClippingEnabled=true
const sky=new T.HemisphereLight(0xfffaf1,0xe4eafa,1.85);sky.position.set(0,0,1);scene.add(sky)
const sun=new T.DirectionalLight(0xfff4de,1.85);sun.position.set(-4,-6,9);scene.add(sun)
const loader=new T.TextureLoader(),mats=materials.map(([color,a,url])=>{
 let map=url?loader.load(url,()=>render()):null
 if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4}
 return new T.MeshStandardMaterial({color:map?0xffffff:color,map,side:T.DoubleSide,transparent:a<1,opacity:a,roughness:.88,alphaTest:.015})
})
let floor=0,view=0,ghost=false,dim=false,measure=false,open=false,marks=[],pending=null,objects=[],lines=[]
const walls=[4,5,6,7,8,9,10,15,16,17,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,38,39,40,41,42,43,45,46,48,49,51,53,56,60,61,62]
const levels=[[],[1,2,3,12,24,25,26,27,31,35,36,37,46,47,48,50,56,57,61,62,63,65,66,67,68,71,75,76],[0,4,5,6,7,8,9,10,13,23,28,29,30,41,51,52,53,59,60,64,69,72,74],[11,14,15,16,17,18,19,20,22,33,34,42,43,44,45,54,55,58,70,73],[21]]
const parts=await new Response(new Blob([bytes(packed)]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
for(let [i,k,b] of parts){
 const data=new Float32Array(bytes(b).buffer),g=new T.BufferGeometry(),p=new Float32Array(data.length/5*3),uv=new Float32Array(data.length/5*2)
 for(let a=0,j=0,h=0;a<data.length;a+=5){p[j++]=data[a];p[j++]=data[a+1];p[j++]=data[a+2];uv[h++]=data[a+3];uv[h++]=data[a+4]}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals()
 if(k===37){mats[k].transparent=true;mats[k].opacity=.58}
 const obj=new T.Mesh(g,mats[k].clone());obj.userData={i,k};scene.add(obj);objects.push(obj)
 if(p.length<100000&&i<65&&k!==13){
 let edge=new T.LineSegments(new T.EdgesGeometry(g,30),new T.LineBasicMaterial({color:0x253333,opacity:.32,transparent:true}));obj.add(edge)}
}
parts.length=0
function update(){
 for(const o of objects){
 let {i,k}=o.userData,m=o.material,fade=ghost&&walls.includes(i),cross=[32,38,39,40,49].includes(i)
 o.visible=(!floor||levels[floor].includes(i)||cross&&floor<4&&(i===32||floor>1))&&!(open&&[47,21,55].includes(i))
 m.opacity=fade?.19:mats[k].opacity;m.transparent=fade||mats[k].transparent;m.depthWrite=k!==37&&!fade&&m.opacity>.6
 m.clippingPlanes=cross&&floor?[new T.Plane(V(0,0,1),-[0,0,355,684][floor]),new T.Plane(V(0,0,-1),[0,354.99,683.99,995][floor])]:[]
 m.needsUpdate=true
 for(let c of o.children){c.visible=!fade;c.material.clippingPlanes=m.clippingPlanes;c.material.needsUpdate=true}
 }
 $('#cover').disabled=[2,4].includes(floor);$('#cover').style.opacity=$('#cover').disabled?.4:1
}
function bounds(){
 return [[0,0,-10,1365,1530,1041],[0,0,-10,1365,1530,415],[868,0,345,1365,1530,674],[868,0,645,1365,1530,995],[868,451,995,1365,1530,1041]][floor]
}
function fit(){
 let [x,y,z,X,Y,Z]=bounds(),center=V((x+X)/2,(y+Y)/2,(Z+z)/2)
 ctl.target.copy(center);cam.position.copy(center).addScaledVector([V(-.91,-1.55,floor?1.68:.81),V(0,-.00001,1),V(0,-1,0),V(-1,0,0)][view].normalize(),6000)
 cam.lookAt(center);cam.updateMatrixWorld()
 const w=innerWidth,h=innerHeight,mobile=w<=800&&h>520
 cam.aspect=w/h;cam.fov=mobile?64:48
 const focal=h/(2*Math.tan(cam.fov*Math.PI/360))
 const sx=focal/(w*(mobile?.43:.39)),sy=focal/Math.max(65,(h-(mobile?Math.min(320,h*.55):h<520?100:215))/2)
 const dir=cam.position.clone().sub(center).normalize(),v=V()
 let dist=0
 for(const o of objects){
  if(!o.visible)continue
  const pos=o.geometry.attributes.position, planes=o.material.clippingPlanes
  for(let j=0;j<pos.count;j++){
   v.fromBufferAttribute(pos,j)
   if(planes.length&&(planes[0].distanceToPoint(v)<0||planes[1].distanceToPoint(v)<0))continue
   v.applyMatrix4(cam.matrixWorldInverse)
   dist=Math.max(dist,6000+v.z+Math.max(Math.abs(v.x)*sx,Math.abs(v.y)*sy))
  }
 }
 cam.position.copy(center).addScaledVector(dir,dist*1.035)
 cam.setViewOffset(w,h,0,mobile?18:10,w,h)
 cam.updateProjectionMatrix();ctl.update();render()
}
function render(){
 r.render(scene,cam)
 const project=v=>{let q=v.clone().project(cam);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
 let s=''
 function line(a,b,color){
 let [x,y]=project(a),[u,v]=project(b),cx=(x+u)/2,cy=(y+v)/2
 if(Math.hypot(x-u,y-v)<4)return
 let label=+(a.distanceTo(b).toFixed(1))+' cm'
 s+='<g fill="'+color+'"><path stroke="'+color+'" stroke-width="2" d="M'+x+' '+y+'L'+u+' '+v+'"/><circle cx="'+x+'" cy="'+y+'" r="4"/><circle cx="'+u+'" cy="'+v+'" r="4"/><rect x="'+(cx-38)+'" y="'+(cy-12)+'" width="76" height="24" rx="6"/><text x="'+cx+'" y="'+(cy+4)+'" text-anchor="middle" fill="white" font-size="12">'+label+'</text></g>'
 }
 if(dim){
 let [x,y,z,X,Y,Z]=bounds();z=[0,0,355,684,995][floor];Z=[1041,345,674,995,1041][floor]
 
 line(V(x,y-40,z),V(X,y-40,z),'#165c55');line(V(x-40,y,z),V(x-40,Y,z),'#165c55');if(Math.abs(cam.getWorldDirection(V()).z)<.999)line(V(X+30,y,z),V(X+30,y,Z),'#165c55')
 }
 for(let pair of marks)line(...pair,'#b55224')
 if(pending){let [x,y]=project(pending);s+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="#d86a27"/>'}
 svg.innerHTML=s
}
function note(){msg.textContent=measure?(pending?'點選終點':'點選模型上的起點'):dim?['基地外廓 · 主屋總高','基地外廓 · 主屋牆高','主屋外廓 · 牆高','含露台外廓 · 牆高','屋頂外廓'][floor]:innerWidth<800?'單指旋轉 · 雙指縮放與平移':''
 msg.hidden=!msg.textContent}
function reset(){pending=null;marks=[];note();render()}
function buttons(sel,fn){let all=[...document.querySelectorAll(sel+' button')];all.forEach((b,i)=>b.onclick=()=>{all.forEach((a,j)=>a.classList.toggle('on',j===(i===4&&sel==='aside'?0:i)));fn(i)})}
buttons('nav',i=>{floor=i;open=false;$('#cover').classList.remove('on');update();reset();fit()})
buttons('aside',i=>{view=i%4;fit()})
function toggle(id,fn){$(id).onclick=()=>{fn($(id).classList.toggle('on'));note();render()}}
toggle('#wall',v=>{ghost=v;update()});toggle('#dims',v=>dim=v);toggle('#cover',v=>{open=v;update()});toggle('#tape',v=>{measure=v;pending=null;canvas.style.cursor=v?'crosshair':''});$('#clear').onclick=reset
let down
canvas.onpointerdown=e=>down=[e.clientX,e.clientY]
canvas.onpointerup=e=>{
 if(!measure||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
 let ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 let hit=ray.intersectObjects(objects.filter(o=>o.visible&&o.material.opacity>.2),false).find(h=>h.object.material.clippingPlanes.every(p=>p.distanceToPoint(h.point)>=0))
 if(!hit){msg.textContent='請點選實體表面';return}
 if(pending){marks.push([pending,hit.point]);pending=null}else pending=hit.point
 note();render()
}
function resize(){r.setPixelRatio(Math.min(devicePixelRatio,1.8));r.setSize(innerWidth,innerHeight);fit()}
ctl.addEventListener('change',render);addEventListener('resize',resize);$('aside button').classList.add('on');update();resize();note()
}
start().catch(e=>{msg.textContent='載入失敗，請使用新版 Chrome 或 Safari';console.error(e)})

