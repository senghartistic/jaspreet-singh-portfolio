(()=>{
const T=THREE,pi=Math.PI
let mx=0,my=0
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5})
const vertexShader=`
 varying vec3 N,P;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 P=p.xyz;
 N=normalMatrix*normal;
 gl_Position=projectionMatrix*p;
 }`
const fragmentShader=`
 varying vec3 N,P;
 uniform float mist;
 float stripe(float x,float w){return exp(-abs(x)/w);}
 vec3 env(vec3 r){
 float a=r.y+.34*r.x-.15*r.z;
 float b=r.x*.91+r.y*.4;

 vec3 paper=vec3(1.,.975,.93),blue=vec3(.49,.6,.74);
 vec3 light=mix(blue,paper,smoothstep(-.9,.6,a));
 light+=.21*stripe(a-.2,.29)+.25*stripe(b+.62,.23);
 light-=vec3(.41,.37,.32)*(stripe(a+.45,.085)+.68*stripe(b-.7,.058));
 light+=.55*stripe(a+.39,.023)+.44*stripe(b-.62,.016);
 light-=.26*stripe(a-.74,.034);
 return light;
 }
 void main(){
 vec3 n=normalize(N),v=normalize(-P);
 float f=pow(1.-abs(dot(n,v)),2.);
 vec3 r=reflect(-v,n),u=reflect(refract(-v,n,.67),n);
 vec3 c=.6*env(r)+.4*env(u);
 c=mix(c,vec3(.41,.51,.61),f*.7);
 c+=.42*smoothstep(.72,.99,f);
 c=mix(c,vec3(.94,.93,.91),mist);
 gl_FragColor=vec4(c,1.);
 }`
function ribbon(){
 const pos=[],index=[]
 for(let i=0;i<=280;i++){
 const u=i/280*2*pi
 for(let j=0;j<=40;j++){
 const v=j/40*2*pi,a=Math.cos(v)*.42,b=Math.sin(v)*.065
 const r=1+a*Math.cos(u*1.5)-b*Math.sin(u*1.5)
 pos.push(r*Math.cos(u),r*Math.sin(u),a*Math.sin(u*1.5)+b*Math.cos(u*1.5)+.22*Math.sin(3*u))
 const k=i*41+j
 if(i&&j)index.push(k-42,k-1,k,k-42,k,k-41)
 }}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g
}
all('.scene').forEach((holder,index)=>{
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}
 catch{holder.style.background='url(sculpture.png) center / cover';return}
 holder.append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,50)
 camera.position.z=6
 function mesh(geo,mist=0){
 const obj=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{mist:{value:mist}},side:T.DoubleSide}))
 scene.add(obj);return obj
 }

 const portrait=index===1
 const form=mesh(portrait?new T.TorusGeometry(1,.28,56,160):ribbon(),portrait?.27:.035)
 const prism=mesh(new T.CylinderGeometry(.39,.39,2.2,5,1),.21)
 let visible=true,x=0,y=0
 function size(){
 const w=holder.clientWidth,h=holder.clientHeight,mobile=w<=800
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.5))
 renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()
 const width=4.133*camera.aspect
 form.position.set(width*(portrait?-.29:mobile?.16:.324),mobile?(portrait?.98:index?0:-.83):0,0)
 form.scale.setScalar(mobile?width*.57:Math.min(width*.285,2.48))
 prism.position.set(width*(portrait?.53:-.515),portrait?-.6:-2,-.25)
 prism.visible=!mobile
 draw(0)
 }
 function draw(now){
 const t=reduce?0:now*.00024
 x+=(mx-x)*.04;y+=(my-y)*.04
 const scroll=reduce?0:holder.getBoundingClientRect().top/innerHeight
 form.rotation.set(.48+.12*Math.sin(t)+.21*y+scroll*.34,.39+.12*Math.cos(t)+x*.28,-.54+.13*Math.sin(t*.55)+scroll*.3+index*.75)
 prism.rotation.set(.43,t*.5,.72+scroll*.18)
 renderer.render(scene,camera)
 }
 size()
 new ResizeObserver(size).observe(holder)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting}).observe(holder)
 if(!reduce)renderer.setAnimationLoop(now=>{if(visible)draw(now)})
})
})()
