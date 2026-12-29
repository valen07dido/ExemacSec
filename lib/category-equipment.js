import { CylinderGeometry, Group, LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { box, finish, panel, part, pipe, sample, stud } from './equipment-geometry.js';

const pi = Math.PI;
const { sin, cos } = Math;
const black = () => finish(0x161b22, .62);
const orange = () => finish(0xff630b, .34);
const metal = () => finish(0xbac4d0, .28, .72);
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
  const g = new Group(), rubber = black(), hide = finish(0xa65d26, .82), lace = finish(0xf4ae49), steel = metal();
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
  for(let i=0;i<profile.length-1;i++) {
    panel(g, i<2 || i>=8 ? rubber : hide, 64, 1, (u,v)=>at(profile[i+v],u*2*pi));
  }
  for(const i of [1,2,4,8]) pipe(g,i===1?lace:rubber,sample(64,t=>at(profile[i],2*pi*t)),.023);
  box(g, rubber,[0,-.91,.03],[1.16,.13,2.98],.06);
  stud(g,rubber,[0,.53,-.62],[.44,.06,.6]);
  for(let i=0;i<10;i++) {
    const z=-1.27+i*.3;
    for(const side of [-1,1]) box(g,rubber,[side*.27,-1.02,z],[.57,.17,.19],.035).rotation.y=side*.24;
  }
  for(const side of [-1,1]){
    pipe(g,rubber,[[side*.57,-.56,-.92],[side*.59,.2,-.54],[side*.47,.93,-.12]],.048);
    for(let i=0;i<4;i++) box(g,rubber,[side*.58,.05+i*.16,-.87],[.055,.085,.6],.03).rotation.x=-.25;
  }
  const eyes=[[.01,.69],[.22,.41],[.45,.2],[.67,.13],[.9,.11]];
  for(const [i,[y,z]] of eyes.entries()) for(const side of [-1,1]){
    ring(g,steel,[side*.32,y,z],.068,.023);
    if(i) {
      const [yy,zz]=eyes[i-1];
      pipe(g,lace,[[side*.32,y,z],[0,(y+yy)/2,(z+zz)/2+.14+side*.035],[-side*.32,yy,zz]],.034);
    }
  }
  return g;
}

export function respirator() {
  const g=new Group(), seal=black(), body=finish(0x526171), filter=finish(0xecebe1), band=orange();
  for(const y of [-.52,.46]){
    pipe(g,seal,[[.92,y,0],[1.15,y+.16,-.65],[.7,y+.26,-1.14],[-.7,y+.26,-1.14],[-1.15,y+.16,-.65],[-.92,y,0]],.072);
  }
  const rim = t => [sin(t)*(1-.32*cos(t)), 1.08*cos(t), -.17+.16*cos(2*t)];
  pipe(g,seal,sample(64,t=>rim(2*pi*t)),.14);
  panel(g,body,64,20,(u,v)=>{
    const [x,y,z]=rim(2*pi*u);
    return [x*cos(v*1.57),y*cos(v*1.57)-.15*v,z*cos(v*1.57)+.93*sin(v*1.57)];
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
  const g=new Group(), cushion=black(), cup=finish(0xffb010,.3), steel=metal();
  const arch=t=>[1.24*sin(t),.12+1.37*cos(t),0];
  for(const side of [-1,1]){
    pipe(g,steel,sample(45,t=>{const [x,y]=arch((t-.5)*pi);return [x,y,side*.17];}),.048);
    const ear=new Group(); g.add(ear);
    ear.position.set(side*1.17,-.6,0);
    ear.rotation.z=side*.15;
    for(const [x,w,r,mat] of [[0,.58,.74,cup],[.23,.18,.63,cup],[-.28,.15,.77,cushion]]){
      box(ear,mat,[side*x,0,0],[w,r*2,r*1.48],.23);
    }
    const pad=ring(ear,cushion,[-side*.39,0,0],.47,.155);
    pad.rotation.y=pi/2; pad.scale.y=1.24;
    stud(ear,cushion,[-side*.35,0,0],[.04,.56,.39]);
    pipe(ear,cushion,[[0,0,-.59],[0,.59,-.62],[0,.82,0],[0,.59,.62],[0,0,.59]],.063);
    for(const d of [-1,1])disc(ear,steel,[0,0,d*.6],.107,.06);
    box(ear,cushion,[0,.87,0],[.26,.42,.52],.08);
    for(let j=-1;j<=1;j++)box(ear,cushion,[side*.33,j*.125,0],[.028,.055,.56],.012);
  }
  for(const z of [-.16,0,.16])pipe(g,cushion,sample(30,t=>{const [x,y]=arch((t-.5)*2.45);return [x,y,z];}),.125);
  return g;
}

export function carabiner() {
  const g=new Group(), alloy=orange(), steel=metal(), dark=black();
  pipe(g,alloy,[[.78,.55,0],[.8,1.12,0],[.42,1.38,0],[-.57,1.21,0],[-.83,.83,0],[-.8,.13,0],[-.49,-1.06,0],[-.1,-1.39,0],[.4,-1.15,0],[.51,-.8,0]],.178);
  const gate=new Group();g.add(gate);gate.position.set(.65,-.12,0);gate.rotation.z=-.2;
  cylinder(gate,steel,[0,0,0],.159,1.55);
  cylinder(gate,dark,[0,.16,0],.245,.87);
  for(let i=0;i<9;i++)cylinder(gate,steel,[0,-.16+i*.082,0],.252,.022);
  cylinder(gate,alloy,[0,.54,0],.25,.1);
  disc(gate,dark,[0,-.69,0],.087,.34);
  return g;
}

export function shackle() {
  const g=new Group(), steel=metal(), pin=finish(0xd62b14,.31,.32);
  pipe(g,steel,[[-.59,-.97,0],[-.6,-.4,0],[-.96,.42,0],[-.7,1.08,0],[0,1.37,0],[.7,1.08,0],[.96,.42,0],[.6,-.4,0],[.59,-.97,0]],.244);
  for(const side of [-1,1])cylinder(g,steel,[side*.63,-1,0],.41,.49).rotation.z=pi/2;
  cylinder(g,pin,[0,-1,0],.23,2.12).rotation.z=pi/2;
  cylinder(g,pin,[.97,-1,0],.37,.17).rotation.z=pi/2;
  ring(g,pin,[1.24,-1,0],.22,.104);
  for(let i=0;i<4;i++)cylinder(g,pin,[-.9-i*.046,-1,0],.25,.024).rotation.z=pi/2;
  return g;
}

export function cone() {
  const g=new Group(), shell=orange(), tape=finish(0xfffefa,.27,.18), rubber=black();
  box(g,rubber,[0,-1.36,0],[2.24,.23,2.24],.095);
  cylinder(g,shell,[0,-1.2,0],1,.14,.92);
  const radius=y=>.574-.245*y;
  const levels=[-1.14,-.56,-.12,.42,.86,1.39];
  levels.slice(1).forEach((y,i)=>cylinder(g,i%2?tape:shell,[0,(levels[i]+y)/2,0],radius(levels[i]),y-levels[i],radius(y)));
  cylinder(g,rubber,[0,1.396,0],.19,.014);
  ring(g,shell,[0,1.39,0],.21,.035).rotation.x=pi/2;
  for(const a of [-1,1])for(const b of [-1,1])cylinder(g,shell,[a*.9,-1.24,b*.9],.065,.012);
  return g;
}

export function extinguisher() {
  const g=new Group(), red=finish(0xd20d0b,.28,.24), hose=black(), steel=metal(), paper=finish(0xfff5da);
  turned(g,red,[[0,-1.51],[.47,-1.51],[.58,-1.43],[.6,-1.28],[.6,.74],[.56,.89],[.42,1.02],[.16,1.11],[.16,1.21],[0,1.21]]);
  cylinder(g,hose,[0,-1.46,0],.615,.14);
  cylinder(g,steel,[0,1.24,0],.16,.36);
  for(const sign of [-1,1])box(g,red,[.36,1.42+sign*.15,0],[1.01,.1,.23],.04).rotation.z=sign*.21;
  ring(g,steel,[-.19,1.38,.14],.12,.024);
  pipe(g,hose,[[-.09,1.24,0],[-.68,1.19,0],[-.9,.71,0],[-.79,.14,0],[-.71,-.44,0]],.069);
  cylinder(g,hose,[-.71,-.73,0],.148,.64,.076);
  disc(g,hose,[0,1.21,.21],.22,.2);
  disc(g,paper,[0,1.21,.32],.18,.03);
  box(g,red,[0,1.21,.346],[.025,.28,.02]).rotation.z=.38;
  const label=(m,w,y,h,r)=>panel(g,m,30,1,(u,v)=>[r*sin((u-.5)*w),y+v*h,r*cos((u-.5)*w)]);
  label(paper,1.78,-.9,1.5,.606);
  label(red,1.56,.27,.22,.612);
  for(let i=0;i<7;i++)label(hose,i%3?1.27:1.49,-.76+.13*i,.04,.615);
  return g;
}

export function spillPallet() {
  const g=new Group(), tank=finish(0x2365ab,.32,.35), grate=black(), tray=finish(0xffb400), steel=metal();
  box(g,tray,[0,-.99,0],[2.75,.59,2.75],.12);
  for(const x of [-.91,0,.91])box(g,tray,[x,-1.33,0],[.54,.28,2.53],.05);
  box(g,grate,[0,-.68,0],[2.64,.1,2.64]);
  for(let i=-11;i<=11;i++)box(g,grate,[i*.113,-.605,0],[.067,.06,2.54],.01);
  cylinder(g,tank,[0,.38,0],.76,1.93);
  for(const y of [-.54,.03,.74,1.33])ring(g,tank,[0,y,0],.75,.045).rotation.x=pi/2;
  for(const x of [-.51,.51])cylinder(g,steel,[x,1.36,0],x>0?.12:.075,.048);
  return g;
}
