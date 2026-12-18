import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
  const eyeWhite = material(0xfbfdf4, 0.55);
  const eyeInk = material(0x173e50, 0.7);
  const pupils: THREE.Mesh[] = [];
  const eyebrows: THREE.Mesh[] = [];

  [-0.48, 0.48].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32 * scale, 20, 16), eyeWhite);
    eye.scale.y = 1.12;
    eye.position.set(x * scale, y, z);
    group.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13 * scale, 16, 12), eyeInk);
    pupil.position.set(x * scale, y - 0.01 * scale, z + 0.28 * scale);
    group.add(pupil);
    pupils.push(pupil);

    const brow = roundedMesh([0.42 * scale, 0.075 * scale, 0.07 * scale], 0x173e50, 0.035, 3);
    brow.position.set(x * scale, y + 0.48 * scale, z + 0.24 * scale);
    brow.userData.baseY = brow.position.y;
    group.add(brow);
    eyebrows.push(brow);
  });

  const mouth = roundedMesh([0.74 * scale, 0.1 * scale, 0.08 * scale], 0x173e50, 0.04, 3);
  const baseMouthY = y - 0.62 * scale;
  mouth.position.set(0, baseMouthY, z + 0.33 * scale);
  group.add(mouth);
  return { pupils, eyebrows, mouth, baseMouthY };
}

export function createEddy(): VehicleRig {
  const group = new THREE.Group();
  group.name = 'Eddy';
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
  part(0,2.31,1.075,2.23,1.14,.34,.17,glass).rotation.x = -.13;
  part(0,2.28,-1.65,2.1,.93,.29,.14,0x38799e);
  part(0,1.55,1.53,2.29,.6,1.32,.29,red);
  for (const sign of [-1,1]) {
    part(0,.79,sign*2.04,2.78,.33,.41,.16,cream);
    part(sign*1.2,2.26,-.28,.24,.9,1.92,.12,0x418eb5);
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
  leather(0,4.16,-.27,.67,.39,.23,.11,0xce691a);
  leather(0,3.61,-.25,1.82,1.21,1.32,.32,0xffae10);
  leather(0,3.43,-.88,1.31,.6,.21,.1,0xf28a14);
  leather(0,3.92,-.88,1.67,.57,.25,.12,0xffcf26);
  for(const s of [-1,1]){
    leather(s*.54,3.64,-1,.16,.71,.08,.04,0xac4819);
    leather(s*.54,3.62,-1.05,.24,.21,.08,.035,cream);
    leather(s*.54,3.58,.4,.16,.76,.12,.05,0xb65321);
  }
  leather(0,3.9,.43,1.56,.45,.17,.08,0xffc523);
  leather(0,3.69,.53,.34,.26,.1,.048,cream);
  const pupils:THREE.Mesh[] = [], eyebrows:THREE.Mesh[] = [];
  for(const s of [-1,1]){
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(.21,24,16).scale(.93,1.34,.52),material(0x332034,.25));
    pupil.position.set(s*.51,2.26,1.25);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.063,12,8),material(0xffffff));
    glint.position.set(.055,.115,.09);
    pupil.add(glint);
    body.add(pupil);
    pupils.push(pupil);
    const brow = part(s*.51,2.67,1.24,.36,.08,.08,.04,0x632d26);
    brow.userData.baseY = brow.position.y;
    eyebrows.push(brow);
  }
  const smile = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.39,.1,0),new THREE.Vector3(0,-.26,0),new THREE.Vector3(.39,.1,0));
  const mouth = new THREE.Mesh(new THREE.TubeGeometry(smile,20,.056,10,false),material(0x521728));
  mouth.position.set(0,1.14,2.16);
  body.add(mouth);
  const wheels = [-1,1].flatMap(side=>[wheel(side*1.38,1.25),wheel(side*1.38,-1.28)]);
  group.add(...wheels);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(4.9,6.2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.12,.06,.12,.52*(1.-smoothstep(.22,.5,length(v-.5))));}'
  }));
  contact.rotation.x = -Math.PI/2;
  contact.position.y = .117;
  group.add(contact);
  return {group,wheels,pupils,eyebrows,mouth,baseMouthY:1.14,expression:'happy'};
}

export function createPoppy(): VehicleRig {
  const group = new THREE.Group();
  group.name = 'Poppy';
  const base = roundedMesh([2.55, 0.72, 3.4], 0xd95560, 0.3);
  base.position.y = 0.78;
  group.add(base);
  const body = roundedMesh([2.34, 1.42, 2.65], 0xf87973, 0.52, 7);
  body.position.set(0, 1.58, 0.28);
  group.add(body);
  const canopy = roundedMesh([1.78, 0.78, 1.22], 0x4ab8b4, 0.34, 6);
  canopy.position.set(0, 2.42, -0.18);
  group.add(canopy);
  const ribbon = roundedMesh([0.68, 0.22, 0.3], 0xffe39d, 0.1);
  ribbon.position.set(0, 2.95, -0.14);
  group.add(ribbon);
  const wheels = [wheel(-1.18, 1.06, 0.57), wheel(1.18, 1.06, 0.57), wheel(-1.18, -1.02, 0.57), wheel(1.18, -1.02, 0.57)];
  wheels.forEach((item) => group.add(item));
  const face = addFace(group, 1.63, 1.68, 0.75);
  setExpression({ group, wheels, ...face, expression: 'happy' }, 'happy');
  return { group, wheels, ...face, expression: 'happy' };
}

export function createLongBus(): VehicleRig {
  const group = new THREE.Group();
  group.name = 'Long school vehicle';
  const base = roundedMesh([3.05, 0.76, 8.7], 0xce7551, 0.28);
  base.position.y = 0.9;
  group.add(base);
  const body = roundedMesh([2.85, 2.5, 8.2], 0xffce73, 0.5, 6);
  body.position.y = 2.05;
  group.add(body);
  const stripe = roundedMesh([2.92, 0.35, 7.58], 0xf47d61, 0.14);
  stripe.position.set(0, 1.6, -0.15);
  group.add(stripe);
  for (let z = -2.6; z <= 2.7; z += 1.75) {
    const windowMesh = roundedMesh([2.9, 0.72, 1.08], 0x90dce9, 0.15);
    windowMesh.position.set(0, 2.62, z);
    group.add(windowMesh);
  }
  const wheels = [wheel(-1.46, 2.75, 0.7), wheel(1.46, 2.75, 0.7), wheel(-1.46, -2.75, 0.7), wheel(1.46, -2.75, 0.7)];
  wheels.forEach((item) => group.add(item));
  const face = addFace(group, 1.75, 4.15, 0.8);
  return { group, wheels, ...face, expression: 'happy' };
}

export function createRaceCar(): VehicleRig {
  const group = new THREE.Group();
  group.name = 'Zippy';
  const base = roundedMesh([2.65, 0.56, 4.15], 0xb93b4f, 0.23);
  base.position.y = 0.7;
  group.add(base);
  const nose = roundedMesh([2.25, 0.72, 2.48], 0xef5264, 0.32, 6);
  nose.position.set(0, 1.05, 0.92);
  group.add(nose);
  const canopy = roundedMesh([1.5, 0.82, 1.38], 0x6b5b9e, 0.32, 6);
  canopy.position.set(0, 1.67, -0.48);
  group.add(canopy);
  const spoiler = roundedMesh([2.55, 0.18, 0.4], 0xffd96d, 0.08);
  spoiler.position.set(0, 1.42, -1.95);
  group.add(spoiler);
  const wheels = [wheel(-1.18, 1.22, 0.58), wheel(1.18, 1.22, 0.58), wheel(-1.18, -1.28, 0.63), wheel(1.18, -1.28, 0.63)];
  wheels.forEach((item) => group.add(item));
  const face = addFace(group, 1.1, 2.13, 0.66);
  setExpression({ group, wheels, ...face, expression: 'happy' }, 'happy');
  return { group, wheels, ...face, expression: 'happy' };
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
    item.rotation.x += distance / 0.62;
  });
}
