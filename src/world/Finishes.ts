import * as THREE from 'three';

// Small, repeatable tiles. Keep the random stream local so replaying a story
// doesn't repaint the lawn or move the highlights on the road.
function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function surface(kind: 'meadow'|'asphalt'|'paving', x: number, y: number) {
  const random = randomStream(53);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grass = kind === 'meadow';
  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0,0,512,512);
  // Wrap broad patches over the seam, then add fine stippling.
  for(let i=0;i<64;i++){
    const px = random()*512, py = random()*512;
    const r = 24+random()*76;
    for (const u of [-512,0,512]) for (const v of [-512,0,512]) {
      const gradient = ctx.createRadialGradient(px+u,py+v,0,px+u,py+v,r);
      gradient.addColorStop(0, grass ? 'rgba(75,150,89,.12)' : 'rgba(76,85,123,.028)');
      gradient.addColorStop(1,'transparent');
      ctx.fillStyle=gradient;
      ctx.fillRect(px+u-r,py+v-r,r*2,r*2);
    }
  }
  const data = ctx.getImageData(0,0,512,512);
  for(let i=0;i<data.data.length;i+=4){
    const shift = (random()-.5)*(grass ? 32 : 22);
    for(let c=0;c<3;c++) data.data[i+c]+=shift;
  }
  ctx.putImageData(data,0,0);
  if(grass) {
    for(let i=0;i<720;i++){
      const u=random()*512,v=random()*512;
      ctx.strokeStyle=i%2?'#60965b6b':'#ffffbd99';
      ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.moveTo(u-3,v-3);ctx.lineTo(u,v);ctx.lineTo(u+2,v-5);
      ctx.stroke();
    }
  } else if(kind==='paving'){
    ctx.strokeStyle='#8e89854d';
    ctx.lineWidth=2;
    for(let row=0;row<4;row++){
      for(let col=-1;col<2;col++)ctx.strokeRect(col*256+(row%2)*128,row*128,256,128);
    }
  } else {
    const shade=ctx.createLinearGradient(0,0,512,0);
    for (const edge of [0,1]) {
      shade.addColorStop(edge,'#29476563');
      shade.addColorStop(edge ? .85 : .15,'#29476500');
    }
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,512,512);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(x,y);
  texture.anisotropy=4;
  return texture;
}

// Directional sky and reflected strips of sunlight for the lacquer and glass.
export function skyReflection() {
  const canvas=document.createElement('canvas');
  canvas.width=256; canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const sky=ctx.createLinearGradient(0,0,0,128);
  sky.addColorStop(0,'#2c9ff6');
  sky.addColorStop(.37,'#d8faff');
  sky.addColorStop(.49,'#fff8d7');
  sky.addColorStop(.54,'#405a56');
  sky.addColorStop(1,'#a0978c');
  ctx.fillStyle=sky;ctx.fillRect(0,0,256,128);
  ctx.fillStyle='white';
  for(let i=0;i<4;i++)ctx.fillRect(i*65,37,38,17);
  const env=new THREE.CanvasTexture(canvas);
  env.mapping=THREE.EquirectangularReflectionMapping;
  env.colorSpace=THREE.SRGBColorSpace;
  return env;
}

export function contactMaterial() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d')!;
  const soft=ctx.createRadialGradient(32,32,4,32,32,32);
  soft.addColorStop(0,'#25133294');
  soft.addColorStop(.48,'#26123d58');
  soft.addColorStop(1,'#241e4300');
  ctx.fillStyle=soft;ctx.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
}

// Only opaque, immobile scenery is batched. Leave moving parts and textured
// signs independent. Split batches by area to preserve frustum culling.
export function batchScenery(root: THREE.Group) {
  const buckets=new Map<string,THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[]>();
  root.updateMatrixWorld(true);
  root.traverse(node=>{
    if(!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh || node.children.length) return;
    for(let p:THREE.Object3D|null=node;p&&p!==root;p=p.parent) {
      if(p.userData.dynamic || p.userData.pennant || p.userData.drift || p.name==='Gate lintel') return;
    }
    const m=node.material;
    if(!(m instanceof THREE.MeshStandardMaterial) || m.map || m.transparent || m.vertexColors) return;
    const v=new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
    const key=[Math.floor(v.x/32),Math.floor(v.z/32),m.roughness,node.castShadow,node.receiveShadow].join(':');
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key)!.push(node);
  });
  const inverse=root.matrixWorld.clone().invert();
  for(const nodes of buckets.values()){
    if(nodes.length<4) continue;
    const first=nodes[0];
    const positions:number[]=[], normals:number[]=[], colors:number[]=[], indices:number[]=[];
    const vec=new THREE.Vector3();
    for(const mesh of nodes){
      const g=mesh.geometry;
      const pos=g.getAttribute('position'),normal=g.getAttribute('normal');
      const matrix=inverse.clone().multiply(mesh.matrixWorld);
      const n=new THREE.Matrix3().getNormalMatrix(matrix);
      const offset=positions.length/3;
      for(let i=0;i<pos.count;i++){
        vec.fromBufferAttribute(pos,i).applyMatrix4(matrix);
        positions.push(vec.x,vec.y,vec.z);
        vec.fromBufferAttribute(normal,i).applyNormalMatrix(n);
        normals.push(vec.x,vec.y,vec.z);
        const {r,g,b}=mesh.material.color;
        colors.push(r,g,b);
      }
      for(let i=0;i<(g.index?.count??pos.count);i++) indices.push(offset+(g.index?.getX(i)??i));
      mesh.removeFromParent();
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    const batch=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:first.material.roughness}));
    batch.castShadow=first.castShadow;
    batch.receiveShadow=first.receiveShadow;
    root.add(batch);
  }
}
