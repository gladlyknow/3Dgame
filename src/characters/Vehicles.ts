import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { contactMaterial } from '../world/Finishes';
import type { Expression, VehicleRig } from '../core/types';

const MATTE = 0.82;

function material(color: THREE.ColorRepresentation, roughness = MATTE, metalness = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function roundedMesh(
  size: [number, number, number],
  color: THREE.ColorRepresentation,
  radius = 0.22,
  segments = 4,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], segments, radius), material(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function wheel(x: number, z: number, radius = 0.66): THREE.Mesh {
  const wheelMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.42, 24, 1),
    material(0x20323a, 0.95),
  );
  wheelMesh.geometry.rotateZ(Math.PI / 2);
  wheelMesh.position.set(x, radius, z);
  wheelMesh.castShadow = true;
  wheelMesh.userData.radius=radius;

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.44, 20), material(0xffefd0, 0.62));
  hub.geometry.rotateZ(Math.PI / 2);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius*.3,radius*.3,.49,24),material(0xf24b34,.36));
  cap.geometry.rotateZ(Math.PI/2);
  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius*.78,radius*.22,10,32),material(0x272033));
  tire.rotation.y = Math.PI/2;
  tire.position.x = Math.sign(x)*.12;
  wheelMesh.add(hub,cap,tire);
  return wheelMesh;
}

function addFace(group: THREE.Group, y: number, z: number, scale = 1): Pick<VehicleRig, 'pupils' | 'eyebrows' | 'mouth' | 'baseMouthY'> {
  const pupils: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];
  for(const s of [-1,1]){
    const pupil=new THREE.Mesh(new THREE.SphereGeometry(.21*scale,20,14).scale(.93,1.34,.52),material(0x322136,.23));
    pupil.position.set(s*.51*scale,y,z);
    const glint=new THREE.Mesh(new THREE.SphereGeometry(.058*scale,10,8),material(0xffffff));
    glint.position.set(.051*scale,.115*scale,.09*scale);
    pupil.add(glint);
    group.add(pupil);
    pupils.push(pupil);
    const brow = roundedMesh([.35*scale,.078*scale,.08*scale],0x522539,.04,2);
    brow.position.set(s*.51*scale,y+.41*scale,z);
    brow.userData.baseY=brow.position.y;
    group.add(brow);
    eyebrows.push(brow);
  }
  const smile=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.37,.1,0),new THREE.Vector3(0,-.28,0),new THREE.Vector3(.37,.1,0));
  const mouth=new THREE.Mesh(new THREE.TubeGeometry(smile,20,.055,8,false).scale(scale,scale,scale),material(0x521728));
  const baseMouthY=y-.77*scale;
  mouth.position.set(0,baseMouthY,z-.05);
  group.add(mouth);
  return { pupils, eyebrows, mouth, baseMouthY };
}

export function createEddy(): VehicleRig {
  const {group}=studio('Eddy',4.2);
  const body = new THREE.Group();
  body.name = 'Suspension';
  group.add(body);
  const red = 0xef252a, cream = 0xffedc8, glass = 0x94e2f7;
  function part(x:number,y:number,z:number,w:number,h:number,d:number,r:number,color:number) {
    const m = roundedMesh([w,h,d],color,r,4);
    m.position.set(x,y,z);
    (m.material as THREE.MeshStandardMaterial).roughness = .35;
    body.add(m);
    return m;
  }
  part(0,1.09,0,2.96,1.42,4.25,.64,red);
  part(0,2.04,-.29,2.56,1.93,2.94,.69,red);
  panel(body,0,2.29,1.045,2.37,1.23,.48,glass).rotation.x=-.19;
  panel(body,0,2.29,-1.62,2.18,1,.42,0x38799e).rotation.x=.15;
  const bonnet=part(0,1.53,1.51,2.43,1.03,1.35,.5,red);
  bonnet.scale.y=.6;
  bonnet.rotation.x=.09;
  for (const sign of [-1,1]) {
    part(0,.79,sign*2.04,2.78,.33,.41,.16,cream);
    panel(body,sign*1.18,2.24,-.28,2.05,.96,.33,0x418eb5).rotation.y=Math.PI/2;
    for(const z of [1.25,-1.28]){
      const fender=new THREE.Mesh(new THREE.TorusGeometry(.74,.127,12,36,Math.PI),material(red,.31));
      fender.rotation.y=Math.PI/2;
      fender.position.set(sign*1.45,.65,z);
      body.add(fender);
    }
    part(sign*1.3,2.27,-.5,.09,1,.14,.04,red);
    part(sign*1.46,2.04,.87,.46,.35,.43,.17,red);
    part(sign*1.42,1.6,-.38,.09,.12,.4,.04,cream);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(.25,.065,10,24), material(0xffbf57,.32));
    bezel.position.set(sign*1.05,1.28,2.09);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.238,24,16), material(0xfff7d9,.22));
    lamp.scale.z = .55;
    lamp.position.copy(bezel.position);
    body.add(bezel,lamp);
    part(sign*1.03,1.32,-2.02,.55,.49,.25,.12,0x991228);
    part(sign*1.03,1.35,-2.14,.41,.27,.12,.06,0xff9943);
    part(sign*.76,3,-.28,.12,.18,1.64,.06,0x793936);
  }
  part(0,1.29,-2.14,1.05,.43,.1,.05,cream);
  for(let i=-1;i<=1;i++) part(i*.24,1.29,-2.2,.13,.21,.04,.02,0x17446a);
  // A satchel with a loop, flap, front pocket and leather straps.
  const bag = new THREE.Group();
  bag.name = 'Satchel';
  body.add(bag);
  function leather(x:number,y:number,z:number,w:number,h:number,d:number,r:number,color:number) {
    bag.add(part(x,y,z,w,h,d,r,color));
  }
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.28,.079,8,24,Math.PI),material(0xb15b1d,.57));
  handle.position.set(0,4.16,-.27);
  bag.add(handle);
  leather(0,3.61,-.25,1.82,1.21,1.32,.32,0xffae10);
  leather(0,3.43,-.88,1.31,.6,.21,.1,0xf28a14);
  panel(bag,0,3.92,-.88,1.69,.61,.29,0xffcf26);
  for(const side of [-1,1]){
    leather(side*.88,3.46,-.21,.23,.6,.78,.11,0xff9919);
    leather(side*.88,3.68,-.21,.25,.085,.77,.04,0xffda4c);
  }
  for(const s of [-1,1]){
    leather(s*.54,3.64,-1,.16,.71,.08,.04,0xac4819);
    leather(s*.54,3.62,-1.05,.24,.21,.08,.035,cream);
    leather(s*.54,3.58,.4,.16,.76,.12,.05,0xb65321);
  }
  leather(0,3.9,.43,1.56,.45,.17,.08,0xffc523);
  leather(0,3.69,.53,.34,.26,.1,.048,cream);
  const face=addFace(body,2.26,1.294);
  face.mouth.position.set(0,1.15,2.16);
  face.baseMouthY=1.15;
  const wheels=[-1,1].flatMap(side=>[wheel(side*1.38,1.25),wheel(side*1.38,-1.28)]);
  group.add(...wheels);
  return {group,wheels,...face,expression:'happy'};
}

// Compress a thick bevel along the glass normal to retain a rounded silhouette
// even on very shallow windows, pockets and badges.
function panel(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const panel=roundedMesh([w,h,h],color,h*.43,4);
  panel.scale.z=d/h;
  panel.position.set(x,y,z);
  (panel.material as THREE.MeshStandardMaterial).roughness=.24;
  parent.add(panel);
  return panel;
}

function studio(name:string,length:number){
  const group=new THREE.Group();
  group.name=name;
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(4.7,length+2.2),contactMaterial());
  shade.rotation.x=-Math.PI/2;
  shade.position.y=.12;
  group.add(shade);
  function part(x:number,y:number,z:number,w:number,h:number,d:number,color:number,bevel=.18){
    const m=roundedMesh([w,h,d],color,bevel,3);
    m.position.set(x,y,z);
    (m.material as THREE.MeshStandardMaterial).roughness=.41;
    group.add(m);
    return m;
  }
  function finish(wheels:THREE.Mesh[],y:number,z:number,scale:number):VehicleRig{
    group.add(...wheels);
    const face=addFace(group,y,z,scale);
    face.baseMouthY=name==='Poppy'?1.18:name==='Sunny'?1.42:.89;
    face.mouth.position.set(0,face.baseMouthY,length*.5+.025);
    return {group,wheels,...face,expression:'happy'};
  }
  return {group,part,finish};
}

export function createPoppy(): VehicleRig {
  const {group,part,finish}=studio('Poppy',3.5);
  const rose=0xff6586,cream=0xffefd0;
  part(0,1.04,0,2.59,1.31,3.46,rose,.64);
  part(0,1.85,-.26,2.25,1.73,2.31,0xffa5b4,.73);
  panel(group,0,2.02,.91,2.07,1.11,.31,0xb4f0f8).rotation.x=-.18;
  panel(group,0,1.99,-1.33,1.86,.96,.25,0x4399bc);
  part(0,.71,1.67,2.28,.29,.34,cream);
  for(const s of [-1,1]){
    panel(group,s*1.1,2,-.23,1.41,.8,.19,0x459aaf).rotation.y=Math.PI/2;
    part(s*1.28,1.75,.76,.39,.28,.43,rose);
    panel(group,s*.87,1.22,1.62,.42,.42,.23,0xfffbd7);
    panel(group,s*.86,1.15,-1.62,.38,.39,.31,0xc32547);
    panel(group,s*.37,2.86,0,.75,.5,.52,0x00b5ae).rotation.z=s*.25;
  }
  panel(group,0,2.84,.13,.39,.39,.54,0xffcb35);
  return finish([-1,1].flatMap(s=>[wheel(s*1.18,1.06,.57),wheel(s*1.18,-1.02,.57)]),2,1.06,.89);
}

export function createLongBus(): VehicleRig {
  const {group,part,finish}=studio('Sunny',8.7);
  const orange=0xffa312,ink=0x253958,glass=0x409bbb,cream=0xfff3cc;
  part(0,1.89,0,2.97,2.92,8.63,0xffc72f,.53);
  part(0,3.37,-.08,2.82,.34,8.09,cream);
  part(0,1.24,0,3.05,.21,8.11,ink);
  part(0,1.49,0,3.04,.09,8.05,orange);
  panel(group,0,2.31,4.25,2.63,1.47,.32,0xadf0ff);
  panel(group,0,2.25,-4.25,2.37,1.2,.29,glass);
  part(0,2.28,-4.44,.11,1.27,.1,orange);
  for(let j=-2;j<=2;j++){
    part(0,2.36,j*1.52,3.01,1.25,1.34,ink,.18);
    part(0,2.36,j*1.52,3.05,1.07,1.19,glass,.17);
    part(0,2.62,j*1.52,3.09,.066,1.23,cream,.03);
  }
  for(const s of [-1,1]){
    part(0,.8,s*4.3,3.03,.32,.4,ink);
    part(s*1.62,2.4,3.91,.32,.54,.28,ink);
    for(const end of [-1,1]){
      panel(group,s*1.06,1.26,end*4.27,.39,.4,.25,end===1?cream:0xe73226);
      panel(group,s*.85,3.16,end*4.16,.22,.22,.29,0xf84228);
    }
    for(const z of [-2.75,2.75]){
      const trim=new THREE.Mesh(new THREE.TorusGeometry(.78,.085,8,24,Math.PI),material(orange));
      trim.rotation.y=Math.PI/2;
      trim.position.set(s*1.54,.7,z);
      group.add(trim);
    }
  }
  for(let i=-2;i<=2;i++)part(i*.3,1.26,-4.32,.18,.19,.09,ink,.04);
  return finish([-1,1].flatMap(s=>[wheel(s*1.46,2.75,.7),wheel(s*1.46,-2.75,.7)]),2.32,4.42,1.05);
}

export function createRaceCar(): VehicleRig {
  const {group,part,finish}=studio('Zippy',4.15);
  const violet=0x6842cc,lime=0xc2ff44,ink=0x253856;
  part(0,.82,0,2.7,.87,4.15,violet,.43);
  part(0,1.39,-.28,2.01,1.43,2.43,0x41359c,.63);
  panel(group,0,1.65,.89,1.86,.88,.3,0xa2f2ff).rotation.x=-.26;
  part(0,1.19,1.45,1.93,.37,1.23,violet);
  part(0,.53,2,2.78,.14,.41,ink);
  part(0,1.86,-1.96,2.78,.19,.61,lime);
  for(const s of [-1,1]){
    part(s*.82,1.45,-1.89,.14,.78,.26,ink);
    part(s*1.38,1.85,-1.96,.12,.41,.69,violet);
    part(s*.19,1.38,1.47,.21,.036,1.03,lime);
    part(s*1.33,.76,0,.13,.14,1.78,lime);
    panel(group,s*1.02,1,2,.49,.19,.17,0xfff6ae);
    panel(group,s*.9,.91,-2,.57,.21,.2,0xf44231);
    panel(group,s*.99,1.64,-.28,1.32,.64,.14,0x22649d).rotation.y=Math.PI/2;
  }
  return finish([-1,1].flatMap(s=>[wheel(s*1.25,1.24,.58),wheel(s*1.25,-1.29,.63)]),1.62,1.06,.76);
}

export function setExpression(rig: VehicleRig, expression: Expression): void {
  rig.expression = expression;
  rig.eyebrows.forEach((brow, index) => {
    brow.rotation.z = 0;
    brow.position.y = Number(brow.userData.baseY ?? brow.position.y);
    if (expression === 'worried' || expression === 'shy') brow.rotation.z = index === 0 ? -0.16 : 0.16;
    if (expression === 'surprised') brow.position.y += 0.1;
  });
  rig.pupils.forEach((pupil) => {
    pupil.scale.setScalar(expression === 'surprised' ? 0.76 : 1);
  });
  rig.mouth.scale.set(1, expression === 'surprised' ? 2.2 : 1, 1);
  rig.mouth.rotation.z = expression === 'worried' || expression === 'shy' ? Math.PI : 0;
  rig.mouth.position.y = rig.baseMouthY + (expression === 'happy' ? 0 : -0.02);
}

export function animateWheels(rig: VehicleRig, distance: number): void {
  rig.wheels.forEach((item) => {
    item.rotation.x += distance / item.userData.radius;
  });
}
