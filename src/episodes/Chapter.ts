import { answerLabel, bend, drumPad, lessonHeader, stamp, waterCycle } from '../ui/LessonArt';
import { Vector3 } from 'three';
import type { AudioManager } from '../core/AudioManager';

export const stories = ['初到学校', '听见朋友', '弯道挑战', '车轮工坊', '一起郊游'];
export const stops = [
  [12, 25, 'Music club', '去音乐角，听朋友的节奏'],
  [-4, 18, 'Ready, go!', '穿过起点，沿金色路标前进'],
  [-22, 18, 'Slow down', '入弯前松开油门，慢慢开'],
  [-26, 3, 'Turn', '绕过弯道，驶向下一面旗'],
  [-8, 2, 'Finish', '穿过终点线'],
  [6, 4, 'Find the wheel', '到工坊挑一个备用轮'],
  [21, 4, 'Bring it back', '把车轮送给等候的伙伴'],
  [10, -6, 'Stop', '在停车线前停稳，等一等'],
  [-10, -6, 'Follow the bus', '保持距离，跟上校车'],
  [-30, -6, 'Car wash', '到达洗车站，看看水去了哪里'],
] as const;
export const starts = [0, 1, 5, 7];
export function point(index: number) {
  const [x,z] = stops[index];
  return new Vector3(x, 0, z);
}

type Question = [string, string, string, number, string];
const rhythms: Question[] = [
  ['朋友敲了两下。轮到你啦！', '●', '● ●', 1, '伸出两根手指，一下碰一根。'],
  ['朋友敲了两下，又敲一下。怎样回应？', '● ●　●', '●　● ●', 0, '先快敲两下，停一停，再敲一下。'],
  ['听两组鼓点。哪一行的停顿也一样？', '●　● ●　●', '● ●　● ●', 1, '每组都是相邻的两下。总数相同，节奏也可能不同。'],
];
const turns: Question[] = [
  ['前面要转弯，选哪只小动物带路？', '慢慢走的小龟', '飞奔的小马', 0, '看看弯道，留点时间来转方向。'],
  ['同样开两秒，哪辆车走得更远？', '每秒走 2 米', '每秒走 4 米', 1, '把每秒走的距离加两次，比较 2 + 2 和 4 + 4。'],
  ['到弯道还有 12 米，每秒开 4 米。保持速度，几秒后到？', '3 秒', '8 秒', 0, '每过一秒走 4 米。数一数，几个 4 合起来是 12？'],
];
const wheels: Question[] = [
  ['哪一个能平稳地滚过去？', '■', '●', 1, '方块碰到角，中心就会一上一下。'],
  ['四个轮位里有三个装好了，还缺几个？', '1 个', '2 个', 0, '从四个轮位里划掉三个，看看空了几个。'],
  ['轮子转一圈走 2 米，不打滑地滚过 10 米，要转几圈？', '10 圈', '5 圈', 1, '一圈走 2 米，数一数 2、4、6、8、10。'],
];
const water: Question[] = [
  ['水滴想再帮一次忙，送它去哪儿？', '回收池', '路面', 0, '把水收起来，洗车站才能处理它。'],
  ['洗车水里有泥沙，先让它去哪儿？', '直接流进小溪', '流进沉淀池', 1, '让水静一静，较重的沙粒会慢慢沉到底部。'],
  ['冲洗需要 10 桶水，能用 6 桶处理过的回收水。要补多少新水？', '4 桶', '6 桶', 0, '回收水和新水合起来是 10 桶。'],
];

export class Chapter {
  private dialog = document.querySelector('dialog')!;
  private index = -1;
  private age = 0;
  private beatTimers: number[] = [];
  private next = () => {};
  get active() { return this.index >= 0; }
  get current() { return this.index; }
  get target() { return point(this.index); }
  get busy() { return this.dialog.open; }
  get story() { return starts.filter(i => this.index >= i).length; }

  constructor(private audio: AudioManager) {
    document.querySelectorAll('.recap li').forEach((item,i)=>item.insertAdjacentHTML('afterbegin',stamp(i)));
    this.dialog.oncancel = event => event.preventDefault();
  }

  start(index: number, age: number, advance: () => void) {
    this.age = age;
    this.index = index;
    this.next = advance;
  }

  private panel(title: string, body: string, actions: [string, () => void][]) {
    const heading='0'+(this.story+1)+'   /   05　'+stories[this.story];
    this.dialog.dataset.story=String(this.story);
    this.dialog.classList.remove('solved','question');
    this.dialog.innerHTML=lessonHeader(this.story,heading)+'<h2></h2><p aria-live="polite"></p><footer></footer>';
    this.dialog.querySelector('h2')!.textContent = title;
    this.dialog.querySelector('p')!.textContent = body;
    for (const [label, run] of actions) {
      const button = document.createElement('button');
      answerLabel(button,label,this.index===0);
      button.onclick = run;
      this.dialog.querySelector('footer')!.append(button);
    }
    if (!this.busy) this.dialog.showModal();
    this.dialog.querySelector('button')!.focus({preventScroll:true});
    this.dialog.scrollTop=0;
    const labels=Array.from(this.dialog.querySelectorAll('footer button'),b=>b.getAttribute('aria-label')??b.textContent);
    this.audio.speak([title,body,...labels].join('。'),'zh');
  }

  private playBeat() {
    this.beatTimers.forEach(clearTimeout);
    const beats = [[0, 500], [0, 320, 1040], [0, 320, 1040, 1360]][this.age];
    window.speechSynthesis?.cancel();
    const drum = this.dialog.querySelector('footer button:last-child')!;
    const keys=this.dialog.querySelectorAll('.drummer span');
    this.beatTimers = beats.map((ms,index) => window.setTimeout(() => {
      this.audio.cue('beat');
      keys[index*2].animate([{transform:'translateY(-8px)',filter:'brightness(1.35)'},{transform:'none'}],260);
      drum.animate([{transform:'scale(1.12)', background:'#ffc857'}, {transform:'scale(1)'}], 240);
    }, ms));
  }

  private experiment() {
    const track = document.createElement('div');
    track.className = 'experiment';
    track.innerHTML = '<i></i><i></i><button>一起滚一滚</button>';
    this.dialog.querySelector('footer')!.before(track);
    const [circle, square] = track.querySelectorAll('i');
    track.querySelector('button')!.onclick = () => {
      // The square pivots around successive corners. Its centre rises between rests.
      const frames = Array.from({length:81}, (_, i) => {
        const angle = i * Math.PI / 40;
        const phase = angle % (Math.PI / 2);
        const x = Math.floor(i / 20) * 32 + 16 * (1 - Math.cos(phase) + Math.sin(phase));
        const y = 16 * (1 - Math.cos(phase) - Math.sin(phase));
        return {transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'rad)'};
      });
      square.animate(frames,{duration:2600,fill:'forwards'});
      circle.animate([{transform:'none'}, {transform:'translateX(128px) rotate(8rad)'}],{duration:2600,fill:'forwards'});
    };
  }

  private ask(questions: Question[], lesson: string, english: string) {
    const [prompt, a, b, correct, hint] = questions[this.age];
    const choose = (answer: number) => {
      if (answer !== correct) {
        const feedback=this.dialog.querySelector('p')!;
        feedback.textContent=hint;
        feedback.classList.add('retry');
        this.audio.speak(hint, 'zh');
        return;
      }
      this.beatTimers.forEach(clearTimeout);
      this.audio.cue('success');
      this.panel(english, lesson, [
        ['听英文', () => this.audio.speak(english)],
        [this.index === 9 ? '打开旅行手册' : '继续出发', () => {
          this.dialog.close();
          this.next();
        }],
      ]);
      this.dialog.classList.add('solved');
      if(questions===water)this.dialog.querySelector('h2')!.insertAdjacentHTML('afterend',waterCycle());
    };
    const actions: [string, () => void][] = [[a, () => choose(0)], [b, () => choose(1)]];
    if (questions === rhythms) actions.push(['听鼓点', () => this.playBeat()]);
    this.panel(prompt, questions === rhythms ? '点「听鼓点」，看着亮起的按钮跟着拍手。' : '', actions);
    this.dialog.classList.add('question');
    const heading=this.dialog.querySelector('h2')!;
    if(questions===rhythms) heading.insertAdjacentHTML('afterend',drumPad());
    if(questions===turns&&!matchMedia('(prefers-reduced-motion: reduce)').matches)heading.insertAdjacentHTML('afterend',bend());
    if (questions === wheels) this.experiment();
  }

  arrive() {
    switch (this.index) {
      case 0:
        this.ask(rhythms, '你听完了朋友的节奏，再用同样的节奏回答。这叫「呼应」。从前，船工拉船时会唱号子。一人领唱，大家应和，听准节拍一起用力。和家人轮流领拍试试。', 'Your turn, my turn!');
        break;
      case 4:
        this.ask(turns, '同一段路，开得慢一点，就有更多时间观察弯道。想想看，刚才哪一段最需要提前松开油门？', 'Slow down before the turn.');
        break;
      case 5:
        this.ask(wheels, '轮轴装在圆心时，圆心到轮边处处一样远。在平地上滚动，轮轴就能保持同样的高度。试着用纸盘和方盒比一比。', 'I can bring a wheel.');
        break;
      case 6:
        this.panel('朋友在等你', '车轮送到了。维修师傅来装轮子，你想怎样陪伴朋友？', [
          ['陪它一起等', () => this.help('谢谢你陪我，等待的时候我安心多了。')],
          ['问问它需要什么', () => this.help('我想让老师知道我在这里。谢谢你先听我的想法。')],
        ]);
        break;
      case 9:
        this.ask(water, '洗车站把脏水收集起来。沙粒沉到底部后，水还要经过过滤等处理，才能用来再次冲洗。下次洗车时，找找地上的排水沟。', 'We can reuse water.');
        break;
      default: this.next();
    }
  }

  private help(reply: string) {
    this.panel('Can I help?', reply, [['跟上校车', () => {
      this.dialog.close();
      this.next();
    }]]);
  }
}
