const lessons = [
  ['ТАНИЛЦУУЛГА', 'Куб гэж юу вэ?', 'Куб бол зургаан ижил квадрат талстай биет. Түүний бүх ирмэг ижил урттай.', '6 · 12 · 8', 'талс · ирмэг · орой'],
  ['БҮТЭЦ', 'Орой', 'Гурван ирмэг нийлж нэг орой үүсгэнэ. Загвар дээрх цэгүүдийг дугаараар нь тоолоорой.', '8 орой', 'Орой бүрд 3 ирмэг нийлнэ'],
  ['БҮТЭЦ', 'Ирмэг', 'Хоёр талс нийлсэн шулуун хэсгийг ирмэг гэнэ. Дугаарласан зураас бүр нэг ирмэгийг зааж байна.', '12 ирмэг', 'Бүх ирмэг ижил урттай'],
  ['БҮТЭЦ', 'Талс', 'Кубын талс бүр квадрат. Загварыг эргүүлж, дугаарласан зургаан талсыг олоорой.', '6 талс', 'Талс бүр 4 тэгш өнцөгтэй'],
  ['ДЭЛГЭЭС', 'Кубыг дэлгэе', 'Гулсагчийг хөдөлгөж, зургаан квадрат хэрхэн эвхэгдэж куб болохыг ажиглаарай. Кубыг 11 өөр хэлбэрээр дэлгэж болно.', '11 өөр дэлгээс', 'Энд тэдгээрийн нэгийг харуулав'],
  ['ТОМЬЁО', 'Талбай ба эзлэхүүн', 'Нэг ирмэгийн уртыг a гэе. Нэг талсын талбай a² тул гадаргуугийн талбай 6a². Эзлэхүүн нь a × a × a.', 'S = 6a² · V = a³', 'a = 3 см бол S = 54 см², V = 27 см³']
];

const byId = id => document.getElementById(id);
const canvas = byId('scene');
const ctx = canvas.getContext('2d');
const buttons = [...document.querySelectorAll('.chapters button')];
const foldInput = byId('fold');
const fullscreenButton = byId('fullscreen');
const page = document.documentElement;
const fallbackClass = 'fullscreen-fallback';
const lessonBlocks = [...document.querySelectorAll('.lesson > *')];
let textAnimations = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const palette = [[129,72,211],[104,67,194],[170,92,227],[87,66,163],[192,113,246],[118,81,205]];
const start = { yaw: -.57, pitch: -.39 };
let width, height, chapter = 0, fold = 0, targetFold = 0;
let yaw = start.yaw, pitch = start.pitch, targetYaw = yaw, targetPitch = pitch;
let savedView = { ...start };
let faceHighlight = 0, structure = 0, spinRate = 0;
let drag, previousTime = 0, floatTime = 0, animationTime = 0;
const clamp = value => Math.max(0, Math.min(1,value));
const smooth = value => {
  const t = clamp(value);
  return t*t*(3-2*t);
};
const reveal = (index, interval = 100) =>
  reducedMotion.matches ? 1 : smooth((animationTime-index*interval)/220);
let seed = 815;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const stars = Array.from({length: 245}, () => [random(), random(), random(), random()]);
const vertices = [-1,1].flatMap(z => [-1,1].flatMap(y => [-1,1].map(x => [x,y,z])));
const edges = vertices.flatMap((a,i) => vertices.flatMap((b,j) =>
  j > i && a.filter((coordinate,k) => coordinate !== b[k]).length === 1 ? [[a,b]] : []));
const add = (a,b) => a.map((n,i) => n + b[i]);
const multiply = (a,n) => a.map(v => v*n);
const midpoint = (a,b) => multiply(add(a,b), .5);

function reset() {
  const angle = chapter === 4 ? 0 : start.yaw;
  const fullTurn = 2*Math.PI;
  targetYaw = angle + fullTurn*Math.round((yaw-angle)/fullTurn);
  targetPitch = chapter === 4 ? 0 : start.pitch;
}
function animateLesson(direction) {
  textAnimations.forEach(animation => animation.cancel());
  textAnimations = [];
  if (reducedMotion.matches) return;
  textAnimations = lessonBlocks.map((block,i) => block.animate(
    [
      {transform:`translateX(${direction*22}px)`, opacity:0},
      {transform:'translateX(0)', opacity:1}
    ],
    {duration:560, delay:i*65, easing:'cubic-bezier(.2,.7,.2,1)', fill:'backwards'}
  ));
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) textAnimations.forEach(animation => animation.cancel());
});

function select(index) {
  const direction = Math.sign(index-chapter);
  const enteringNet = chapter !== 4 && index === 4;
  const leavingNet = chapter === 4 && index !== 4;
  if (enteringNet) savedView = {yaw:targetYaw, pitch:targetPitch};
  chapter = index;
  animationTime = 0;
  const ids = ['topic','title','description','value','detail'];
  ids.forEach((id,i) => { byId(id).textContent = lessons[index][i]; });
  if (direction) animateLesson(direction);
  buttons.forEach((button,i) => {
    if (i === index) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
  byId('fold-control').hidden = index !== 4;
  byId('hint').textContent = index === 4 ? 'Эвхэх ↔ Дэлгэх' : 'Чирж эргүүлээрэй';
  targetFold = index === 4 ? Number(foldInput.value)/100 : 0;
  if (enteringNet) reset();
  if (leavingNet) {
    targetYaw = savedView.yaw;
    targetPitch = savedView.pitch;
  }
}
buttons.forEach((button,i) => button.addEventListener('click', () => select(i)));
document.querySelector('.chapters').addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const index = (buttons.indexOf(document.activeElement) + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  select(index);
  buttons[index].focus();
});
foldInput.addEventListener('input', () => { targetFold = Number(foldInput.value)/100; });
byId('reset').addEventListener('click', reset);
byId('replay').addEventListener('click', () => {
  animationTime = 0;
  if (chapter === 0) spinRate = 0;
  if (chapter === 4) {
    foldInput.value = '100';
    fold = 0;
    targetFold = 1;
    reset();
  }
});
function syncFullscreenButton() {
  const expanded = Boolean(document.fullscreenElement) || page.classList.contains(fallbackClass);
  fullscreenButton.setAttribute('aria-pressed', String(expanded));
  fullscreenButton.querySelector('.button-label').textContent = expanded ? 'Дэлгэцээс гарах' : 'Бүтэн дэлгэц';
}
fullscreenButton.addEventListener('click', async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else if (page.classList.contains(fallbackClass)) {
    page.classList.remove(fallbackClass);
  } else if (document.fullscreenEnabled && page.requestFullscreen) {
    try {
      await page.requestFullscreen();
    } catch {
      page.classList.add(fallbackClass);
    }
  } else {
    page.classList.add(fallbackClass);
  }
  syncFullscreenButton();
});
document.addEventListener('fullscreenchange', syncFullscreenButton);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && page.classList.contains(fallbackClass)) {
    page.classList.remove(fallbackClass);
    syncFullscreenButton();
  }
});

canvas.addEventListener('keydown', event => {
  const directions = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  targetYaw += direction[0] * .16;
  targetPitch = Math.max(-1.5, Math.min(1.5, targetPitch + direction[1] * .16));
});
canvas.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0) return;
  drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  targetYaw += (event.clientX - drag.x) * .009;
  targetPitch = Math.max(-1.5, Math.min(1.5, targetPitch + (event.clientY - drag.y) * .009));
  drag.x = event.clientX;
  drag.y = event.clientY;
});
canvas.addEventListener('lostpointercapture', event => {
  if (drag?.id === event.pointerId) drag = undefined;
});

new ResizeObserver(() => {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
}).observe(canvas);

function faces(amount) {
  const angle = (1-amount)*Math.PI/2;
  const c = Math.cos(angle), s = Math.sin(angle);
  const x = [1,0,0], y = [0,1,0];
  const right = [c,0,s], left = [c,0,-s];
  const top = [0,c,s], bottom = [0,c,-s];
  const end = [Math.cos(angle*2),0,Math.sin(angle*2)];
  const rightHinge = [1,-1,-1];
  const leftHinge = [-1,-1,-1];
  const topHinge = [-1,1,-1];
  return [
    [leftHinge,x,y],
    [rightHinge,right,y],
    [topHinge,x,top],
    [add(leftHinge,multiply(left,-2)),left,y],
    [add(leftHinge,multiply(bottom,-2)),x,bottom],
    [add(rightHinge,multiply(right,2)),end,y]
  ].map(([origin,u,v]) => {
    const a = add(origin,multiply(u,2));
    const b = add(origin,multiply(v,2));
    return [origin,a,add(a,multiply(v,2)),b];
  });
}

function path(points) {
  ctx.beginPath();
  points.forEach((p,i) => i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1]));
}
function label(point, value, color, radius = 12) {
  const [x,y] = point;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(x,y,radius,0,Math.PI*2);
  ctx.fillStyle = '#201435';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px system-ui';
  ctx.fillStyle = '#fff5ff';
  ctx.fillText(value,x,y+.5);
}

function draw(time) {
  requestAnimationFrame(draw);
  if (!width || !height) return;
  const dt = Math.min(time - previousTime, 50);
  previousTime = time;
  animationTime += dt;
  const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-dt/95);
  if (!reducedMotion.matches) floatTime += dt;
  if (chapter === 0 && !drag && !reducedMotion.matches) {
    const cruisingSpeed = 2*Math.PI/14000;
    spinRate += (cruisingSpeed-spinRate)*(1-Math.exp(-dt/280));
    const turn = spinRate*dt;
    yaw += turn;
    targetYaw += turn;
  } else {
    spinRate = 0;
  }
  yaw += (targetYaw-yaw)*ease;
  pitch += (targetPitch-pitch)*ease;
  const foldEase = reducedMotion.matches ? 1 : 1 - Math.exp(-dt/310);
  fold += (targetFold-fold)*foldEase;
  const blend = reducedMotion.matches ? 1 : 1 - Math.exp(-dt/230);
  const showStructure = chapter === 1 || chapter === 2;
  structure += (Number(showStructure)-structure)*blend;
  faceHighlight += (Number(chapter === 3 || chapter === 4)-faceHighlight)*blend;
  ctx.clearRect(0,0,width,height);
  for (const [x,y,size,phase] of stars) {
    const opacity = .18 + size*.5 + Math.sin(floatTime/1100+phase*9)*.11;
    ctx.fillStyle = 'rgba(223,199,255,'+opacity+')';
    ctx.beginPath();
    ctx.arc(x*width,y*height,.35+size*size*1.12,0,Math.PI*2);
    ctx.fill();
  }
  const centerY = height*.49 + Math.sin(floatTime/1550)*6*(1-fold);
  ctx.save();
  ctx.translate(width/2,height*.66);
  ctx.rotate(-.18);
  for (const ratio of [1,.79]) {
    ctx.beginPath();
    ctx.ellipse(0,0,Math.min(width*.37,300)*ratio,height*.12*ratio,0,0,Math.PI*2);
    ctx.strokeStyle = 'rgba(175,126,250,.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();

  const cubeScale = Math.min(width*.205,height*.235);
  const netScale = Math.min(width*.102,height*.115);
  const scale = cubeScale + (netScale-cubeScale)*fold;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  function project([rawX,y,rawZ]) {
    const x = rawX-fold;
    const z = rawZ+fold;
    const a = x*cy + z*sy;
    const b = z*cy - x*sy;
    const d = y*sp + b*cp;
    const camera = 6/(6-d*(1-fold));
    return [width/2+a*scale*camera,centerY-(y*cp-b*sp)*scale*camera,d];
  }
  const rendered = faces(fold).map((face,i) => {
    const points = face.map(project);
    const center = project(midpoint(face[0],face[2]));
    return {points,center,i};
  }).sort((a,b) => a.center[2]-b.center[2]);
  for (const {points,center,i} of rendered) {
    const top = Math.min(...points.map(p => p[1]));
    const bottom = Math.max(...points.map(p => p[1]));
    const rgb = palette[i].join(',');
    const gradient = ctx.createLinearGradient(0,top,0,bottom+.01);
    gradient.addColorStop(0,'rgba('+rgb+','+(.91-.16*structure)+')');
    gradient.addColorStop(1,'rgba('+rgb+','+(.69-.13*structure)+')');
    path(points);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = '#bd94ff';
    ctx.lineWidth = 1.55;
    ctx.shadowColor = '#a35dff';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (faceHighlight > .005) {
      ctx.globalAlpha = .65*faceHighlight;
      ctx.strokeStyle = '#f0ceff';
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (chapter === 3 || chapter === 4) {
      ctx.globalAlpha = reveal(i,145);
      label(center,i+1,'#d6abff');
      ctx.globalAlpha = 1;
    }
  }
  if (chapter === 1 || chapter === 2) {
    edges.forEach(([a,b],i) => {
      const progress = chapter === 2 ? reveal(i,105) : 1;
      if (progress === 0) return;
      const start = project(a), end = project(b);
      path([start, start.map((value,k) => value+(end[k]-value)*progress)]);
      const back = (start[2]+end[2])/2 < 0;
      ctx.globalAlpha = structure*(back ? .47 : 1);
      ctx.setLineDash(back ? [4,6] : []);
      ctx.strokeStyle = chapter === 2 ? '#f3c8ff' : '#a98bd1';
      ctx.lineWidth = chapter === 2 ? 2 : 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    });
    const markers = chapter === 1 ? vertices : edges.map(([a,b]) => midpoint(a,b));
    markers.map((point,i) => ({point:project(point),i})).sort((a,b) => a.point[2]-b.point[2]).forEach(({point,i}) => {
      const progress = chapter === 1 ? reveal(i,120) : reveal(i+2,105);
      if (progress === 0) return;
      ctx.globalAlpha = progress;
      label(point,i+1,chapter === 1 ? '#ead5ff' : '#ffc4f7', 6+4*progress);
      ctx.globalAlpha = 1;
    });
  }
  if (chapter === 5) {
    const progress = reveal(0);
    const edge = [[-1,-1,1],[-1+2*progress,-1,1]];
    path(edge.map(project));
    ctx.strokeStyle = '#ffe0ff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = progress;
    label(project([0,-1,1]),'a','#ffe0ff');
    ctx.globalAlpha = 1;
  }
}
requestAnimationFrame(draw);
