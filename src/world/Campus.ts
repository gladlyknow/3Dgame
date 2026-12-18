import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CampusWorld } from '../core/types';

const COLORS = {
  grass: 0x95ce44,
  grassDark: 0x79b765,
  road: 0x5389ac,
  roadEdge: 0xd7ecdc,
  cream: 0xffe5ac,
  coral: 0xf87973,
  ink: 0x173e50,
  leaf: 0x6fb96d,
  leafLight: 0x91ce77,
};

function matte(color: THREE.ColorRepresentation, roughness = 0.84): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function rounded(size: [number, number, number], color: THREE.ColorRepresentation, radius = 0.25): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), matte(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function plane(width: number, height: number, color: THREE.ColorRepresentation): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), matte(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

function createRoadRibbon(curve: THREE.CatmullRomCurve3, width: number, color: THREE.ColorRepresentation): THREE.Mesh {
  const steps = 64;
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(width / 2);
    vertices.push(point.x + side.x, 0.08, point.z + side.z, point.x - side.x, 0.08, point.z - side.z);
    uvs.push(0, t * 10, 1, t * 10);
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, matte(color, 0.93));
  mesh.receiveShadow = true;
  return mesh;
}

function createPaintedArrow(position: THREE.Vector3, rotation = 0): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.3);
  shape.lineTo(0.72, 0.3);
  shape.lineTo(0.28, 0.3);
  shape.lineTo(0.28, -1.1);
  shape.lineTo(-0.28, -1.1);
  shape.lineTo(-0.28, 0.3);
  shape.lineTo(-0.72, 0.3);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xbfe9ed, transparent: true, opacity: 0.74 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = rotation + Math.PI;
  mesh.position.copy(position).setY(0.105);
  return mesh;
}

function createTree(x: number, z: number, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.44, 3.2, 12), matte(0x936d50));
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  tree.add(trunk);
  const crownMaterial = matte(Math.sin(x*12+z)>.53 ? 0xff9da6 : Math.cos(z)>0 ? 0x89c833 : 0x50ad45);
  [[0, 4.1, 0], [-0.8, 3.7, 0.2], [0.72, 3.75, -0.12], [0.1, 4.62, -0.1]].forEach(([px, py, pz], index) => {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(index === 0 ? 1.55 : 1.18, 12, 10), crownMaterial);
    crown.position.set(px, py, pz);
    crown.scale.y = 1.04 + .31*Math.sin(x+z);
    crown.castShadow = true;
    tree.add(crown);
  });
  return tree;
}

function createCloud(x: number, y: number, z: number, scale: number): THREE.Group {
  const cloud = new THREE.Group();
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  const cloudMaterial = new THREE.MeshStandardMaterial({ color: 0xf8ffff, roughness: 1, transparent: true, opacity: 0.82 });
  [[-1.3, 0, 0], [0, 0.4, 0], [1.25, 0, 0], [0.4, -0.1, 0.2]].forEach(([px, py, pz], index) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(index === 1 ? 1.35 : 1.05, 16, 12), cloudMaterial);
    puff.position.set(px, py, pz);
    cloud.add(puff);
  });
  cloud.userData.drift = 0.16 + Math.random() * 0.12;
  return cloud;
}

function createSchoolSign(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context unavailable');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#173E50';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '900 112px Arial Rounded MT Bold, Arial, sans-serif';
  context.fillText('TIRE TOWN', 512, 92);
  context.fillStyle = '#F87973';
  context.font = '800 68px Arial Rounded MT Bold, Arial, sans-serif';
  context.fillText('SCHOOL', 512, 187);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.7), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  return mesh;
}

function createSchool(): THREE.Group {
  const school = new THREE.Group();
  school.position.z = 41;
  const ivory = 0xfff6d9, red = 0xe64532, gold = 0xffae25;
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number) {
    const m = rounded([w,h,d],color,Math.min(w,h,d,.72)*.34);
    m.position.set(x,y,z);
    school.add(m);
    return m;
  }
  function roof(x:number,y:number,w:number,h:number,d:number) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2,h,4),matte(red));
    peak.geometry.rotateY(Math.PI/4);
    peak.scale.set(w,1,d);
    peak.position.set(x,y+h/2,0);
    peak.castShadow = true;
    school.add(peak);
    box(x,y,0,w,.45,d,0xc8342b);
    box(x,y-.45,0,w-.75,.48,d-.75,ivory);
  }
  for (const side of [-1,1]) {
    const x = side*14;
    box(x,5,0,18,10,10,0xffd786);
    roof(x,10,19,4.2,12);
    box(x,4.95,-5,17.9,.38,.64,ivory);
    box(x,.57,-5,18,1.14,.6,0xf49657);
    for (const offset of [-6,-2,2,6]) {
      for (const y of [3,7.32]) {
        const px = x+offset;
        box(px,y,-5,2.86,3.14,.47,ivory);
        box(px,y,-5.24,2.36,2.66,.2,0x419ac6);
        box(px,y,-5.39,.14,2.7,.16,ivory);
        box(px,y+.34,-5.39,2.4,.16,.16,ivory);
        box(px,y-1.51,-5.3,3.2,.26,.9,ivory);
      }
    }
  }
  box(0,6,0,11.4,12,11,0xffedbe);
  box(0,3,-5.55,7,6,.4,0x186687);
  for(const side of [-1,1]){
    box(side*1.52,2.62,-5.8,2.82,5.2,.27,0x40b7ca);
    box(side*.51,2.6,-6.02,.15,1.1,.21,gold);
    box(side*4.7,3.5,-5.63,.86,7,1,ivory);
  }
  box(0,6.38,-5.42,11.9,.65,2.4,red);
  const sign = createSchoolSign();
  sign.position.set(0,8.7,-5.56);
  sign.rotation.y = Math.PI;
  school.add(sign);
  box(0,11.2,0,12,.69,11.7,red);
  box(0,14,0,8.6,6,9.4,0xffc05f);
  roof(0,17.4,10.4,5.8,11.3);
  for(const [radius,z,color] of [[2.5,-4.8,red],[2.26,-5,ivory]]){
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.32,48),matte(color));
    dial.rotation.x = Math.PI/2;
    dial.position.set(0,14,z);
    school.add(dial);
  }
  for(let i=0;i<12;i++){
    const a = i*Math.PI/6;
    box(Math.sin(a)*1.91,14+Math.cos(a)*1.91,-5.2,.16,.33,.1,COLORS.ink).rotation.z = -a;
  }
  box(-.53,14.52,-5.3,.19,1.65,.16,COLORS.ink).rotation.z = .8;
  box(.37,14.29,-5.33,.2,1.16,.16,COLORS.ink).rotation.z = -.91;
  box(0,24,0,.17,3.6,.17,gold);
  box(-1.45,24.95,0,2.91,1.38,.18,red);
  return school;
}

// Batch repeated scenery by shape so long fences and flower beds cost few draw calls.
function landscape(root:THREE.Group, road:THREE.CatmullRomCurve3) {
  const pose = new THREE.Object3D();
  function batch(geo:THREE.BufferGeometry,count:number,shadow:boolean) {
    const mesh = new THREE.InstancedMesh(geo,matte(0xffffff),count);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.count = 0;
    root.add(mesh);
    return (x:number,y:number,z:number,w:number,h:number,d:number,color:number,angle=0)=>{
      pose.position.set(x,y,z);
      pose.scale.set(w,h,d);
      pose.rotation.set(0,angle,0);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count,pose.matrix);
      mesh.setColorAt(mesh.count++,new THREE.Color(color));
    };
  }
  const fence = batch(new RoundedBoxGeometry(1,1,1,1,.15),240,true);
  const petals = batch(new THREE.IcosahedronGeometry(1,0),2520,false);
  const shrubs = batch(new THREE.SphereGeometry(1,12,8),260,true);
  for(let i=0;i<60;i++){
    const t = (i+.5)/78;
    const p = road.getPointAt(t);
    const v = road.getTangentAt(t);
    const angle = Math.atan2(v.x,v.z);
    for(const s of [-1,1]){
      const x = p.x+s*v.z*8.65, z = p.z-s*v.x*8.65;
      fence(x,.77,z,.23,1.54,.45,0xfff5d6,angle);
      if(i%2===0) for(const y of [.47,1.08]) fence(x,y,z,.15,.2,2.34,0xfff5d6,angle);
      shrubs(x+s*v.z, .38,z-s*v.x,1.03,.83+.37*Math.sin(i*9),1.15,i%3?0x54ae42:0x86c938);
      for(let j=0;j<3;j++){
        const a = i*41+j*19+s;
        const r = s*(6.88+.69*Math.sin(a));
        const fx=p.x+v.z*r,fz=p.z-v.x*r+j*.26;
        const y=.28+.12*Math.cos(a);
        petals(fx,y/2,fz,.044,y/2,.044,0x458636);
        for(let n=0;n<5;n++) {
          const theta=n*2*Math.PI/5;
          petals(fx+.13*Math.cos(theta),y+.12*Math.sin(theta),fz,.11,.11,.067,j===1?0xff987c:0xfffbe4);
        }
        petals(fx,y,fz-.06,.091,.097,.09,0xffb100);
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<50;i++){
      shrubs(side*(41+Math.sin(i)*1.4),.6,i-13,2.4,1.63+Math.sin(i*.57),2,i%3?0x63b73a:0x9acc40);
    }
    for(let i=0;i<8;i++) root.add(createTree(side*(44+i%2*3),-12+i*7,1.6+i%3*.31));
  }
  for (const side of [-1,1]) {
    for(let i=0;i<8;i++){
      root.add(createTree(side*(25+i*3),37+Math.sin(i*9)*3,1.6+.7*Math.cos(i*7)));
    }
    for(let i=0;i<12;i++){
      const bush = new THREE.Mesh(new THREE.SphereGeometry(1,12,8),matte(i%2?0x67b33f:0x98cc46));
      bush.position.set(side*(6.6+i*1.44),.37,35.29);
      bush.scale.set(1.21,.93+.22*Math.cos(i*4),1.08);
      bush.castShadow=true;
      root.add(bush);
    }
  }
  for(let i=-6;i<=6;i++) {
    const stripe=plane(.66,3.4,0xfff5dc);
    stripe.position.set(i*1.48,.097,-8.6);
    root.add(stripe);
  }
}

function createTireStack(x: number, z: number, colors: number[], scale = 1): THREE.Group {
  const stack = new THREE.Group();
  stack.position.set(x, 0, z);
  colors.forEach((color, index) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.82 * scale, 0.3 * scale, 12, 24), matte(color, 0.9));
    tire.rotation.x = Math.PI / 2;
    tire.position.y = 0.32 * scale + index * 0.48 * scale;
    tire.castShadow = true;
    stack.add(tire);
  });
  return stack;
}

function createLamp(x: number, z: number): THREE.Group {
  const lamp = new THREE.Group();
  lamp.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.8, 10), matte(0x53666d));
  pole.position.y = 2.9;
  lamp.add(pole);
  const head = rounded([0.8, 0.35, 0.52], 0xffe39d, 0.16);
  head.position.set(0, 5.75, 0.18);
  lamp.add(head);
  return lamp;
}

function decorateApproach(root: THREE.Group, road: THREE.CatmullRomCurve3, animated: THREE.Object3D[]) {
  const colors = [0xff5944,0xffc630,0x1681ed,0x15bb9c];
  const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(.23,.038,1.24),matte(0xffedbc),96);
  const pose = new THREE.Object3D();
  for (let i=0;i<48;i++) {
    const t=(i+.5)/48;
    const center=road.getPointAt(t);
    const tangent=road.getTangentAt(t);
    const across=new THREE.Vector3(tangent.z,0,-tangent.x);
    for (const side of [-1,1]) {
      pose.position.copy(center).addScaledVector(across,side*5.76).setY(.1);
      pose.rotation.y=Math.atan2(tangent.x,tangent.z);
      pose.updateMatrix();
      edge.setMatrixAt(i*2+(side+1)/2,pose.matrix);
      if(i%6===2 && i<38) {
        const p=center.clone().addScaledVector(across,side*(10+i%4));
        root.add(createTree(p.x,p.z,1.35+i%3*.22));
        const hedge=rounded([2.6,1.4,4],0x39a868,.65);
        hedge.position.set(p.x-side*1.6,.52,p.z+1.6);
        root.add(hedge);
      }
    }
  }
  root.add(edge);
  landscape(root,road);
  for (let i=0;i<14;i++) {
    const home=new THREE.Group();
    home.position.set((i%2?1:-1)*(25+Math.cos(i)*4),0,i<8 ? -59+Math.floor(i/2)*13 : -76-Math.floor((i-8)/2)*13);
    home.rotation.y=(i%2?1:-1)*.56 + (i<8 ? 0 : Math.PI);
    const wall=rounded([9,6,7],i%3?0xffdb94:0xfff4ca,.4);
    wall.position.y=3;
    const top=new THREE.Mesh(new THREE.ConeGeometry(7.5,4.2,4),matte(colors[i%4]));
    top.rotation.y=Math.PI/4;
    top.position.y=8;
    top.castShadow=true;
    home.add(wall,top);
    for(const x of [-2.7,0,2.7]) {
      const window=rounded([1.6,2,.3],0x2883a9,.14);
      window.position.set(x,3.3,-3.5);
      const sill=rounded([2,.25,.6],0xffffe7,.1);
      sill.position.set(x,2.3,-3.55);
      home.add(window,sill);
    }
    root.add(home);
  }

  for(const [x,z] of [[-4,-53],[-5,-34]]) {
    const cable:THREE.Vector3[]=[];
    for(const side of [-1,1]) {
      const post=rounded([.25,8,.25],0xffe5a4,.11);
      post.position.set(x+side*8,4,z);
      root.add(post);
    }
    for(let i=-8;i<=8;i++) {
      const y=6.7+i*i*.019;
      cable.push(new THREE.Vector3(x+i,y,z));
      const flag=new THREE.Mesh(new THREE.ConeGeometry(.54,1.05,4),matte(colors[(i+8)%4]));
      flag.scale.z=.08;
      flag.rotation.z=Math.PI+i*.027;
      flag.position.set(x+i,y-.48,z);
      flag.userData.pennant = true;
      animated.push(flag);
      root.add(flag);
    }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cable),24,.036,5,false),matte(0x244265)));
  }
}

export function createCampus(): CampusWorld {
  const root = new THREE.Group();
  root.name = 'Tire Town School campus';
  const animated: THREE.Object3D[] = [];

  const ground = plane(280, 280, COLORS.grass);
  ground.position.y = -0.02;
  root.add(ground);

  // Keep the road and village going beyond the playable area for the opening orbit.
  const lane = plane(12,49,COLORS.road);
  lane.position.set(0,.08,-112.5);
  root.add(lane);
  const tunnel = rounded([18,17,3],0xffc477,1.45);
  tunnel.position.set(0,1,-108);
  root.add(tunnel);
  const opening = new THREE.Mesh(new THREE.CircleGeometry(6.1,48),matte(0x24405c));
  opening.position.set(0,.1,-106.45);
  opening.scale.y=1.19;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(6.4,.54,10,48),matte(0xfff2cc));
  trim.position.copy(opening.position);
  trim.scale.y=1.19;
  root.add(opening,trim);
  for(let i=0;i<6;i++){
    const dash=plane(.24,1.95,0xfff7d7);
    dash.position.set(0,.09,-89-i*3);
    root.add(dash);
  }
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x = side*(10+Math.sin(i*3.81)*1.5);
      root.add(createTree(x,-88-i*5,1.2+.45*Math.cos(i*2)));
      const hedge = rounded([3,1.45,5.3],i%2?0x58b738:0x79c83b,.68);
      hedge.position.set(side*8,.62,-90-i*5);
      root.add(hedge);
    }
    for(let i=0;i<4;i++){
      const hill = new THREE.Mesh(new THREE.SphereGeometry(18,20,12),matte(i%2?0x7bc768:0x54b796));
      hill.scale.y=.78;
      hill.position.set(side*(12+i*17),-3,-131+i*8);
      root.add(hill);
    }
  }

  const approachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -88),
    new THREE.Vector3(0, 0, -70),
    new THREE.Vector3(-4, 0, -53),
    new THREE.Vector3(-6, 0, -38),
    new THREE.Vector3(-2, 0, -24),
    new THREE.Vector3(0, 0, -12),
  ]);
  decorateApproach(root,approachCurve,animated);
  root.add(createRoadRibbon(approachCurve, 12, COLORS.road));
  const parkingLot = plane(76, 48, 0x839da9);
  parkingLot.position.set(0, 0.05, 12);
  root.add(parkingLot);

  for (let i = 0; i < 7; i += 1) {
    const point = approachCurve.getPoint(0.16 + i * 0.115);
    root.add(createPaintedArrow(point, point.x < -3 ? -0.16 : 0));
  }
  [[0, -7], [0, 5], [12, 15], [21, 20]].forEach(([x, z], index) => {
    root.add(createPaintedArrow(new THREE.Vector3(x, 0, z), index > 1 ? -Math.PI / 2 : 0));
  });

  const gateLeft = rounded([1.2, 4.6, 1.2], COLORS.cream, 0.34);
  gateLeft.position.set(-8.2, 2.3, -23);
  const gateRight = gateLeft.clone();
  gateRight.position.x = 8.2;
  root.add(gateLeft, gateRight);
  const gateBanner = rounded([17.1, 1.1, 1.05], COLORS.coral, 0.42);
  gateBanner.position.set(0, 4.85, -23);
  gateBanner.position.y=6.1;
  gateBanner.scale.y=1.94;
  for(const post of [gateLeft,gateRight]){
    post.scale.y=1.4;
    post.position.y=3.1;
    const finial=new THREE.Mesh(new THREE.SphereGeometry(.79,16,12),matte(0xffc02e));
    finial.position.set(post.position.x,7.44,-23);
    root.add(finial);
  }
  const welcome=createSchoolSign();
  welcome.rotation.y=Math.PI;
  welcome.position.set(0,6.1,-23.57);
  welcome.scale.setScalar(.8);
  gateBanner.material=matte(0xfff4d9);
  const arch = new THREE.Group();
  arch.name = 'Gate lintel';
  arch.add(gateBanner,welcome);
  root.add(arch);

  root.add(createSchool());
  // A slide and a climbing tower on the lawn beyond the driving boundary.
  const court=plane(16,28,0x28aa97);
  court.position.set(54,.01,12);
  root.add(court);
  for(const z of [0,24]){
    const pole=rounded([.26,4,.26],0xfffaf0,.1);
    pole.position.set(54,2,z);
    const board=rounded([3,1.85,.2],0xfff7dd,.1);
    board.position.set(54,4,z);
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(.56,.07,8,24),matte(0xf64223));
    hoop.rotation.x=Math.PI/2;
    hoop.position.set(54,3.45,z===0?.64:23.36);
    root.add(pole,board,hoop);
  }
  const centre=new THREE.Mesh(new THREE.RingGeometry(2.6,2.82,48),matte(0xffffdc));
  centre.rotation.x=-Math.PI/2;
  centre.position.set(54,.024,12);
  root.add(centre);
  const play = new THREE.Group();
  play.position.set(-41,0,12);
  root.add(play);
  for(const x of [-2,2]) for(const z of [-2,2]){
    const pole=rounded([.46,7,.46],0xffb031,.19);
    pole.position.set(x,3.5,z);
    play.add(pole);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5,2.9,4),matte(0x13aea9));
  roof.rotation.y=Math.PI/4;
  roof.position.y=8.4;
  play.add(roof);
  const deck=rounded([5,.46,5],0xff774f,.18);
  deck.position.y=4.3;
  play.add(deck);
  for(let i=-1;i<=1;i++){
    const chute=rounded([i===0?2.6:.31,i===0?.36:.86,9],i===0?0xffc823:0xfe5734,.15);
    chute.rotation.x=.47;
    chute.position.set(i*1.34,2.23+Math.abs(i)*.29,6.25);
    play.add(chute);
  }

  const curbMaterial = matte(COLORS.roadEdge);
  [[-38, 12, 0.62, 48], [38, 12, 0.62, 48], [-22, -12, 32, .62], [22, -12, 32, .62]].forEach(([x, z, width, depth]) => {
    const curb = new THREE.Mesh(new RoundedBoxGeometry(width, 0.3, depth, 4, 0.12), curbMaterial);
    curb.position.set(x, 0.15, z);
    curb.receiveShadow = true;
    root.add(curb);
  });

  [-29, -20, -11, 11].forEach((x) => {
    const line = rounded([0.18, 0.05, 8], 0xe8f0df, 0.03);
    line.position.set(x, 0.1, 19);
    root.add(line);
  });

  const quietPatch = plane(19, 16, 0x8fc373);
  quietPatch.position.set(26, 0.085, 23);
  root.add(quietPatch);
  root.add(createTireStack(23, 25, [0xf0b64f, 0x62b9b0, 0xf87973]));
  root.add(createTireStack(29, 22, [0x7188d8, 0xf3cf70], 1.15));
  root.add(createTireStack(31, 28, [0xf87973, 0xffd66f, 0x62b9b0], 0.86));
  const bench = rounded([5.6, 0.45, 1.2], 0xb87a51, 0.2);
  bench.position.set(25.5, 1.15, 31);
  root.add(bench);
  [-2.1, 2.1].forEach((x) => {
    const leg = rounded([0.35, 1.2, 0.65], 0x7d624e, 0.12);
    leg.position.set(25.5 + x, 0.6, 31);
    root.add(leg);
  });

  [[-34, -31, 1.15], [29, -27, 1.05], [-30, 31, 1.18], [38, 31, 1.1], [-24, -58, 1], [22, -51, 1.2], [-18, -73, 0.9], [18, -76, 0.92]].forEach(([x, z, scale]) => {
    root.add(createTree(x, z, scale));
  });
  [[-34, -9], [34, -9], [-34, 24], [34, 24]].forEach(([x, z]) => root.add(createLamp(x, z)));

  for (let i = 0; i < 10; i += 1) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(15 + (i % 3) * 4, 24, 12), matte(i % 2 ? 0x7bbd73 : 0x8dca7c));
    const angle = (i / 10) * Math.PI * 2;
    hill.position.set(Math.cos(angle) * 101, -9, Math.sin(angle) * 108);
    hill.scale.y = 0.7;
    if (hill.position.z < -60 && Math.abs(hill.position.x)<33) continue;
    root.add(hill);
  }

  [[15,11,-111,1.65],[-12,13,-105,1.95],[-45, 15, 36, 2.3],[33, 22, 48, 2.6],[-25, 16, -6, 1.3],[-32, 18, -52, 1.8], [25, 23, -30, 1.35], [4, 26, 5, 1.2]].forEach(([x, y, z, scale]) => {
    const cloud = createCloud(x, y, z, scale);
    animated.push(cloud);
    root.add(cloud);
  });



  return {
    root,
    schoolFocus: new THREE.Vector3(0, 5.5, 38),
    arrivalTarget: new THREE.Vector3(-2, 0, -26),
    crossingTarget: new THREE.Vector3(0, 0, -6),
    tireCorner: new THREE.Vector3(25, 0, 24),
    animated,
  };
}

export function createTrail(root: THREE.Group) {
  const trail = new THREE.Group();
  root.add(trail);
  const gold = 0xffbc46, mint = 0x40bcac, cream = 0xfff0ca;
  const block = (x:number, y:number, z:number, w:number, h:number, d:number, color:number) => {
    const mesh = rounded([w,h,d], color, Math.min(w,h,d)*.18);
    mesh.position.set(x,y,z);
    trail.add(mesh);
    return mesh;
  };
  // 营地木琴、赛道旗、维修棚和洗车拱门
  for (let i=0; i<7; i++) {
    block(15-i, 1.7, 29, .86, 3-i*.26, .45, [mint,gold,COLORS.coral][i%3]);
  }
  block(12,.46,29,8,.7,1,cream);
  for (const [x,z] of [[-4,18],[-22,18],[-26,3],[-8,2]]) {
    for (const side of [-1,1]) {
      block(x,.18,z+side*3.7,1,.3,1,gold);
      block(x,1.5,z+side*3.7,.14,3,.14,cream);
      block(x+.65,2.6,z+side*3.7,1.3,.88,.14,side===1?mint:COLORS.coral);
    }
  }
  for (let i=0;i<8;i++) block(-8,.105,-1.5+i,.7,.03,.95,i%2?cream:COLORS.ink);
  for (const x of [3,9]) block(x,2,8,.45,4,.45,cream);
  block(6,4,8,7.5,.6,4,COLORS.coral);
  trail.add(createTireStack(6,8,[COLORS.ink,gold,COLORS.ink]));
  for (const z of [-10,-2]) {
    block(-31,2.6,z,4,5,.9,mint);
    for (let i=0;i<5;i++) block(-31,.7+i*.9,z+(z===-10?1:-1),3,.78,1.4,i%2?0x56bbe4:cream);
  }
  block(-31,5.3,-6,4.5,1.1,10,mint);
  for (let i=0;i<5;i++) block(-31,4.3,-8+i,2.8,1, .8,0x86deed);
  block(9,.1,-6,.55,.04,6,cream);
  const stop = new THREE.Mesh(new THREE.CircleGeometry(1,8), matte(0xde4434));
  stop.position.set(9,2.8,-10);
  stop.rotation.y = Math.PI/2;
  trail.add(stop);
  block(8.9,1.3,-10,.13,2.6,.13,cream);
  block(9.03,2.8,-10,.05,.24,1.4,cream);

  const marker = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.25,2.52,64), new THREE.MeshBasicMaterial({color:gold}));
  ring.rotation.x = -Math.PI/2;
  ring.position.y = .16;
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(.73), matte(gold));
  pin.position.y = 3.5;
  marker.add(ring,pin);
  trail.add(marker);
  const spare = new THREE.Mesh(new THREE.TorusGeometry(.62,.24,12,32), matte(COLORS.ink));
  spare.rotation.x = Math.PI/2;
  root.add(spare);
  spare.visible = trail.visible = false;
  return {trail, marker, pin, spare};
}
