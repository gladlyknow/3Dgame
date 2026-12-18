// Small illustrated stamps are shared between the four activities and the trip book.
const motifs=[
  '<path fill="#ef4a39" d="M7 23 32 6l25 17v6H7Z"/><path fill="#ffda77" d="M11 29h42v24H11Z"/><path fill="#218bb8" d="M26 53V38h12v15M15 34h6v9h-6m28-9h6v9h-6"/><circle cx="32" cy="23" r="5" fill="#fff"/>',
  '<path d="M22 43V18l27-6v26M22 26l27-6" fill="none" stroke="#592857" stroke-width="6" stroke-linejoin="round"/><ellipse cx="16" cy="45" rx="10" ry="8" fill="#ff5161"/><ellipse cx="43" cy="40" rx="10" ry="8" fill="#fd8b23"/>',
  '<path d="M12 52V12h41v28H12" fill="#fff" stroke="#193856" stroke-width="5" stroke-linecap="round"/><path fill="#193856" d="M12 12h14v14H12zm14 14h14v14H26zm14-14h13v14H40Z"/>',
  '<circle cx="32" cy="32" r="25" fill="#293654"/><circle cx="32" cy="32" r="16" fill="#fff4d6"/><circle cx="32" cy="32" r="9" fill="#ff6041"/><path stroke="#576690" stroke-width="4" stroke-dasharray="4 5" fill="none" d="M53 32a21 21 0 1 0-42 0 21 21 0 1 0 42 0"/>',
  '<path fill="#158bde" d="M32 4Q12 25 12 38a20 20 0 1 0 40 0Q52 25 32 4"/><path d="M22 29q-6 11 2 17" stroke="#b7f8ff" stroke-width="5" fill="none" stroke-linecap="round"/>'
];
export function stamp(story:number){
  return '<svg class="stamp" viewBox="0 0 64 64" aria-hidden="true">'+motifs[story]+'</svg>';
}

export function lessonHeader(story:number,title:string){
  return '<header>'+stamp(story)+'<div><small>'+title+'</small><div class="route-progress" aria-hidden="true">'+
    motifs.map((_,i)=>i<=story?'<i class="filled"></i>':'<i></i>').join('')+'</div></div></header>';
}

export function drumPad(){
  return '<div class="drummer" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>';
}

export function bend(){
  return `<svg class="bend" viewBox="0 0 320 86" aria-hidden="true">
    <rect width="320" height="86" rx="20" fill="#cdeaa2"/>
    <path d="M-12 60H102Q135 60 151 42T200 24H334" stroke="#427296" stroke-width="36" fill="none"/>
    <path d="M-12 60H102Q135 60 151 42T200 24H334" stroke="#fff8c5" stroke-width="3" stroke-dasharray="10 9" fill="none"/>
    <g fill="#53ad58"><circle cx="24" cy="13" r="12"/><circle cx="48" cy="21" r="9"/><circle cx="285" cy="64" r="16"/><circle cx="265" cy="72" r="10"/></g>
    <g><rect x="-18" y="-12" width="36" height="24" rx="9" fill="#ff4933"/>
    <rect x="-11" y="-9" width="19" height="18" rx="5" fill="#ffbd21"/><path d="M8-8H12V8H8Z" fill="#b9f4ff"/>
    <animateMotion path="M-12 60H102Q135 60 151 42T200 24H334" rotate="auto" dur="5s" keyPoints="0;.29;.63;1" keyTimes="0;.19;.75;1" calcMode="linear" repeatCount="indefinite"/></g></svg>`;
}

export function waterCycle(){
  return `<div class="water-cycle" aria-label="沉淀、过滤处理、回用">
    <div><i></i>沉淀</div><div><i></i>过滤处理</div><div><i></i>回用</div></div>`;
}

// Draw the answer symbols with CSS. Several Android font subsets omit the
// black circle and square, but the number of beats and rests must be exact.
export function answerLabel(button:HTMLButtonElement,label:string,beats:boolean) {
  if(!/^[●■　 ]+$/.test(label)){
    button.textContent=label;
    return;
  }
  if(!beats){
    const square=label==='■';
    button.setAttribute('aria-label',square?'方块':'圆轮');
    button.innerHTML=square?'<i class="square-answer"></i>':'<i class="round-answer"></i>';
    return;
  }
  const groups=label.split('　').map(part=>part.split(' ').length);
  button.setAttribute('aria-label',groups.map(n=>n+' 下').join('，停一下，'));
  for(const n of groups){
    const cluster=document.createElement('span');
    cluster.className='beat-cluster';
    cluster.innerHTML='<i></i>'.repeat(n);
    button.append(cluster);
  }
}
