import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batchScenery } from './Finishes';

const milk=0xfff4d7, ink=0x163855, cherry=0xff4734, sun=0xffbd20, aqua=0x06b9be;
const rainbow=[0xf54e52,0xff8b25,0xffdb2f,0x82ce40,0x16c7b2,0x3484f8,0x9257d4];

function stage(root:THREE.Group,x:number,z:number,yaw=0){
  const group=new THREE.Group();
  group.position.set(x,0,z);
  group.rotation.y=yaw;
  root.add(group);
  function model(geo:THREE.BufferGeometry,x:number,y:number,z:number,color:number){
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.69}));
    m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true;
    group.add(m);
    return m;
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,r=.14){
    return model(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)),x,y,z,color);
  }
  function wheel(x:number,y:number,z:number,r:number,color:number){
    model(new THREE.TorusGeometry(r*.76,r*.24,10,28),x,y,z,ink);
    model(new THREE.CylinderGeometry(r*.57,r*.57,.22,24),x,y,z,milk).rotation.x=Math.PI/2;
    model(new THREE.CylinderGeometry(r*.29,r*.29,.27,16),x,y,z,color).rotation.x=Math.PI/2;
  }
  function sign(title:string,w:number,y:number,z:number,color:number){
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=128;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#fff8dc';
    ctx.font='900 94px sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(title,384,70,705);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    box(0,y,z,w+.55,1.71,.46,milk,.22);
    box(0,y,z+.19,w+.29,1.49,.34,color,.17);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(w,1.24),
      new THREE.MeshBasicMaterial({map,transparent:true,toneMapped:false}));
    label.position.set(0,y,z+.373);
    group.add(label);
  }
  return {group,model,box,wheel,sign};
}

function music(root:THREE.Group){
  const {box,model,sign}=stage(root,10.3,30.9,Math.PI-.48);
  box(0,.31,0,12,.56,4.9,0xd37c38,.25);
  box(0,.65,0,12.35,.26,5,milk);
  box(0,3.3,-1.21,10.9,5.6,.76,0x37bfd5,.38);
  for(const s of [-1,1]){
    box(s*5.35,3.45,1.55,.36,6,.36,sun);
    box(s*4.38,2.26,.45,1.88,3,1.32,ink,.25);
    for(const y of [1.62,2.92]){
      model(new THREE.TorusGeometry(.48,.078,8,20),s*4.38,y,1.15,milk);
      model(new THREE.SphereGeometry(.31,16,10),s*4.38,y,1.19,0x4472a4);
    }
  }
  const keys=rainbow.map((color,i)=>{
    const key=box(i-3,2.77,1.32,.92,3.53-i*.26,.49,color,.23);
    key.userData.dynamic=true;
    return key;
  });
  for(let i=-6;i<=6;i++){
    const color=i%2===0?cherry:milk;
    box(i,6.1,.12,1.02,.39,5.13,color).rotation.x=.09;
    box(i,5.76,2.59,1.01,.58,.43,color,.21);
  }
  sign('MUSIC CLUB',7.1,6.12,2.84,0xb43a73);
  for(const s of [-1,1]){
    model(new THREE.SphereGeometry(.47,14,10),s*4.49,6.88,.41,sun).scale.y=.72;
    box(s*4.49+.36,7.66,.41,.21,1.63,.22,sun);
    box(s*4.49+.7,8.32,.41,.88,.37,.3,sun).rotation.z=-.3;
  }
  return keys;
}

function track(root:THREE.Group){
  const {box}=stage(root,0,0);
  const path=new THREE.CatmullRomCurve3([[-.5,18],[-15,18],[-19.8,18],[-21,15],[-25.4,4],[-23,2],[-8,2],[-4,2]]
    .map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
  const verts:number[]=[],indices:number[]=[];
  const side=new THREE.Vector3();
  for(let i=0;i<=64;i++){
    const p=path.getPointAt(i/64),dir=path.getTangentAt(i/64);
    side.set(dir.z,0,-dir.x);
    for(const s of [-1,1]){
      const edge=p.clone().addScaledVector(side,s*3.34);
      verts.push(edge.x,.081,edge.z);
      if(i%2===0) box(edge.x,.1,edge.z,.49,.044,1.61,i%4===0?milk:cherry,.015).rotation.y=Math.atan2(dir.x,dir.z);
    }
    if(i>0){
      const a=i*2;
      indices.push(a-2,a,a-1,a,a+1,a-1);
    }
    if(i%5===1)box(p.x,.096,p.z,.16,.022,1.1,milk).rotation.y=Math.atan2(dir.x,dir.z);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const lane=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x435f86}));
  lane.receiveShadow=true;
  root.add(lane);
  for(const [x,z] of [[-4,18],[-22,18],[-26,3],[-8,2]]){
    const corner=x===-22||x===-26;
    for(const s of [-1,1]){
      const px=x+(corner ? s*3.99:0), pz=z+(corner ? 0:s*3.79);
      box(px,.22,pz,1,.39,1,sun);
      box(px,1.91,pz,.16,3.57,.16,milk);
      for(let j=0;j<4;j++) for(let k=0;k<3;k++){
        box(px+s*(.2+j*.36),3.51-k*.36,pz,.364,.366,.076,(j+k)%2===0?ink:milk,.012);
      }
    }
  }
  for(const [x,z,yaw,title] of [[-4,18,1,'START'],[-8,2,-1,'FINISH']] as const){
    const gate=stage(root,x,z,yaw*Math.PI/2);

    for(const s of [-1,1]){
      gate.box(s*4.55,3.4,0,.68,6.76,.71,cherry);
      gate.box(s*4.55,.74,0,1.06,1.35,1.11,ink);
      gate.box(s*4.55,6.8,0,.88,.91,.88,sun,.4);
    }
    const lintel=stage(root,x,z,yaw*Math.PI/2);
    lintel.group.name='Track gate';
    lintel.group.userData.dynamic=true;
    lintel.sign(title,8.7,6.34,0,0x1559a4);
    for(let j=0;j<2;j++)for(let k=0;k<12;k++){
      gate.box((k-5.5)*.51,.119,j*.51,.51,.021,.51,(k+j)%2?milk:ink,.008);
    }
  }
}

function garage(root:THREE.Group){
  const {box,wheel,sign}=stage(root,9.95,10.83,Math.PI+.86);
  box(0,2.83,-1.2,10.4,5.53,2.64,0xff9e27,.36);
  // Glazed panel on the side facing the music stage.
  for(let i=-2;i<=2;i++){
    box(i*1.79,2.97,-2.57,1.65,2.28,.21,milk);
    box(i*1.79,2.97,-2.69,1.39,1.99,.15,0x57b9d2);
    box(i*1.79,3.29,-2.79,1.41,.13,.08,milk);
  }
  box(0,.52,-2.56,10.1,.9,.26,cherry);
  box(0,2.32,.12,7.1,4.56,.4,ink);
  for(let i=0;i<6;i++)box(0,3.98-i*.38,.43,6.84,.33,.25,0x5f96aa);
  for(const s of [-1,1]){
    box(s*4.61,2.56,1.02,.52,5.1,2.3,cherry);
    box(s*4.61,.55,1.08,.82,1.04,2.47,ink);
    wheel(s*4.35,5.87,2.58,.88,cherry);
    for(let i=0;i<3;i++){
      box(s*2.86,.42+i*.61,1.09,1.44,.56,1.39,0xe43a2a);
      box(s*2.86,.45+i*.61,1.8,.87,.088,.12,milk);
    }
  }
  box(0,5.38,0,11.3,.68,5.04,cherry,.28);
  sign('WHEEL LAB',6.41,5.81,2.69,ink);
  wheel(0,1.19,1.38,1.11,sun);
  for(let i=0;i<3;i++){
    box(-6,.56,1.25-i*1.42,.3,.96,.3,sun);
    box(-6,.64,1.25-i*1.42,.32,.18,.32,milk);
  }
}

function wash(root:THREE.Group){
  const {group,box,model,sign}=stage(root,-31.7,-6,Math.PI/2);
  box(0,.073,0,9,.04,7.9,0x448bab);
  const brushes:THREE.Group[]=[];
  for(const s of [-1,1]){
    box(s*4.29,3,0,1.05,6,5.4,aqua,.39);
    box(s*4.29,1.05,0,1.36,1.97,5.86,0x1979b8,.34);
    const brush=new THREE.Group();
    brush.position.set(s*3.12,0,.38);
    brush.userData.dynamic=true;
    group.add(brush);
    brushes.push(brush);
    for(let j=0;j<10;j++){
      const disk=model(new THREE.CylinderGeometry(.88,.9,.49,10),0,.45+j*.47,0,j%2?aqua:milk);
      brush.add(disk);
      disk.rotation.y=j*.31;
    }
  }
  box(0,5.87,0,10.05,1.1,6,aqua,.48);
  sign('CAR WASH',7.84,6.01,3.08,0x177ac0);
  for(let i=-5;i<=5;i++)box(i*.55,5.12,1.68,.46,.81,.36,i%2?0x43d5fd:milk);
  const bubbles=Array.from({length:22},(_,i)=>{
    const ball=model(new THREE.SphereGeometry(.16+(i%4)*.056,12,9),0,0,0,i%3===0?milk:0x83defa);
    ball.material.transparent=true;
    ball.material.opacity=.69;
    ball.material.roughness=.17;
    ball.material.depthWrite=false;
    ball.castShadow=false;
    return ball;
  });
  return {bubbles,brushes};
}

export function createStations(root:THREE.Group){
  const keys=music(root);
  track(root);
  garage(root);
  const {bubbles,brushes}=wash(root);
  batchScenery(root);
  const gates=root.children.filter(c=>c.name==='Track gate');
  return (t:number, camera:THREE.Vector3, player:THREE.Vector3)=>{
    for(const gate of gates){
      const dx=camera.x-gate.position.x;
      const fraction=dx/(camera.x-player.x);
      const between=fraction>=0 && fraction<1 &&
        Math.abs(THREE.MathUtils.lerp(camera.z,player.z,fraction)-gate.position.z)<5.4;
      const nearby=Math.abs(dx)<2.8 && Math.abs(camera.z-gate.position.z)<5;
      gate.visible=!(between || nearby);
    }
    keys.forEach((key,i)=>key.position.y=2.77+.24*Math.max(0,Math.sin(t*4+i*1.06)));
    brushes.forEach((brush,i)=>brush.rotation.y=t*(i?2.1:-2.1));
    bubbles.forEach((bubble,i)=>{
      const phase=(t*.24+i*.381)%1;
      bubble.position.set((i%2?1:-1)*(3+.61*Math.sin(i*25+t*2)),phase*7.7,2.67+Math.sin(i)+phase);
      bubble.scale.setScalar(Math.sin(phase*Math.PI));
    });
  };
}
