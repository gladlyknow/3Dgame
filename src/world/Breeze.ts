import * as THREE from 'three';
import { contactMaterial } from './Finishes';

// Share one crown mesh for the whole grove and sway each cluster about its trunk.
export function plantGrove(root:THREE.Group,road:THREE.CatmullRomCurve3,compact:boolean) {
  const trees=root.children.filter(t=>t.name==='Tree');
  const pose=new THREE.Object3D();
  const leaves=new THREE.InstancedMesh(new THREE.SphereGeometry(1,compact?10:14,compact?7:10),
    new THREE.MeshStandardMaterial({roughness:.84}),trees.length*7);
  const shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),contactMaterial(),trees.length);
  leaves.castShadow=leaves.receiveShadow=true;
  root.add(leaves,shade);
  const palette=[0xff92a4,0x80c731,0x40ab50,0xffc8c1,0xa6d934,0x60bf39];
  const clusters=trees.flatMap((tree,i)=>{
    const {x,z}=tree.position,s=tree.scale.x;
    pose.position.set(x,.014,z);
    pose.rotation.set(-Math.PI/2,0,0);
    pose.scale.set(5*s,4.6*s,1);
    pose.updateMatrix();
    shade.setMatrixAt(i,pose.matrix);
    const k=Math.sin(x*12+z)>.53 ? 0 : Math.cos(z)>0 ? 1 : 2;
    return Array.from({length:7},(_,j)=>{
      const a=j*2.4+x;
      const r=j===0 ? 0 : 1.04;
      leaves.setColorAt(i*7+j,new THREE.Color(palette[k+(j%3===1 ? 3 : 0)]));
      return {x:x+s*r*Math.cos(a),z:z+s*r*Math.sin(a),y:(j===0?4.74:3.67+.36*Math.sin(j*4))*s,
        size:s*(j===0?1.51:1.03+.16*Math.cos(j*2)),phase:x+z*.43};
    });
  });

  const petals=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),
    new THREE.MeshStandardMaterial({color:0xffb0bc}),126);
  const wings=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),
    new THREE.MeshStandardMaterial({roughness:.65}),48);
  petals.frustumCulled=wings.frustumCulled=false;
  root.add(petals,wings);
  const anchors=Array.from({length:12},(_,i)=>{
    const p=road.getPointAt(.09+i*.065);
    p.x+=(i%2===0?1:-1)*6.47;
    for(let n=0;n<4;n++) wings.setColorAt(i*4+n,new THREE.Color([0xff7927,0xffce15,0x3288ff,0xb35bff][i%4]));
    return p;
  });

  function move(t:number){
    pose.rotation.set(0,0,0);
    clusters.forEach(({x,y,z,size,phase},i)=>{
      pose.position.set(x+.095*Math.sin(t*1.7+phase),y,z+.045*Math.cos(t*1.2+phase));
      pose.scale.set(size,size*1.12,size);
      pose.updateMatrix();
      leaves.setMatrixAt(i,pose.matrix);
    });
    leaves.instanceMatrix.needsUpdate=true;
    for(let i=0;i<petals.count;i++){
      const p=anchors[i%anchors.length];
      const a=t*.94+i*7.34;
      const h=(i*3.7+t*.69)%6;
      const size=.087*Math.min(1,h,6-h);
      pose.position.set(p.x*.76+Math.sin(a)*1.26+i%3-1,6.15-h,p.z+Math.cos(a*.58)*2);
      pose.scale.set(size,.24*size,.61*size);
      pose.rotation.set(a,a*.55,a*.73);
      pose.updateMatrix();
      petals.setMatrixAt(i,pose.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
    anchors.forEach((p,i)=>{
      const a=t*1.53+i*2.5;
      const flap=.45+.8*Math.sin(a*9);
      for(let j=0;j<4;j++){
        const side=j<2 ? -1:1, size=j%2===0?.16:.11;
        pose.position.set(p.x+Math.sin(a)*.66+side*size*Math.cos(flap),
          1.06+.24*Math.sin(a*2)+size*Math.sin(flap),p.z+Math.cos(a*.72)*.8+(j%2)*.2);
        pose.scale.set(size,.032,size*.8);
        pose.rotation.set(.51,0,side*flap);
        pose.updateMatrix();
        wings.setMatrixAt(i*4+j,pose.matrix);
      }
    });
    wings.instanceMatrix.needsUpdate=true;
  }
  move(0);
  return move;
}
