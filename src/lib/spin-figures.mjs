// All drawings share a 360 × 200 coordinate system. Labels are fixed editorial text.
import { readings, echoPhases, groverAmplitudes } from './spin-models.mjs';
const mint = '#8ae0c8', gold = '#ffce78', pale = '#edf4e9', grid = '#61857e';
const line = (x1, y1, x2, y2, color = grid, width = 1.5, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
const circle = (x, y, radius, fill, stroke = 'none') => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}"/>`;
const text = (x, y, label, color = pale, size = 13) => `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}">${label}</text>`;
const block = (x, y, width, height, fill, stroke = grid) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="5" fill="${fill}" stroke="${stroke}"/>`;
const path = (d, color, width = 2, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}"/>`;
function arrow(x, y, endX, endY, color) {
  const angle = Math.atan2(endY - y, endX - x) * 180 / Math.PI;
  return line(x, y, endX, endY, color, 3) + `<path d="M0 0l-9 -4v8z" fill="${color}" transform="translate(${endX} ${endY}) rotate(${angle})"/>`;
}
function gate(x, name) {
  return block(x - 18, 78, 36, 36, '#234c45', mint) + text(x, 102, name, pale, 17);
}
export function conceptFigure(id) {
  switch (id) {
    case 'spin-transport':
      return block(22,112,316,24,'#29564e') + text(180,161,'非磁金属通道')
        + block(95,71,38,41,'#67553c',gold) + block(217,71,38,41,'#395c53',mint)
        + text(114,61,'注入极') + text(236,61,'探测极')
        + path('M114 71 V29 H37 V111',gold) + arrow(114,85,114,107,gold)
        + arrow(99,124,52,124,gold) + text(70,23,'电流源 I',gold)
        + path('M236 71 V29 H323 V112',mint) + text(277,23,'电压表 V',mint)
        + line(146,124,219,124,mint,2,'4 3');
    case 'measurement':
      return block(18,85,45,34,'#39544a') + text(40,148,'银原子源') + line(63,102,165,102,gold,2) + block(136,44,65,30,'#315d55') + block(136,132,65,30,'#315d55') + text(168,64,'N')+ text(168,152,'S') + path('M152 102 Q208 102 290 61 M152 102 Q208 102 290 143',gold) + line(294,39,294,163,mint,4) + circle(291,61,5,gold) + circle(291,143,5,gold) + text(302,185,'接收屏');
    case 'phase':
      return line(20,96,339,96) + text(23,71,'|0⟩') + gate(76,'H') + gate(170,'Pφ') + gate(261,'H') + text(76,146,'制备 |+⟩') + text(170,146,'相对相位') + text(261,146,'合并振幅') + text(327,71,'测 Z');
    case 'entanglement':
      return line(45,96,316,96) + line(45,151,316,151) + text(27,101,'|0⟩') + text(27,156,'|0⟩') + gate(95,'H') + line(188,96,188,151,mint,3) + circle(188,96,6,mint) + circle(188,151,13,'#193d38',mint) + line(188,138,188,164,mint) + line(175,151,201,151,mint) + text(188,63,'CNOT') + text(288,66,'联合输出');
    case 'quantum-dot':
      return path('M22 52 H97 C113 52 109 154 148 154 H215 C249 154 250 52 266 52 H338',mint,3) + line(130,111,229,111,gold,2) + line(141,135,217,135,gold,2) + circle(160,135,6,gold) + arrow(195,130,195,115,mint) + text(181,182,'量子点势阱') + text(283,120,'自旋能级');
    case 'magnetoresistance':
      return block(64,55,82,87,'#29564e') + block(146,55,66,87,'#39544a') + block(212,55,82,87,'#29564e') + arrow(105,124,105,73,mint) + arrow(253,124,253,73,mint) + text(105,166,'铁磁层') + text(178,166,'间隔层') + text(253,166,'铁磁层');
    case 'spin-echo':
      return line(27,122,339,122) + path('M36 122V78H52V122 M165 122V41H183V122',gold) + text(46,66,'π/2') + text(175,30,'π') + path('M256 121 Q276 120 286 100 Q301 70 316 101 Q327 120 339 121',mint) + text(301,61,'回波') + text(105,153,'τ') + text(239,153,'τ');
    case 'tunneling':
      return junctionFigure(0);
    case 'density-matrix': return circle(85,95,43,'none',grid) + arrow(85,95,127,95,mint) + text(85,166,'固定制备 |+⟩') + circle(258,95,43,'none',grid) + arrow(258,95,258,52,mint) + arrow(258,95,258,138,gold) + text(258,166,'随机制备 |0⟩ 或 |1⟩');
    case 'grover': return line(24,96,335,96) + gate(68,'H⊗H') + gate(157,'O') + gate(247,'D') + text(68,146,'均匀叠加') + text(157,146,'相位查询') + text(247,146,'扩散') + text(323,75,'读出');
    default: throw new Error(`Unknown figure: ${id}`);
  }
}
function jointMap(center, same, basis, labels) {
  let drawing = text(center, 28, basis);
  for(let row=0;row<2;row++) for(let col=0;col<2;col++) {
    const x=center-23+col*46, y=83+row*46;
    const probability = (row===col ? same : 1-same)/2;
    drawing += block(x-21,y-21,42,42,'#1c3f3a') + circle(x,y,18*Math.sqrt(2*probability),row===col ? mint : gold);
  }
  return drawing + text(center-23,56,labels[0])+text(center+23,56,labels[1])+text(center-58,88,labels[0])+text(center-58,134,labels[1]);
}
function junctionFigure(angle) {
  const theta = angle * Math.PI / 180;
  const [conductance] = readings('tunneling', angle);
  return block(35,45,111,88,'#29564e') + block(158,45,37,88,'#544932',gold) + block(206,45,111,88,'#29564e')
    + arrow(91,89,91,56,mint) + arrow(261,89,261 + 33*Math.sin(theta),89 - 33*Math.cos(theta),gold)
    + text(91,158,'参考层') + text(176,158,'绝缘势垒') + text(261,158,'自由层')
    + line(86,181,273,181,mint,6*conductance.value) + path('M271 175l10 6 -10 6z',mint,1,mint);
}
function echoDial(center, phases, label) {
  let picture = circle(center,97,60,'none',grid) + line(center-60,97,center+60,97);
  for (const phi of phases) {
    picture += line(center,97,center+58*Math.cos(phi),97-58*Math.sin(phi),mint,2);
  }
  const mean = phases.reduce((sum, phi) => sum + Math.cos(phi), 0) / phases.length;
  return picture + line(center,97,center+58*mean,97,gold,5) + circle(center+58*mean,97,3,gold) + text(center,182,label);
}
export function movingFigure(id, value) {
  const radians = value*Math.PI/180;
  if (id === 'spin-transport') {
    const x = length => 46 + 90 * length;
    const y = length => 150 - readings(id, length)[0].value;
    const curve = Array.from({length: 61}, (_, i) => `${i ? 'L' : 'M'}${x(i/20)} ${y(i/20)}`).join(' ');
    return line(46,40,46,150) + line(46,150,323,150) + path(curve,mint,3)
      + text(117,29,'归一化非局域信号') + text(25,54,'1') + text(25,154,'0')
      + [0,1,2,3].map(n => text(x(n),168,n)).join('') + text(180,190,'电极间距 L/λ')
      + line(x(value),150,x(value),y(value),gold,2,'3 3') + circle(x(value),y(value),5,gold);
  }
  if (id === 'grover') {
    const bars = groverAmplitudes(value).map((a,i) => {
      const x = 68 + i * 74;
      return block(x-15, Math.min(100,100-65*a),30, Math.abs(65*a), i===3?gold:mint) + text(x,185,i.toString(2).padStart(2,'0'));
    }).join('');
    return line(37,100,325,100) + text(22,46,'+1') + text(22,164,'−1') + bars;
  }
  if (id === 'density-matrix') {
    const cells = [1,value/100,value/100,1].map((v,i) => {
      const x=59+(i%2)*48,y=63+Math.floor(i/2)*48,w=38*Math.sqrt(v);
      return block(x-21,y-21,43,43,'none')+block(x-w/2,y-w/2,w,w,i%3===0?mint:gold,'none');
    }).join('');
    return cells + text(83,164,'Z 基密度矩阵') + circle(251,87,51,'none',grid) + line(251,87,251+51*value/100,87,gold,4) + circle(251+51*value/100,87,4,gold) + text(251,164,'布洛赫矢量');
  }
  if(id==='spin-echo') return echoDial(91,echoPhases(value,false),'自由演化') + echoDial(269,echoPhases(value,true),'中途翻转');
  if(id==='tunneling') return junctionFigure(value);
  if(id==='measurement') {
    const x=110+60*Math.sin(radians), y=100-60*Math.cos(radians);
    const [up,down]=readings(id,value);
    return circle(110,100,60,'none',grid) + line(38,100,182,100) + arrow(110,100,110,30,mint) + arrow(110,100,x,y,gold) + text(110,184,'初态与测量轴') + circle(265,66,24*Math.sqrt(up.value/100),mint) + circle(265,133,24*Math.sqrt(down.value/100),gold) + text(309,72,'↑') + text(309,138,'↓') + text(265,184,'出口概率 · 面积');
  }
  if(id==='phase') {
    const x=179+81*Math.cos(radians), y=103-28*Math.sin(radians);
    return circle(179,103,82,'none',grid) + `<ellipse cx="179" cy="103" rx="81" ry="28" fill="none" stroke="${mint}"/>` + line(179,15,179,188) + line(81,103,282,103) + text(292,108,'+x') + text(192,18,'z') + line(x,y,x,103,gold,2,'3 3') + circle(x,103,4,mint) + arrow(179,103,x,y,gold) + circle(x,y,5,gold);
  }
  if(id==='entanglement') {
    const sameX=readings(id,value)[1].value/100;
    return jointMap(96,1,'同测 Z',['0','1'])+jointMap(266,sameX,'同测 X',['+','−'])+text(180,180,'行：第一比特　列：第二比特');
  }
  if(id==='quantum-dot') {
    const angle=2*Math.PI*value/100;
    const probability=readings(id,value)[1].value/100;
    const curve=Array.from({length:101},(_,i)=>`${i?'L':'M'}${157+i*1.72} ${147-84*Math.sin(Math.PI*i/100)**2}`).join(' ');
    return circle(76,102,48,'none',grid) + line(76,45,76,159) + arrow(76,102,76+48*Math.sin(angle),102-48*Math.cos(angle),gold) + text(76,33,'|0⟩') + text(76,179,'|1⟩') + line(157,147,335,147)+line(157,147,157,54)+path(curve,mint,3)+circle(157+value*1.72,147-84*probability,6,gold)+text(171,39,'P(1)')+text(157,171,'0')+text(322,171,'100 ns');
  }
  if(id==='magnetoresistance') {
    // Fixed voltage, normalised to the current through a 2r branch.
    const circuit=(x, name, a, b)=> text(x+55,33,name) + line(x,76,x,126) + line(x+110,76,x+110,126) + line(x,76,x+110,76,mint,12*a)+line(x,126,x+110,126,gold,12*b)+text(x+55,63,'↑ 通道')+text(x+55,155,'↓ 通道');
    return circuit(28,'平行 ↑↑',1,1/value)+circuit(220,'反平行 ↑↓',2/(1+value),2/(1+value));
  }
  throw new Error(`Unknown demo: ${id}`);
}
