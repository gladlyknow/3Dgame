import * as THREE from 'three';
import { AudioManager } from '../core/AudioManager';
import { InputManager } from '../core/InputManager';
import type { CameraPose } from '../core/types';
import { Chapter, starts, stops, stories, point } from '../episodes/Chapter';
import { skyReflection } from '../world/Finishes';
import { createTrail, createCampus } from '../world/Campus';
import { animateWheels, createEddy, createLongBus, createPoppy, createRaceCar } from '../characters/Vehicles';
import { Episode01 } from '../episodes/episode01/Episode01';
import { Hud } from '../ui/Hud';

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 260);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly clock = new THREE.Clock();
  private readonly hud = new Hud();
  private readonly input = new InputManager();
  private readonly audio = new AudioManager();
  private readonly compact = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4;
  private readonly campus = createCampus(this.compact);
  private readonly arch = this.campus.root.getObjectByName('Gate lintel')!;
  private readonly trail = createTrail(this.campus.root);
  private readonly chapter = new Chapter(this.audio);
  private readonly guide = document.querySelector<HTMLButtonElement>('#guide')!;
  private guided = true;
  private age = 0;
  private stopTime = 0;
  private readonly player = createEddy();
  private readonly body = this.player.group.getObjectByName('Suspension')!;
  private readonly bag = this.player.group.getObjectByName('Satchel')!;
  private readonly sun = new THREE.DirectionalLight(0xffefd6, 2.9);
  private readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private elapsed = 0;
  private greeting = false;
  private readonly bus = createLongBus();
  private readonly raceCar = createRaceCar();
  private readonly poppy = createPoppy();
  private readonly episode: Episode01;
  private cameraLook = new THREE.Vector3(0, 1.8, -66);
  private heading = 0;
  private speed = 0;
  private speedLimit: number | null = null;
  private drivingLocked = false;
  private playing = false;
  private paused = false;
  private cameraBump = 0;
  private idleTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.setupRenderer();
    this.setupScene();

    this.player.group.position.set(0, 0, -72);
    this.player.group.rotation.y = this.heading;
    this.scene.add(this.player.group, this.bus.group, this.raceCar.group, this.poppy.group);

    this.episode = new Episode01({
      player: this.player,
      bus: this.bus,
      raceCar: this.raceCar,
      poppy: this.poppy,
      campus: this.campus,
      hud: this.hud,
      audio: this.audio,
      getSpeed: () => this.speed,
      setSpeedLimit: (limit, safety = false) => this.setSpeedLimit(limit, safety),
      setDrivingLocked: (locked) => {
        this.drivingLocked = locked;
        if (locked) this.input.reset();
      },
      addCameraBump: (amount) => {
        this.cameraBump = Math.max(this.cameraBump, amount);
      },
      onComplete: () => this.visit(0),
    });

    this.bindUI();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.playing && !this.paused) this.setPaused(true);
    });
    this.resize();
    this.camera.position.set(-7.7, 5.95, -64.7);
    this.cameraLook.set(0,1.65,-71.4);
    this.camera.lookAt(this.cameraLook);
    this.renderer.setAnimationLoop(() => this.frame());
    this.hud.setSoundState(this.audio.enabled);
    this.hud.ready();
  }

  private setupRenderer(): void {
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  private setupScene(): void {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(210,32,16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite:false,
      vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying float h;
        void main(){
          gl_FragColor=vec4(mix(vec3(.8,.96,1.),vec3(.035,.59,.91),smoothstep(-.06,.37,h)),1.);
          #include <colorspace_fragment>
        }`
    }));
    this.camera.add(sky);
    this.scene.add(this.camera);
    this.scene.fog = new THREE.Fog(0xfff3df, 39, 164);
    this.scene.add(this.campus.root);
    const reflection=skyReflection();
    for(const rig of [this.player,this.poppy,this.bus,this.raceCar]){
      rig.group.traverse(m=>{
        if(m instanceof THREE.Mesh && m.material instanceof THREE.MeshStandardMaterial && m.material.roughness<.7){
          m.material.envMap=reflection;
          m.material.envMapIntensity=.46;
        }
      });
    }

    const hemisphere = new THREE.HemisphereLight(0xfffcff, 0xffdacf, 1.48);
    this.scene.add(hemisphere);
    const sun = this.sun;
    sun.position.set(-30, 46, -34);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.compact ? 1024 : 2048);
    sun.shadow.camera.left = -40;
    sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 42;
    sun.shadow.camera.bottom = -42;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 145;
    sun.shadow.bias = -0.00015;
    sun.shadow.normalBias = .035;
    sun.shadow.intensity = .68;
    this.scene.add(sun,sun.target);

    const warmFill = new THREE.DirectionalLight(0xffc98d, 0.62);
    warmFill.position.set(26, 17, -15);
    this.scene.add(warmFill);
  }

  private bindUI(): void {
    const ages = document.querySelectorAll<HTMLInputElement>('[name=age]');
    const resume = document.querySelector<HTMLButtonElement>('#resumeStory')!;
    const refresh = () => {
      this.age = [...ages].findIndex(input => input.checked);
      const saved = this.saved();
      resume.hidden = saved < 1;
      resume.textContent = saved === 5 ? '回看旅行手册' : '继续 · ' + stories[saved];
    };
    ages.forEach(input => input.onchange = refresh);
    refresh();
    this.guide.onclick = () => this.setGuide(!this.guided);
    const begin = (saved: number) => {
      this.setGuide(this.age === 0);
      this.audio.unlock();
      this.playing = true;
      this.hud.begin();
      if (saved === 5) this.complete();
      else if (saved > 0) {
        const index = starts[saved-1];
        this.player.group.position.copy(index ? point(index-1) : this.campus.tireCorner);
        this.heading = -Math.PI/2;
        this.visit(index);
      } else {
        this.episode.start();
        this.greeting = !this.reduceMotion.matches;
      }
      this.updateCamera(2, null);
      this.clock.getDelta();
    };
    this.hud.onStart = () => begin(0);
    resume.onclick = () => begin(this.saved());
    this.hud.onPause = () => this.setPaused(true);
    this.hud.onResume = () => this.setPaused(false);
    this.hud.onSound = () => this.audio.toggle();
    this.hud.onChoice = (choice) => this.episode.choose(choice);
    this.hud.onReplay = () => window.location.reload();
    this.input.onHorn = () => {
      if (!this.playing || this.paused || this.chapter.busy) return;
      this.audio.cue('honk');
      this.player.group.position.y = 0.05;
    };
  }

  private frame(): void {
    const delta = Math.min(this.clock.getDelta(), 0.034);
    if (!this.hud.app.classList.contains('is-playing')) return;
    if (!this.paused && !this.chapter.busy) {
      this.updateWorld(delta);
      if (this.playing) {
        const speedBefore = this.speed;
        const headingBefore = this.heading;
        if (this.elapsed >= 2.6 || this.input.state.forward || this.input.state.back) this.greeting = false;
        if (!this.greeting) this.updateDriving(delta);
        const sway = THREE.MathUtils.clamp((this.heading-headingBefore)*this.speed,-.07,.07);
        const tilt = THREE.MathUtils.clamp((speedBefore-this.speed)*.21,-.055,.065);
        this.body.rotation.x = THREE.MathUtils.damp(this.body.rotation.x,tilt,7,delta);
        this.body.rotation.z = THREE.MathUtils.damp(this.body.rotation.z,sway,6,delta);
        this.body.position.y = .06 + .033*Math.sin(this.elapsed*8)*Math.min(1,Math.abs(this.speed)/3);
        const blink = Math.min(1,Math.abs(this.elapsed%3.7-3.48)*10);
        for(const eye of this.player.pupils) eye.scale.y=eye.scale.x*Math.max(.08,blink);
        for(const [index,rig] of [this.poppy,this.raceCar,this.bus].entries()){
          if(!rig.group.visible) continue;
          const blinkOffset=(this.elapsed+index*.72)%4.5;
          for(const eye of rig.pupils)eye.scale.y=eye.scale.x*THREE.MathUtils.clamp(Math.abs(blinkOffset-2.2)*10,.08,1);
        }
        if (this.chapter.active) this.updateTrail(delta);
        else this.episode.update(delta);
        this.updateCamera(delta, this.episode.cameraPose);
        this.updateDirection();
      } else {
        this.updateIdle(delta);
      }
    }
    // Keep the overhead sign out of the chase camera while it passes the gate.
    this.arch.visible = Math.abs(this.camera.position.z+23)>3.7 || Math.abs(this.camera.position.x)>10;
    this.renderer.render(this.scene, this.camera);
  }

  private updateDriving(delta: number): void {
    if (this.guided && !this.drivingLocked) {
      this.follow(delta);
      return;
    }
    const controls = this.input.state;
    const absoluteSpeed = Math.abs(this.speed);
    if (this.drivingLocked) {
      this.speed = THREE.MathUtils.damp(this.speed, 0, 7.5, delta);
    } else if (controls.forward && !controls.back) {
      this.speed += 4.8 * delta;
    } else if (controls.back && !controls.forward) {
      if (this.speed > 0.2) this.speed -= 9 * delta;
      else this.speed -= 2.9 * delta;
    } else {
      this.speed = THREE.MathUtils.damp(this.speed, 0, 1.35, delta);
    }

    const maximum = this.speedLimit ?? [4.5, 5.8, 7.4][this.age];
    if (this.speed > maximum) this.speed = Math.max(maximum, this.speed - 12.5 * delta);
    this.speed = THREE.MathUtils.clamp(this.speed, -2.5, 7.4);
    if (Math.abs(this.speed) < 0.015) this.speed = 0;

    const steer = Number(controls.left) - Number(controls.right);
    if (!this.drivingLocked && Math.abs(this.speed) > 0.08) {
      const turnRate = (0.54 + Math.min(absoluteSpeed, 4.5) * 0.055) * Math.sign(this.speed);
      this.heading += steer * turnRate * delta;
    }
    const distance = this.speed * delta;
    this.player.group.position.x += Math.sin(this.heading) * distance;
    this.player.group.position.z += Math.cos(this.heading) * distance;
    this.player.group.position.x = THREE.MathUtils.clamp(this.player.group.position.x, -35.5, 35.5);
    this.player.group.position.z = THREE.MathUtils.clamp(this.player.group.position.z, -84, 34.2);
    this.player.group.rotation.y = this.heading;

    this.player.group.position.y = THREE.MathUtils.damp(this.player.group.position.y, 0, 9, delta);
    animateWheels(this.player, distance);
  }

  private updateCamera(delta: number, cinematic: CameraPose | null): void {
    let desiredPosition: THREE.Vector3;
    let desiredTarget: THREE.Vector3;
    let desiredFov = 50;

    if (this.greeting) {
      const progress = THREE.MathUtils.smoothstep(this.elapsed, .8, 2.6);
      const angle = THREE.MathUtils.lerp(-.63,-Math.PI,progress);
      const radius = this.camera.aspect < .85 ? 13 : 9.6;
      this.camera.position.copy(this.player.group.position).add(new THREE.Vector3(
        Math.sin(angle)*Math.min(8,radius),4.1+progress*3,Math.cos(angle)*radius));
      this.cameraLook.copy(this.player.group.position).add(new THREE.Vector3(0,1.92,progress*3));
      this.camera.fov = this.camera.aspect < .85 ? 63 : 48;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(this.cameraLook);
      return;
    }
    if (cinematic) {
      desiredPosition = cinematic.position;
      desiredTarget = cinematic.target;
      desiredFov = cinematic.fov ?? 48;
    } else {
      const portrait = this.camera.aspect < .85;
      desiredFov = (portrait ? 63 : 49) + Math.abs(this.speed)*.55;
      const offset = new THREE.Vector3(0, portrait ? 8 : 7.2, portrait ? -12.5 : -12.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.heading);
      const lookAhead = new THREE.Vector3(Math.sin(this.heading) * 4.6, 1.32, Math.cos(this.heading) * 4.6);
      desiredPosition = this.player.group.position.clone().add(offset);
      desiredTarget = this.player.group.position.clone().add(lookAhead);
    }

    const cameraEase = 1 - Math.exp(-delta * (cinematic ? 2.2 : 5.4));
    this.camera.position.lerp(desiredPosition, cameraEase);
    this.cameraLook.lerp(desiredTarget, cameraEase);
    this.cameraBump = THREE.MathUtils.damp(this.cameraBump, 0, 5.5, delta);
    if(this.reduceMotion.matches)this.cameraBump=0;
    if (this.cameraBump > 0.008) {
      this.camera.position.x += Math.sin(performance.now() * 0.034) * this.cameraBump;
      this.camera.position.y += Math.cos(performance.now() * 0.029) * this.cameraBump * 0.45;
    }
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 4, delta);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.cameraLook);
  }

  private updateIdle(delta: number): void {
    this.idleTime += delta;
    const target = this.player.group.position.clone().add(new THREE.Vector3(0, 1.65, 0.6));
    const angle = -0.85 + Math.sin(this.idleTime * 0.16) * 0.12;
    const desired = target.clone().add(new THREE.Vector3(Math.sin(angle) * 10.2, 4.3, Math.cos(angle) * 10.2));
    this.camera.position.lerp(desired, 1 - Math.exp(-delta * 1.8));
    this.cameraLook.lerp(target, 1 - Math.exp(-delta * 2));
    this.camera.lookAt(this.cameraLook);
  }

  private updateWorld(delta: number): void {
    this.elapsed += delta;
    if(!this.reduceMotion.matches) this.campus.breeze(this.elapsed);
    const pos = this.player.group.position;
    this.sun.target.position.set(pos.x,0,pos.z);
    this.sun.position.set(-34,51,-24).add(this.sun.target.position);
    if(this.reduceMotion.matches) return;
    this.campus.animated.forEach((object) => {
      if (object.userData.pennant) {
        object.rotation.x = Math.sin(this.elapsed*3.2+object.position.x*.66)*.29;
        return;
      }
      object.position.x += Number(object.userData.drift ?? 0.15) * delta;
      if (object.position.x > 58) object.position.x = -58;
    });
  }

  private updateDirection(): void {
    const target = this.chapter.active ? this.chapter.target : this.episode.target;
    if (!target) return;
    const offset = target.clone().sub(this.player.group.position);
    const worldAngle = Math.atan2(offset.x, offset.z);
    let relative = worldAngle - this.heading;
    relative = Math.atan2(Math.sin(relative), Math.cos(relative));
    this.hud.setDirection(relative, offset.length());
  }

  private setSpeedLimit(limit: number | null, safety = false): void {
    this.speedLimit = limit;
    this.hud.showSafety(safety && limit !== null && this.speed > limit + 0.08);
  }

  private setPaused(paused: boolean): void {
    if (!this.playing) return;
    this.paused = paused;
    this.input.reset();
    this.hud.setPaused(paused);
    if (!paused) this.clock.getDelta();
  }

  private saved() {
    const value = Number(localStorage.getItem('campus-1-' + this.age));
    return Number.isInteger(value) && value >= 0 && value <= 5 ? value : 0;
  }

  private setGuide(enabled: boolean) {
    this.guided = enabled;
    this.guide.textContent = enabled ? '自动领路 · 切换手动' : '手动驾驶 · 开启领路';
    this.hud.app.classList.toggle('guided', enabled);
    this.input.reset();
  }

  private follow(delta: number) {
    const pos = this.player.group.position;
    let target = this.chapter.active ? this.chapter.target : this.episode.target;
    if (!this.chapter.active && this.episode.phase === 'arrival') {
      target = pos.z < -55 ? new THREE.Vector3(-4,0,-52) :
        pos.z < -41 ? new THREE.Vector3(-6,0,-38) : new THREE.Vector3(-2,0,-23);
    }
    if (!target) { this.speed = 0; return; }
    const offset = target.clone().sub(pos);
    const angle = Math.atan2(offset.x,offset.z) - this.heading;
    const turn = Math.atan2(Math.sin(angle),Math.cos(angle));
    this.heading += THREE.MathUtils.clamp(turn,-2*delta,2*delta);
    const cruise = Math.min(this.speedLimit ?? 5.8, offset.length()*1.8);
    this.speed = THREE.MathUtils.damp(this.speed, Math.abs(turn) > .4 ? 0 : cruise, 6, delta);
    if (offset.length() < .32 || Math.abs(turn) > .85) this.speed = 0;
    const distance = this.speed*delta;
    pos.x += Math.sin(this.heading)*distance;
    pos.z += Math.cos(this.heading)*distance;
    this.player.group.rotation.set(0,this.heading,0);
    animateWheels(this.player,distance);
  }

  private visit(index: number) {
    if (index === stops.length) { this.complete(); return; }
    this.chapter.start(index,this.age,() => this.visit(index+1));
    const story = this.chapter.story;
    localStorage.setItem('campus-1-' + this.age, String(Math.max(story,this.saved())));
    this.trail.trail.visible = true;
    this.trail.marker.position.copy(this.chapter.target);
    this.trail.spare.visible = index === 6;
    this.bag.visible = !this.trail.spare.visible;
    this.bus.group.visible = index >= 7;
    this.bus.group.rotation.y = -Math.PI/2;
    if (index === 7) this.bus.group.position.set(2,0,-6);
    this.poppy.group.visible = true;
    this.poppy.group.position.set(17,0,30);
    this.poppy.group.rotation.y=-2.73;
    this.raceCar.group.visible = index >= 5;
    this.raceCar.group.position.set(26,0,4);
    this.raceCar.wheels[0].visible = index >= 7;
    this.drivingLocked = false;
    this.stopTime = 0;
    this.setSpeedLimit(null);
    const [,,english,chinese] = stops[index];
    this.hud.setObjective({step:story+1,english,chinese,target:this.chapter.target});
    document.querySelector('#chapterLabel')!.textContent = '0' + (story+1) + ' / 05　' + stories[story];
    this.audio.speak(this.age === 0 ? chinese : english, this.age === 0 ? 'zh' : 'character');
  }

  private updateTrail(delta: number) {
    const i = this.chapter.current;
    const pos = this.player.group.position;
    const distance = pos.distanceTo(this.chapter.target);
    const time=this.reduceMotion.matches ? 0 : this.elapsed;
    this.trail.updateStations(time,this.camera.position,pos);
    this.trail.pin.rotation.y=time*1.6;
    this.trail.pin.position.y=3.6+.22*Math.sin(time*3);
    this.trail.spare.position.copy(pos).setY(3.43);
    if (i >= 8) {
      const bus = this.bus.group;
      const move = Math.min(5*delta, Math.max(0,bus.position.x - Math.max(-36,pos.x-10)));
      bus.position.x -= move;
      animateWheels(this.bus,move);
    }
    const braking = i === 7 && distance < 2.4;
    const corner = (i === 2 || i === 3) && distance < 8;
    this.setSpeedLimit(braking ? 0 : corner ? 2 : i >= 8 ? 4 : null, true);
    if (distance > 2.4) { this.stopTime = 0; return; }
    if (i === 7) {
      if (Math.abs(this.speed) > .15) { this.stopTime = 0; return; }
      this.stopTime += delta;
      if (this.stopTime < 1) return;
    }
    if (corner && Math.abs(this.speed) > 2.15) return;
    if (![1, 2, 3, 8].includes(i)) {
      this.input.reset();
      this.speed = 0;
    }
    this.audio.cue('notice');
    this.chapter.arrive();
  }

  private complete(): void {
    localStorage.setItem('campus-1-' + this.age, '5');
    this.playing = false;
    this.drivingLocked = true;
    this.input.reset();
    this.hud.complete();
    localStorage.setItem('tire-town-episode-01', 'complete');
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.compact ? 1.25 : 1.75));
  }
}
