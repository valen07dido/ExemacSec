import { CanvasTexture, SRGBColorSpace, CylinderGeometry, Group, LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { box, finish, panel, part, pipe, sample, stitches, stud } from './equipment-geometry.js';

const pi = Math.PI;
const { sin, cos } = Math;
const black = () => finish(0x20242a, .67, 0, 'rubber');
const orange = () => finish(0xff5106, .42, 0, 'plastic');
const metal = () => finish(0xc4c9cf, .265, .91, 'satin');
const cylinder = (g, mat, pos, radius, h, top = radius) =>
  part(g, new CylinderGeometry(top, radius, h, 48), mat, pos);
const ring = (g, mat, position, radius, thickness) =>
  part(g, new TorusGeometry(radius, thickness, 12, 56), mat, position);
const turned = (g, mat, points) =>
  part(g, new LatheGeometry(points.map(p => new Vector2(...p)), 64), mat);
const disc = (...args) => {
  const m = cylinder(...args);
  m.rotation.x = pi / 2;
  return m;
};

export function boot() {
  const g = new Group(), rubber = black(), hide = finish(0xb26932, .74, 0, 'leather'), lace = finish(0xf4ae49), steel = metal();
  // Cross sections from the sole to the padded ankle, toe along +Z.
  const profile = [
    [-.92,.65,1.56,.05],[-.74,.67,1.59,.05],[-.6,.68,1.58,.05],
    [-.32,.64,1.55,.04],[-.17,.61,1.42,-.04],[-.08,.59,1.12,-.3],
    [.16,.57,.95,-.45],[.44,.56,.81,-.56],[.98,.57,.75,-.62],
    [1.1,.59,.77,-.62],[1.22,.58,.76,-.62],[1.27,.48,.66,-.62],[1.18,.43,.61,-.62],[.53,.42,.56,-.62],
  ];
  const curve = v => Math.sign(v) * Math.pow(Math.abs(v), .78);
  const at = ([y,w,d,z], t, offset=0) => [
    (w + offset) * curve(sin(t)) * (1 + .09 * cos(t)), y, z + (d+offset) * curve(cos(t)),
  ];
  const vamp = finish(0x834522,.73,0,'leather');
  const thread = finish(0xe1ad68,.82);
  // Sample the same continuous surface for leather, reinforcement and stitching.
  const shell = (angle, level, offset = 0) => {
    const i = Math.min(profile.length - 2, Math.floor(level));
    const t = level - i;
    const point = profile[i].map((b, k) => {
      const a = profile[Math.max(0,i-1)][k], c = profile[i+1][k];
      const d = profile[Math.min(profile.length-1,i+2)][k];
      return b + .5*t*(c-a + t*(2*a-5*b+4*c-d + t*(3*b-a-3*c+d)));
    });
    return at(point,angle,offset);
  };
  for(const [low,high,material] of [[0,2,rubber],[2,8,hide],[8,13,rubber]]) {
    panel(g,material,80,(high-low)*4,(u,v)=>shell(u*2*pi,low+(high-low)*v));
  }
  function seam(mat, level, r) {
    pipe(g,mat,sample(80,t=>shell(2*pi*t,level,.004)).slice(0,-1),r,true);
  }
  seam(lace,1,.015);
  seam(rubber,2,.023);
  stitches(g,thread,sample(100,t=>shell(2*pi*t,2.25,.009)),.008);
  seam(vamp,8,.025);
  seam(rubber,10,.018);
  // A pull loop and padded collar at the back of the boot.
  panel(g,rubber,36,4,(u,v)=>[(v-.5)*.205,.91+.51*sin(pi*u),-1.388+.21*u-.12*sin(2*pi*u)]);
  for (const x of [-.068,.068]) {
    stitches(g,thread,sample(37,u=>[x,.91+.51*sin(pi*u),-1.395+.21*u-.12*sin(2*pi*u)]));
  }
  // Swept toe guard, heel counter and dark tongue behind the laces.
  const toe = (u,v) => shell((u-.5)*2.14,2+v*(.28+1.71*sin(pi*u)),.045);
  panel(g,rubber,54,12,toe);
  pipe(g,rubber,sample(52,t=>toe(t,1)),.02);
  const heel = (u,v) => shell(pi+(u-.5)*2.7,2+v*(1.8+1.1*sin(pi*u)),.017);
  panel(g,vamp,48,12,heel);
  stitches(g,thread,sample(48,t=>heel(t,.93)),.01);
  panel(g,vamp,24,22,(u,v)=>shell((u-.5)*1.02,4.94+v*3.27,.017));
  panel(g,rubber,80,2,(u,v)=>{
    const [x,y,z]=shell(2*pi*u,0);
    return [x*v,y,z*v];
  });
  stud(g,rubber,[0,.53,-.62],[.44,.06,.6]);
  for(let i=0;i<10;i++) {
    const z=-1.24+i*.29;
    const width=.56-.22*Math.pow(Math.abs((i-4.5)/4.5),4);
    const heelBlock = i < 3;
    if (i === 3) continue;
    for (const side of [-1,1]) {
      const lug = box(g,rubber,[side*width*.56,heelBlock?-.993:-.977,z],[width*.85,heelBlock?.20:.17,.18],.04);
      lug.rotation.y = side * (heelBlock ? -.32 : .32);
    }
    box(g,rubber,[0,-.964,z+.035],[.18,.13,.18],.024).rotation.y=pi/4;
  }
  for(const side of [-1,1]){
    const quarter = (u,v) => shell(side*(.47+u*(.34+1.04*(1-v))), 2.01+v*6, .024);
    panel(g,vamp,24,30,quarter);
    for(const u of [.07,.9])stitches(g,thread,sample(36,t=>quarter(u,t)),.007);
    pipe(g,vamp,sample(32,t=>quarter(1,t)),.021);
    for(let i=0;i<3;i++)pipe(g,vamp,sample(12,t=>shell(side*(1.36+t*.74),5.6+i*.55-.34*t,.008)),.035);
  }
  // A folded tongue above the top lace.
  const tongue = (u,v) => [.34*(2*u-1),.84+.44*v-.045*(2*u-1)**4,.22+.12*v-.095*(2*u-1)**2];
  panel(g,vamp,20,6,tongue);
  pipe(g,rubber,sample(25,t=>tongue(t,1)),.027);
  stitches(g,thread,sample(25,t=>tongue(t,.86)));
  const eyes = [5.15,5.95,6.82,7.33,7.82];
  for(const [i,level] of eyes.entries()) for(const side of [-1,1]){
    const angle=side*.59;
    const center=shell(angle,level,.055);
    ring(g,steel,center,.066,.019).rotation.y=angle;
    stud(g,rubber,center,[.054,.048,.03]);
    if(i) {
      const path = sample(14,t=>{
        const p=shell(angle*(1-2*t),level*(1-t)+eyes[i-1]*t,.072);
        p[2]+=sin(t*pi)*(.065+side*.037);
        return p;
      });
      pipe(g,lace,path,.034);
      const braid = sample(64,t=>{
        const k = Math.min(13,Math.floor(t*14));
        const q = t*14-k;
        const p = path[k].map((x,j)=>x+(path[k+1][j]-x)*q);
        p[1] += .033*sin(t*20*pi);
        p[2] += .033*cos(t*20*pi);
        return p;
      });
      pipe(g,vamp,braid,.006);
    }
  }
  return g;
}

export function respirator() {
  const g=new Group(), seal=black(), body=finish(0x556575, .55, 0, 'rubber'), filter=finish(0xdcded6, .45, 0, 'plastic'), band=orange();
  for(const y of [-.52,.46]){
    pipe(g,seal,[[.92,y,0],[1.15,y+.16,-.65],[.7,y+.26,-1.14],[-.7,y+.26,-1.14],[-1.15,y+.16,-.65],[-.92,y,0]],.072);
  }
  const rim = t => [sin(t)*(1-.32*cos(t)), 1.08*cos(t), -.17+.16*cos(2*t)];
  pipe(g,seal,sample(64,t=>rim(2*pi*t)),.14);
  panel(g,body,64,20,(u,v)=>{
    const [x,y,z]=rim(2*pi*u);
    return [x*cos(v*1.57),y*cos(v*1.57)-.15*v,z*cos(v*1.57)+.93*sin(v*1.57)];
  });
  const mesh = decal(128,128,ctx=>{
    ctx.fillStyle='#555962';
    ctx.fillRect(0,0,128,128);
    ctx.fillStyle='#111317';
    for(let i=0;i<128;i+=6) for(let j=0;j<128;j+=6) ctx.fillRect(i,j,4,4);
  });
  for(const side of [-1,1]){
    const cartridge=new Group();
    cartridge.position.set(.86*side,-.31,.46);
    cartridge.rotation.y=side*.8;
    cartridge.rotation.x=.18;
    g.add(cartridge);
    disc(cartridge,seal,[0,0,0],.59,.43);
    disc(cartridge,filter,[0,0,.35],.61,.41);
    disc(cartridge,band,[0,0,.37],.62,.18);
    for (const depth of [.21,.535]) ring(cartridge,filter,[0,0,depth],.601,.019);
    // Perforated insert is recessed behind the protective grille.
    disc(cartridge,mesh,[0,0,.579],.47,.008);
    disc(cartridge,seal,[0,0,.56],.49,.03);
    for(let i=1;i<=4;i++)ring(cartridge,filter,[0,0,.59],i*.113,.026);
    for(let i=0;i<5;i++)box(cartridge,filter,[0,0,.595],[.98,.042,.04],.01).rotation.z=i*pi/5;
    disc(cartridge,body,[0,0,.625],.13,.06);
  }
  disc(g,seal,[0,-.38,.9],.36,.23);
  for(let j=-2;j<=2;j++)box(g,body,[0,-.38+j*.098,1.02],[.5-.03*j*j,.047,.045]);
  return g;
}

export function earmuffs() {
  const g = new Group(), cushion = black(), cup = finish(0xffb015,.32,0,'plastic'), steel = metal();
  const trim = finish(0x363b41,.44,0,'rubber');
  const arch = (angle, depth, radius) => [radius*sin(angle), .14+(radius+.12)*cos(angle), depth];
  for (const depth of [-.17,.17]) {
    pipe(g,steel,sample(52,t=>arch((t-.5)*pi,depth,1.22)),.037);
  }
  // Padded headband with a flattened profile and rolled seams along both edges.
  panel(g,cushion,52,24,(u,v)=>{
    const angle = 2.34*(u-.5), t = 2*pi*v;
    return arch(angle,.32*sin(t),1.22+.126*cos(t));
  });
  for (const side of [-1,1]) {
    pipe(g,trim,sample(40,t=>arch(2.34*(t-.5),side*.309,1.26)),.017);
    box(g,trim,arch(1.16*side,0,1.22),[.29,.24,.66],.075).rotation.z=-side*1.16;
    const ear = new Group();
    g.add(ear);
    ear.position.set(side*1.14,-.61,0);
    ear.rotation.z=side*.13;
    const oval = (t,r,x) => [side*x,.81*r*cos(t),.625*r*sin(t)];
    function shell(mat, profile) {
      panel(ear,mat,64,profile.length-1,(u,v)=>{
        const [x,r] = profile[Math.round(v*(profile.length-1))];
        return oval(2*pi*u,r,x);
      });
    }
    shell(cup,[[-.21,.98],[-.09,1],[.11,.965],[.23,.91],[.31,.82],[.36,.68],[.393,.52],[.413,.31],[.421,0]]);
    shell(trim,[[-.31,.92],[-.29,1],[-.25,1.025],[-.19,1.025],[-.17,.99]]);
    shell(cushion,[[-.27,.91],[-.33,.98],[-.46,.95],[-.53,.88],[-.56,.74],[-.52,.61],[-.42,.55],[-.28,.54]]);
    stud(ear,cushion,[-side*.27,0,0],[.055,.46,.36]);
    for (const [x,r] of [[-.195,1.015],[-.39,.97],[.37,.63]]) {
      pipe(ear,x>0?cup:trim,sample(49,t=>oval(2*pi*t,r,x)).slice(0,-1),.016,true);
    }
    // Fork and through-pivots on the front and back of each shell.
    pipe(ear,trim,[[0,.04,-.68],[0,.58,-.62],[0,.85,-.34],[0,.9,0],[0,.85,.34],[0,.58,.62],[0,.04,.68]],.058);
    box(ear,cushion,[0,.88,0],[.23,.35,.5],.07);
    for(const d of [-1,1]){
      disc(ear,trim,[0,.04,d*.64],.126,.134);
      disc(ear,steel,[0,.04,d*.718],.075,.022);
      box(ear,cushion,[0,.04,d*.732],[.08,.017,.009],.004).rotation.z=.65;
    }
    const inset = cylinder(ear,trim,[side*.409,0,0],.225,.055);
    inset.rotation.z=pi/2;
    inset.scale.x=1.28;
    for(let i=-1;i<=1;i++) box(ear,cup,[side*.441,i*.067,0],[.012,.027,.24-.045*Math.abs(i)],.006);
  }
  return g;
}

export function carabiner() {
  const g=new Group(), alloy=finish(0xff7209,.25,.77,'satin'), steel=metal(), dark=black();
  pipe(g,alloy,[[.78,.55,0],[.8,1.12,0],[.42,1.38,0],[-.57,1.21,0],[-.83,.83,0],[-.8,.13,0],[-.49,-1.06,0],[-.1,-1.39,0],[.4,-1.15,0],[.51,-.8,0]],.178);
  const gate=new Group();g.add(gate);gate.position.set(.65,-.12,0);gate.rotation.z=-.2;
  cylinder(gate,steel,[0,0,0],.159,1.55);
  cylinder(gate,dark,[0,.16,0],.245,.87);
  const collar = finish(0x515861,.28,.87,'satin');
  // Machine the grip into the sleeve rather than stacking flat disks.
  panel(gate,collar,120,12,(u,v)=>{
    const t = 2*pi*u, r = .256 + .01*cos(40*t + v*1.7);
    return [r*sin(t),-.135+.51*v,r*cos(t)];
  });
  for(const y of [-.25,-.155,.393,.47]){
    ring(gate,steel,[0,y,0],.241,.018).rotation.x=pi/2;
  }
  cylinder(gate,collar,[0,-.47,0],.175,.27);
  for (const z of [-.17,.17]) disc(gate,steel,[0,-.69,z],.06,.022);
  cylinder(gate,alloy,[0,.54,0],.25,.1);
  disc(gate,dark,[0,-.69,0],.087,.34);
  return g;
}

export function shackle() {
  const g=new Group(), steel=finish(0xa9aeb5,.32,.87,'forged'), pin=finish(0xdb2510,.32,.32,'enamel');
  pipe(g,steel,[[-.59,-.97,0],[-.6,-.4,0],[-.96,.42,0],[-.7,1.08,0],[0,1.37,0],[.7,1.08,0],[.96,.42,0],[.6,-.4,0],[.59,-.97,0]],.244);
  for(const side of [-1,1])cylinder(g,steel,[side*.63,-1,0],.41,.49).rotation.z=pi/2;
  for(const x of [-.87,-.39,.39,.87]){
    ring(g,steel,[x,-1,0],.37,.041).rotation.y=pi/2;
    ring(g,steel,[x,-1,0],.255,.019).rotation.y=pi/2;
  }
  cylinder(g,pin,[0,-1,0],.23,2.12).rotation.z=pi/2;
  cylinder(g,pin,[.97,-1,0],.37,.17).rotation.z=pi/2;
  ring(g,pin,[1.24,-1,0],.22,.104);
  for(let i=0;i<4;i++)cylinder(g,pin,[-.9-i*.046,-1,0],.25,.024).rotation.z=pi/2;
  return g;
}

export function cone() {
  const g=new Group(), shell=orange(), tape=finish(0xe6e6de,.38,.27,'tape'), rubber=black();
  box(g,rubber,[0,-1.36,0],[2.24,.246,2.24],.068);
  for (const y of [-1.401,-1.32]) {
    box(g,rubber,[0,y,0],[2.254,.038,2.254],.019);
  }
  cylinder(g,shell,[0,-1.2,0],1,.14,.92);
  const radius=y=>.574-.245*y;
  const levels=[-1.14,-.56,-.12,.42,.86,1.39];
  levels.slice(1).forEach((y,i)=>cylinder(g,i%2?tape:shell,[0,(levels[i]+y)/2,0],radius(levels[i]),y-levels[i],radius(y)));
  for(const y of [-1.12,-1.055,1.28,1.33]) {
    ring(g,shell,[0,y,0],radius(y),.012).rotation.x=pi/2;
  }
  cylinder(g,rubber,[0,1.396,0],.19,.014);
  ring(g,shell,[0,1.39,0],.21,.035).rotation.x=pi/2;
  for(const a of [-1,1])for(const b of [-1,1])cylinder(g,shell,[a*.9,-1.24,b*.9],.065,.012);
  return g;
}

// Decorative decals only. No certification, operating instructions or ratings.
function decal(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const label = finish(0xffffff, .52);
  label.map = new CanvasTexture(canvas);
  label.map.colorSpace = SRGBColorSpace;
  label.map.anisotropy = 4;
  return label;
}

function dial(ctx) {
  ctx.fillStyle = '#f7f4eb';
  ctx.fillRect(0,0,128,128);
  ctx.translate(64,64);
  ctx.lineWidth = 14;
  for(const [start,end,color] of [[.8,1.32,'#c63226'],[1.32,1.68,'#068954'],[1.68,2.2,'#c63226']]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0,0,46,start*pi,end*pi);
    ctx.stroke();
  }
  ctx.fillStyle = '#1c2329';
  for(let i=0;i<17;i++){
    ctx.save();
    ctx.rotate((1.3+i*.0875)*pi);
    ctx.fillRect(-1,-39,2,i%2===0?9:4);
    ctx.restore();
  }
  ctx.rotate(.16);
  ctx.fillRect(-3,-49,6,66);
  ctx.beginPath();
  ctx.arc(0,0,9,0,2*pi);
  ctx.fill();
}

function extinguisherLabel(ctx) {
  ctx.fillStyle='#f3f2e9';
  ctx.fillRect(0,0,256,384);
  ctx.fillStyle='#a81412';
  ctx.fillRect(9,9,238,58);
  ctx.fillStyle='white';
  ctx.font='bold 40px Arial';
  ctx.textAlign='center';
  ctx.fillText('EXTINTOR',128,53,220);
  ctx.fillStyle='#222833';
  ctx.fillRect(9,76,238,148);
  ctx.fillStyle='#f4f4ed';
  ctx.fill(new Path2D('M128 211 C66 202 86 150 103 133 Q104 149 115 150 Q142 117 121 89 C174 115 132 152 167 126 C199 187 157 210 128 211 Z'));
  ctx.fillStyle='#ce291c';
  ctx.fill(new Path2D('M127 210 Q91 204 135 154 Q162 202 127 210 Z'));
  ctx.fillStyle='#282d34';
  for(let i=0;i<8;i++) ctx.fillRect(14,240+11*i,i%4===3?133:227,5);
  ctx.fillStyle='#b6140f';
  ctx.fillRect(10,344,236,28);
}

export function extinguisher() {
  const g=new Group(), red=finish(0xd40e0b,.265,.2,'enamel'), hose=black(), steel=metal();
  turned(g,red,[[0,-1.51],[.47,-1.51],[.58,-1.43],[.6,-1.28],[.6,.74],[.56,.89],[.42,1.02],[.16,1.11],[.16,1.21],[0,1.21]]);
  cylinder(g,hose,[0,-1.46,0],.615,.14);
  cylinder(g,steel,[0,1.24,0],.16,.36);
  for(const sign of [-1,1])box(g,red,[.36,1.42+sign*.15,0],[1.01,.1,.23],.04).rotation.z=sign*.21;
  ring(g,steel,[-.19,1.38,.14],.12,.024);
  pipe(g,hose,[[-.09,1.24,0],[-.68,1.19,0],[-.9,.71,0],[-.79,.14,0],[-.71,-.44,0]],.069);
  cylinder(g,hose,[-.71,-.73,0],.148,.64,.076);
  for(const y of [-.47,-.52,-1.02])ring(g,hose,[-.71,y,0],y<-.8?.147:.091,.017).rotation.x=pi/2;
  cylinder(g,steel,[-.711,-.405,0],.092,.128);
  pipe(g,hose,sample(54,t=>[.605*sin(pi*(.32+1.36*t)),-.68,.605*cos(pi*(.32+1.36*t))]),.025);
  box(g,hose,[-.63,-.67,0],[.21,.092,.27],.045);
  disc(g,hose,[0,1.21,.21],.22,.2);
  disc(g,decal(128,128,dial),[0,1.21,.32],.18,.03).rotation.y=pi/2;
  ring(g,steel,[0,1.21,.335],.187,.018);
  const label = decal(256,384,extinguisherLabel);
  panel(g,label,42,1,(u,v)=>[.607*sin((u-.5)*1.78),v*1.5-.9,.607*cos((u-.5)*1.78)]);
  ring(g,red,[0,-1.22,0],.596,.017).rotation.x=pi/2;
  return g;
}

export function spillPallet() {
  const g=new Group(), tank=finish(0x19549b,.26,.2,'enamel'), grate=black(), tray=finish(0xffac08,.42,0,'plastic'), steel=metal();
  box(g,tray,[0,-.99,0],[2.75,.59,2.75],.12);
  for(const x of [-.91,0,.91])box(g,tray,[x,-1.33,0],[.54,.28,2.53],.05);
  box(g,grate,[0,-.68,0],[2.64,.1,2.64]);
  for(let i=-11;i<=11;i++)box(g,grate,[i*.113,-.605,0],[.067,.06,2.54],.01);
  cylinder(g,tank,[0,.38,0],.76,1.93);
  for(const y of [-.54,.03,.74,1.33])ring(g,tank,[0,y,0],.75,.045).rotation.x=pi/2;
  for (const y of [-.01,.07,.7,.78])ring(g,tank,[0,y,0],.759,.012).rotation.x=pi/2;
  for (const y of [-.54,1.34])ring(g,steel,[0,y,0],.749,.017).rotation.x=pi/2;
  for (const z of [-.67,.67])box(g,grate,[0,-.552,z],[2.52,.048,.068],.012);
  const stripe=finish(0x292723,.68,0,'rubber');
  for(let i=-5;i<=5;i++) {
    box(g,stripe,[i*.2,-1,1.377],[.097,.32,.009],.003).rotation.z=-.46;
  }
  for(const x of [-.51,.51])cylinder(g,steel,[x,1.36,0],x>0?.12:.075,.048);
  return g;
}
