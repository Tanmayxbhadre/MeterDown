import {side,places,xy as gridPoint} from '../game/roads.js'
import {festoon} from './evening.js'
// Static scenery, drawn in world units. Local block coordinates are 0..360.
// The two facade matrices let a single shopfront face either visible street.
const K = Math.sqrt(3) / 2
const round = x => +x.toFixed(2)
const xy = (x,y,z=0) => [round((x-y)*K), round((x+y)*.5-z)]
const many = (n,fn) => Array.from({length:n}, (_,i)=>fn(i)).join('')
const poly = (fill,...points) => `<path fill="${fill}" d="M${points.map(p=>xy(...p)).join('L')}Z"/>`
const line = (stroke,w,...points) => `<path fill="none" stroke="${stroke}" stroke-width="${w}" d="M${points.map(p=>xy(...p)).join('L')}"/>`
const circle = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const rect = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
const at = (x,y,z,body) => `<g transform="translate(${xy(x,y,z)})">${body}</g>`
const face = (x,y,z,side,body) => `<g transform="matrix(.866 ${side*.5} 0 1 ${xy(x,y,z)})">${body}</g>`
const use = (id,x,y,z=0,scale=1) => `<use href="#md-${id}" transform="translate(${xy(x,y,z)}) scale(${scale})"/>`
const def = (id,body) => `<g id="md-${id}">${body}</g>`
const top = (x,y,z,w,d,c) => poly(c,[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z])
const box = (x,y,z,w,d,h,left,right,roof) => {
  const a=x+w, b=y+d, t=z+h
  return poly(right,[a,y,z],[a,b,z],[a,b,t],[a,y,t]) +
    poly(left,[x,b,z],[a,b,z],[a,b,t],[x,b,t]) + top(x,y,t,w,d,roof)
}
const label = (x,y,size,color,text) =>
  `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${color}">${text}</text>`
const cast = (x,y,w,d,length=16) =>
  `<g opacity=".19">${poly('#283e47',[x,y],[x+w,y],[x+w+length,y+length*.4],[x+w+length,y+d+length*.4],[x+length,y+d+length*.4],[x,y+d])}</g>` +
  `<g opacity=".15">${top(x-2,y-2,0,w+5,d+5,'#61442f')}</g>`
const shade = (x,y,w,d) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${d}" fill="#213a3a" opacity=".2"/>`
const ivory = '#fff2cf', pale = '#ebd7af', dark = '#233b44', ink = '#1d3037'
const gold = '#ffbe34', coral = '#ee6440', red = '#b93327', teal = '#087b75'

// Irregular triangulated crowns. Lighter upper-left faces catch afternoon sun.
function crown(colors) {
  const v = ['-24,-3','-17,-18','-4,-24','13,-21','23,-10','26,6','14,19','-1,24','-19,15','-9,-8','9,-7','-4,8','13,7']
  return [[0,0,1,9],[1,1,2,9],[2,2,3,9],[1,9,3,10],[0,3,4,10],[2,4,5,10],[3,5,12,10],[4,5,6,12],[3,6,7,12],[4,7,8,11],[3,8,0,11],[2,0,9,11],[0,9,10,11],[2,10,12,11],[3,11,12,7]]
    .map(([i,a,b,c])=>`<path fill="${colors[i]}" stroke="${colors[i]}" stroke-width=".6" d="M${v[a]}L${v[b]}L${v[c]}Z"/>`).join('')
}
const leaves = [
  ['#84bb47','#d3df59','#5ba142','#338240','#216346'],
  ['#4da163','#a7d653','#308556','#1d7151','#165547'],
  ['#f89430','#ffd94c','#f07427','#ce4c20','#903e28']
]
function tree(i) {
  const clump = (x,y,s,n) => `<use href="#md-leaf${n}" transform="translate(${x} ${y}) scale(${s})"/>`
  return shade(9,4,23,10) +
    '<path fill="#6d4b39" d="M-4,1L-1,-23L-14,-38L0,-28L3,-48L4,-27L16,-41L3,-21L4,1Z"/><path d="M-4,1L-2,-28L1,0" fill="#a96d39"/>' +
    clump(-11,-45,.7,1)+clump(11,-43,.75,i)+clump(0,-60,.89,i)
}
function palm() {
  return shade(9,3,20,8)+'<path d="M-5,0Q-8,-40 6,-78L8,-78Q-1,-41 4,0" fill="#754c37"/><path d="M-5,0Q-8,-40 6,-77Q-4,-40 -1,0" fill="#b8824c"/>' +
    many(9,i=>`<g transform="translate(7,-75) rotate(${i*40}) scale(${i%2?.78:1} .86)"><path fill="${i%2?'#25764e':'#3d9652'}" d="M0,0Q27,-19 41,9L29,2L31,7L18,4L22,9Z"/><path fill="${i%3?'#86b837':'#b8cf47'}" d="M0,0Q27,-19 41,9Q26,-6 0,0"/></g>`)
}
function passenger(i) {
  const shirt=[coral,'#0a9a9c',gold,'#f9eddd','#c94276','#385f90'][i]
  return shade(2,0,5,2.2)+
    '<path d="M-2,0L-1,-8M3,-2L1,-8" stroke="#263942" stroke-width="2.4" stroke-linecap="round"/>'+
    rect(-3,-15,6,10,shirt,2)+`<path d="M0,-14L3,-13V-6L0,-5Z" fill="#13242f" opacity=".19"/>`+
    (i%2===0?'<path d="M-3,-10L-4,-3L3,-4L2,-10" fill="'+shirt+'"/>':'')+
    '<path d="M-3,-12L-3.6,-7M3,-12L4,-8" stroke="#9c5738" stroke-width="1.8" stroke-linecap="round"/>'+
    circle(-.5,-16.7,3,'#bb6a3b')+circle(0,-18.1,3.1,ink)+
    (i%2===0?circle(2,-16,2,ink):'')
}
function definitions() {
  const planter = box(-6,-6,0,12,12,8,'#d8713e','#a94729','#ec945a')+
    '<path fill="#237249" d="M0,-8L-11,-20L-2,-15L1,-25L4,-14L11,-19L5,-8"/>'+
    '<path fill="#85b936" d="M-1,-7L-8,-24L0,-15L7,-22L3,-8"/>'+circle(-5,-17,2.5,coral)+circle(2,-15,2,gold)
  const lamp = shade(4,0,7,3)+rect(-2,-46,3,46,dark)+rect(-3,-9,5,9,ink,1)+
    '<path fill="none" stroke="#2d4041" stroke-width="2" d="M-.5,-43V-48Q0,-56 7,-52L14,-48"/>'+
    '<path fill="#284248" d="M7,-48L16,-51L22,-45L16,-43Z"/>'+rect(10,-47,10,2,ivory,1)
  const tank = '<ellipse rx="12" ry="6" fill="#203442"/>'+rect(-12,-17,24,17,ink)+rect(-10,-17,6,17,'#3b5360')+
    many(3,i=>`<ellipse cy="${-4-i*5}" rx="12" ry="5" fill="none" stroke="#4e6067"/>`)+
    '<ellipse cy="-17" rx="12" ry="6" fill="#506168"/><ellipse cy="-19" rx="5" ry="2.5" fill="#293941"/>'
  const window = rect(-2,-2,21,24,'#fff4d2')+rect(0,0,17,20,dark)+rect(1,3,15,16,'#457981')+
    '<path fill="#78adb0" d="M1,3H14L1,16Z"/>'+rect(8,0,1.5,20,pale)+rect(-3,20,23,2,pale)+rect(-2,22,22,2,'#0002')
  return '<defs>'+leaves.map((cs,i)=>def('leaf'+i,crown(cs))).join('')+many(3,i=>def('tree'+i,tree(i)))+
    many(6,i=>def('person'+i,passenger(i)))+def('pot',planter)+def('lamp',lamp)+def('palm',palm())+
    def('bike',scooter('#ca4325'))+def('moped',scooter('#326d80'))+def('tank',tank)+def('window',window)+def('cool',window.replace('#457981','#234464').replace('#78adb0','#427492'))+'</defs>'
}

function flags(a,b,height=11) {
  const [x,y]=xy(...a),[u,v]=xy(...b)
  const n=Math.ceil(Math.hypot(u-x,v-y)/10)
  return `<path fill="none" stroke="#614c3a" stroke-width=".7" d="M${x},${y}Q${(x+u)/2},${(y+v)/2+height*2} ${u},${v}"/>`+
    many(n-1,i=>{
      const t=(i+1)/n
      return `<path fill="${[gold,teal,coral,'#ef4793',ivory][i%5]}" d="M${round(x+t*(u-x)-4)},${round(y+t*(v-y)+4*t*(1-t)*height)}h8l-3,8Z"/>`
    })
}

// Metal/tile pitched roofs, with highlights along individual raised seams.
function gable(x,y,z,w,d,h,light,shadow,ridge) {
  const c=x+w/2
  return poly(light,[x,y,z],[c,y,z+h],[c,y+d,z+h],[x,y+d,z])+
    poly(shadow,[c,y,z+h],[x+w,y,z],[x+w,y+d,z],[c,y+d,z+h])+
    many(Math.floor(d/6),i=>line('#ffffff32',1,[x,y+i*6,z],[c,y+i*6,z+h],[x+w,y+i*6,z]))+
    poly(shadow,[x,y+d,z],[c,y+d,z+h],[x+w,y+d,z])+
    poly(light,[x+5,y+d,z],[c,y+d,z+h-3],[x+w-5,y+d,z])+
    line(ridge,3,[x,y+d,z],[c,y+d,z+h],[x+w,y+d,z])+
    line(ridge,3,[c,y,z+h],[c,y+d,z+h])
}

function railway() {
  let s=top(86,62,0,40,236,'#826858')+
    many(21,i=>top(89,65+i*11,0,34,5,'#51433c'))+
    [96,114].map(x=>box(x,62,0,2,236,2,dark,ink,'#b6c2b9')).join('')
  for(const y of [70,175]) {
    s+=box(86,y,4,40,99,8,ink,ink,dark)+box(84,y,10,44,99,31,'#f2ae32','#e6e7d6',ivory)+
      face(128,y+99,41,-1,rect(0,20,99,6,'#b23f69')+
        many(6,i=>rect(3+i*16,5,12,12,dark,2)+rect(4+i*16,6,9,5,'#457583',1))+
        rect(42,3,16,28,ink)+rect(43,4,14,26,'#5b7c7a')+rect(49,4,2,26,ink))+
      face(84,y+99,41,1,rect(0,0,44,6,'#843366')+rect(4,6,36,12,dark,2)+rect(21,6,2,12,pale)+
        circle(7,25,2.5,ivory)+circle(36,25,2.5,ivory)+rect(17,22,10,4,red))+
      box(88,y+2,41,36,95,3,'#bbbbb3','#98b1b5','#f9f6e8')+
      many(4,i=>top(96,y+10+i*23,44,18,7,'#c2c3b4'))
  }
  return s
}

function station(night) {
  const arch = (x) => `<g transform="translate(${x} 0)"><path d="M0,43V15A14,14 0 0 1 28,15V43Z" fill="#fff0ce"/><path d="M3,43V16A11,11 0 0 1 25,16V43Z" fill="#24393e"/>`+
    rect(6,19,16,24,'#395657')+rect(12,17,2,26,dark)+rect(3,15,21,2,'#b6a06f')+'</g>'
  const clock = circle(0,0,16,'#9f4b31')+circle(0,0,14.5,dark)+circle(0,0,12.5,ivory)+
    many(12,i=>`<path d="M0,-11v2" transform="rotate(${i*30})" stroke="#283b42" stroke-width="1.2"/>`)+
    '<path d="M-6,-4L0,0L5,-8" stroke="#203644" stroke-width="2" fill="none"/>'+circle(0,0,1.5,red)
  return railway()+cast(140,86,120,171,26)+box(136,84,0,123,180,6,'#e3b477','#b5977a',ivory)+
    many(3,i=>box(259+i*6,95,0,6,156,6-i*2,'#ca9971','#ae8664','#f7e1ba'))+
    box(153,91,6,96,165,59,'#f3ad66','#d16b40',ivory)+
    face(249,256,65,-1,rect(0,0,165,11,'#a74b29')+many(5,i=>`<g transform="translate(0,16)">${arch(3+i*32)}</g>`))+
    face(153,256,65,1,rect(0,0,96,10,'#c47340')+many(3,i=>`<g transform="translate(0,16)">${arch(2+i*32)}</g>`))+
    box(147,85,64,108,177,5,ivory,'#dcb492',ivory)+
    gable(144,82,69,114,183,25,'#65b7aa','#278581','#f0d296')+
    // Square clock tower facing the station square.
    box(170,214,61,57,51,52,'#ffc478','#de7844',ivory)+
    face(170,265,111,1,rect(2,0,4,48,ivory)+rect(51,0,4,48,ivory)+rect(0,41,57,5,ivory)+`<g transform="translate(28,22)">${clock}</g>`)+
    face(227,265,111,-1,rect(3,0,4,48,pale)+rect(44,0,4,48,pale)+rect(0,41,51,5,pale)+`<g transform="translate(25,22)">${clock}</g>`)+
    box(166,210,112,65,59,5,ivory,pale,ivory)+
    poly('#50aa95',[163,272,117],[199,240,143],[234,272,117])+
    poly('#176761',[234,272,117],[199,240,143],[234,207,117])+
    line('#ffdb74',2,[199,240,141],[199,240,157])+
    // Entrance canopy, fluted columns and enamel name board.
    [101,146,196,246].map(y=>box(271,y,2,3,3,43,teal,dark,teal)+box(269,y-2,2,7,7,8,ivory,pale,ivory)).join('')+
    box(248,91,43,31,166,4,'#f5dbab','#b46b45',ivory)+
    top(248,91,47,31,166,teal)+many(20,i=>line('#54a59e',1,[248,94+i*8,47],[279,94+i*8,47]))+
    face(279,243,58,-1,rect(-1,-1,142,23,dark,2)+rect(1,1,138,19,'#ffce45',1)+label(70,16,16,ink,'NAVA NAGAR'))+
    face(154,257,61,1,rect(0,0,94,16,dark)+label(47,12,11,ivory,'STATION'))+
    (night?face(279,247,41,-1,festoon(0,0,146,17))+face(153,257,45,1,festoon(0,0,94,10)):'')+
    use('pot',258,259,6)+use('person4',264,220,5)+use('person3',281,200)+
    box(279,205,0,5,8,8,'#ad4832','#77333a',coral)+use('person5',286,164)+use('lamp',292,121)+
    use('tree0',162,285,0,.83)+use('moped',178,287)+use('person1',211,274)+use('person0',222,270)+
    use('tree1',275,276,0,.67)+use('lamp',246,287)
}

// A row of shopfronts with scalloped canvas awnings and stocked counters.
function shop(x,y,w,name,color,accent,fruit=false) {
  const n=Math.floor(w/7), dx=w/n
  const stripes=many(n,i=>{
    const a=round(x+i*dx), b=round(x+(i+1)*dx)
    const c=i%2===0?color:ivory
    return poly(c,[a,y,36],[b,y,36],[b,y+18,31],[a,y+18,31])+
      face(a,y+18,31,1,rect(0,-.3,round(dx)+.3,5.3,i%2===0?accent:pale,1.5))
  })
  return cast(x,y-46,w,58,9)+box(x,y-46,0,w,46,52,color,accent,ivory)+
    face(x,y,52,1,rect(2,2,w-4,15,accent,1)+label(w/2,14,Math.min(12,w/name.length*1.32),ivory,name)+
      rect(3,20,w-6,32,dark)+rect(6,23,w-12,28,'night-shop')+
      many(6,i=>rect(8+i*6,30,4,6,[red,gold,teal][i%3],1))+rect(5,36,w-10,1,pale))+
    box(x-1,y-47,51,w+2,49,3,ivory,pale,ivory)+top(x+2,y-44,54,w-4,43,'#b1b3a1')+
    box(x+3,y+4,0,w-6,8,10,color,accent,pale)+
    (fruit?many(Math.floor((w-10)/4),i=>at(x+6+i*4,y+8,12,circle(0,0,2.8,['#94c123','#ff973b','#ffe140','#f65938'][Math.floor(i/4)%4]))):
      box(x+6,y+6,10,9,7,8,'#d8dad3','#6e8790','#fbffff')+many(4,i=>top(x+19+i*6,y+6,11,4,4,ivory)))+
    use('person3',x+w*.6,y+3,2)+stripes+
    use('pot',x+w-4,y+17,0,.55)
}

function highrise(x,y,w,d,floors,paint,name='') {
  const [wall,side,trim]=paint
  const h=floors*36+6
  const facade=(width,balcony)=>{
    const col=Math.floor(width/30)
    return many(floors,i=>
      many(col,j=>`<use href="#md-${(i+j)%3===0?'cool':'window'}" x="${round((j+.5)*width/col-8)}" y="${i*36+8}"/>`)+
      rect(0,i*36,width,4,trim)+
      (balcony && i<floors-1?rect(3,i*36+21,width-6,9,'#214545')+
        many(col*3,j=>rect(4+j*round((width-7)/(col*3)),i*36+22,2,8,pale))+
        rect(2,i*36+29,width-4,4,ivory)+rect(2,i*36+33,width-4,3,'#0002'):'')
    )+rect(4,h-31,20,31,dark)+rect(5,h-30,14,29,'#3e6872')+
      (name?rect(0,h-39,width,17,trim)+label(width/2,h-26,Math.min(12,width*1.4/name.length),ivory,name):'')
  }
  return cast(x,y,w,d,23)+box(x,y,0,w,d,h,wall,side,ivory)+
    face(x,y+d,h,1,facade(w,true))+face(x+w,y+d,h,-1,facade(d,false))+
    box(x-2,y-2,h,w+4,d+4,4,ivory,pale,ivory)+top(x+3,y+3,h+4,w-6,d-6,'#c5b696')+
    box(x+8,y+8,h+4,25,23,14,wall,side,ivory)+use('tank',x+w-16,y+19,h+4,.88)+sunshade(x+10,y+d-24,h+4,d%2===0)+
    line(dark,1,[x+20,y+24,h+18],[x+20,y+24,h+39])+
    line(dark,1,[x+14,y+24,h+33],[x+26,y+24,h+33])
}
const paints=[
  ['#f5ac88','#c56952','#a34434'],
  ['#89cfbd','#55a69d','#11675f'],
  ['#ffd37b','#df9951','#a04f30'],
  ['#fff1cb','#cebaa1','#317075'],
  ['#87bdd0','#5397af','#265470']
]

function temple() {
  const x=224,y=220
  return cast(175,174,96,100,20)+box(176,172,0,94,96,5,'#e8945b','#b6683f',ivory)+
    many(3,i=>box(198,268+i*4,0,51,4,5-i*1.5,pale,'#a25d39',ivory))+
    box(194,188,5,60,59,40,'#ffb744','#ea6d32',ivory)+
    face(194,247,38,1,rect(19,0,22,33,dark,9)+rect(19,15,22,18,dark)+circle(30,13,4,gold))+
    [184,212,240,260].map(u=>box(u,258,5,5,5,32,ivory,'#d99946',pale)).join('')+
    box(178,174,37,91,93,6,coral,red,gold)+
    many(4,i=>box(182+4*i,178+4*i,43+4*i,83-8*i,85-8*i,4,i%2?ivory:'#ff9a32',i%2?pale:'#da552b',gold))+
    many(8,i=>box(x-24+2*i,y-24+2*i,59+i*6,48-4*i,48-4*i,6,i%2?gold:'#fb7a22',i%2?'#e26529':'#c64426',ivory))+
    at(x,y,109,circle(0,0,6,gold)+'<path d="M0,0V-26" stroke="#8f4b20" stroke-width="1.5"/><path d="M0,-26L25,-20L0,-14Z" fill="#ff5522"/>')+
    use('pot',180,261,5,.76)+use('pot',264,258,5,.76)+use('person4',224,283)
}

function chaiBlock() {
  return highrise(83,83,97,99,2,paints[1])+highrise(185,85,85,71,2,paints[2])+
    use('tree2',143,181,0,.83)+use('palm',88,183,0,.91)+
    shop(78,252,83,'CUTTING CHAI','#f46c39','#af3024')+use('tree0',174,223,0,.74)+temple()+
    use('person5',94,282)+use('person0',111,276)+use('person3',126,283)+
    box(136,277,0,22,5,7,'#945538',dark,'#e5a44c')+
    use('lamp',72,273)+use('tree1',282,267,0,.78)+
    flags([73,273,49],[175,259,46],10)
}

function snackBlock() {
  return highrise(80,81,96,114,2,paints[0])+highrise(174,97,70,96,2,paints[3])+
    use('palm',258,94)+shop(80,254,91,'VADA PAV',teal,'#184f4a',true)+
    shop(172,254,90,'JUICE',coral,'#ad3726',true)+
    use('tree0',140,280,0,.8)+use('person2',201,278)+use('bike',282,245)+use('lamp',291,141)+
    // Newsstand facing the station.
    box(249,114,0,29,55,28,'#4d9290',dark,ivory)+face(278,169,23,-1,
      rect(0,0,55,11,red)+label(27,9,9,ivory,'NEWS')+many(6,i=>rect(2+i*9,15,7,11,i%2?pale:'#98c8c2')))+
    box(245,110,28,34,63,4,coral,red,'#ff994a')+
    use('person4',284,131)+use('person1',286,166)+
    use('tree1',276,203,0,.75)+use('person2',274,224)+use('person3',258,277)+use('pot',274,273)
}

function park() {
  const bed=(x,y)=>box(x,y,0,54,23,4,'#bb8159','#a65c41',pale)+top(x+2,y+2,4,50,19,'#659d35')+
    many(7,i=>at(x+6+i*7,y+9+(i%2)*4,7,circle(0,0,5,i%2?'#3b893f':'#81b437')+circle(0,-3,2,i%3?coral:gold)))
  return top(77,77,0,206,206,'#a1c953')+top(80,165,0,200,29,'#ffe2ac')+top(165,80,0,29,200,'#ffe2ac')+
    bed(96,89)+bed(208,89)+use('tree1',90,124,0,.62)+use('tree0',131,134,0,.68)+
    use('person3',122,176)+use('person4',133,172)+
    use('palm',249,126,0,.88)+use('tree0',233,148,0,.55)+
    `<g transform="translate(0,178)"><ellipse rx="45" ry="23" fill="#c5814c"/><ellipse cy="-6" rx="45" ry="23" fill="#fff1c9"/><ellipse cy="-6" rx="39" ry="19" fill="#4abbbf"/><ellipse cy="-4" rx="36" ry="17" fill="#7fddce"/><ellipse cy="-5" rx="17" ry="8" fill="#cff8e2"/><path fill="#fff4d5" d="M-5,-6L-4,-22L-15,-29H15L4,-22L5,-6Z"/><ellipse cy="-29" rx="15" ry="7" fill="#e4fff9"/><ellipse cy="-29" rx="12" ry="4.8" fill="#5ac5c8"/><path fill="none" stroke="#fff8df" stroke-width="2" d="M-8,-29Q-6,-53 0,-30Q10,-54 9,-27M0,-30V-45"/></g>`+
    shop(83,258,78,'CHAI TAPRI',teal,'#1a4b45')+use('person2',129,284)+use('tree2',252,209,0,.86)+bed(205,257)+
    use('person0',175,243)+use('lamp',163,279)
}

function hospital() {
  const cross=rect(-14,-14,28,28,'white',4)+rect(-3,-11,6,22,red)+rect(-11,-3,22,6,red)
  return highrise(86,82,150,92,2,paints[3])+highrise(97,166,98,87,2,paints[1])+
    box(195,174,0,60,67,68,ivory,pale,'#fffce6')+
    face(195,241,65,1,`<g transform="translate(31 15)">${cross}</g>`+rect(12,41,35,24,dark)+rect(16,44,26,21,'#5ca6a9')+rect(29,44,2,21,dark))+
    face(255,241,65,-1,`<g transform="translate(33 15)">${cross}</g>`+rect(0,38,67,12,teal))+
    box(191,239,25,68,29,5,red,coral,ivory)+
    face(120,255,51,1,rect(0,0,102,18,red)+label(51,14,13,'white','HOSPITAL'))+
    use('tree1',95,274)+use('person1',175,283)+use('person3',202,275)+
    use('lamp',265,275)+use('palm',266,175)+use('pot',256,258)+use('moped',139,282)
}

function college() {
  const colonnade = many(6,i=>box(117+26*i,254,5,7,8,61,ivory,pale,ivory)+
    box(115+26*i,252,5,11,12,7,pale,'#bb9163',ivory)+box(115+26*i,252,60,11,12,6,pale,'#bb9163',ivory))
  return highrise(88,84,170,68,2,paints[0])+highrise(89,135,172,99,2,paints[2])+
    box(108,232,0,157,37,6,pale,'#b17c53',ivory)+
    box(138,269,0,98,6,4,'#ce955c','#b17c53',ivory)+colonnade+
    box(108,232,65,156,38,14,teal,'#18434b',ivory)+
    face(108,270,78,1,label(78,11,12,ivory,'NAVA COLLEGE'))+
    gable(106,138,79,160,134,27,'#e88b5a','#ba4d31',ivory)+
    face(106,272,109,1,circle(80,18,7,ivory)+circle(80,18,4,teal))+
    use('tree0',89,247)+use('tree1',270,246)+use('person2',141,283)+use('person5',155,278)+
    tricolour(187,204,106)+use('person4',211,272)+use('person1',227,278)+use('lamp',254,285)
}

function mall() {
  const wall=(w)=>many(3,i=>rect(1,i*29,w-2,25,'#275a69')+
    many(Math.floor(w/18),j=>rect(2+j*18,3+i*29,15,21,'#5596a3')+
      `<path fill="#ffffff33" d="M${2+j*18},${3+i*29}h15v5l-15,15Z"/>`))
  return cast(87,91,170,148,20)+box(87,91,0,170,148,93,ivory,pale,ivory)+
    face(87,239,90,1,wall(170))+face(257,239,90,-1,wall(148))+
    box(83,87,93,178,156,6,coral,red,ivory)+top(90,95,99,165,142,'#d2c9b5')+
    many(4,i=>box(102+i*34,110,99,23,28,9,'#859da4','#507b84',ivory))+
    box(154,239,0,77,18,102,'#2a3646',ink,dark)+
    face(154,257,98,1,label(38,28,16,gold,'METRO')+label(38,47,17,ivory,'MALL')+rect(9,72,59,26,'#8ac6c5')+rect(36,72,4,26,ink))+
    box(146,255,25,92,19,5,coral,red,gold)+use('palm',111,258)+use('palm',262,244)+
    use('person0',169,281)+use('person1',180,285)+use('person3',235,278)+use('lamp',272,199)
}

function market() {
  return highrise(88,84,182,83,2,paints[2])+
    shop(92,197,83,'MASALA',coral,red,true)+shop(183,197,88,'FLOWERS','#c3487e','#82234d',true)+
    use('person1',159,220)+use('person3',228,223)+
    shop(83,257,62,'FRUIT',teal,'#1f514e',true)+shop(207,257,65,'SWEETS','#f0802a',red,true)+
    box(148,262,0,5,5,48,coral,red,gold)+box(201,262,0,5,5,48,coral,red,gold)+
    face(141,268,57,1,rect(0,0,72,17,red,2)+label(36,13,12,ivory,'MARKET'))+
    many(10,i=>use('person'+(i%6),85+21*i,283-i%3*4,0,.91))+
    use('lamp',79,281)+use('palm',280,189)+use('lamp',277,280)+
    flags([79,280,48],[148,262,44])+flags([207,268,44],[277,280,48])
}

function society() {
  return highrise(87,99,95,92,2,paints[1])+highrise(177,105,86,87,3,paints[0])+
    top(82,197,0,186,68,'#9cc345')+top(144,197,0,60,68,ivory)+
    use('tree1',127,220)+use('tree0',216,214)+use('palm',248,205)+
    box(82,254,0,61,8,14,pale,'#a26348',ivory)+box(205,254,0,64,8,14,pale,'#a26348',ivory)+
    box(130,254,0,13,10,40,teal,dark,ivory)+box(205,254,0,13,10,40,teal,dark,ivory)+
    face(123,265,51,1,rect(0,0,102,16,teal)+label(51,12,11,ivory,'SUN SOCIETY'))+
    use('pot',127,271)+use('pot',218,271)+use('person3',175,251)+use('person5',160,277)+use('lamp',264,278)
}

function scooter(color) {
  return shade(1,0,16,5)+
    '<g transform="rotate(25)"><g stroke="#192e3a" stroke-width="2.8" fill="#bac2b4"><circle cx="-9" cy="-3" r="4"/><circle cx="9" cy="-3" r="4"/></g>'+
    '<path d="M-14,-5L-13,-11H-4L-1,-7L5,-7L6,-15L9,-14L9,-6L4,-4L-4,-4Z" fill="'+color+'"/>'+
    rect(-14,-12,11,3,ink,1.5)+rect(3,-16,6,2,dark,1)+circle(10,-14,2,ivory)+
    '<path d="M5,-4Q10,-11 15,-4" fill="'+color+'"/></g>'
}
function tricolour(x,y,z) {
  return at(x,y,z,rect(-1,-46,2,46,'#79624d')+
    '<g transform="matrix(.9 -.25 0 1 0 -45)">'+rect(0,0,28,6,'#ff8729')+rect(0,6,28,6,'#fff')+
    rect(0,12,28,6,'#159453')+circle(14,9,2.8,'#164396')+circle(14,9,1.5,'#fff')+'</g>')
}
function clothes(x,y,z) {
  return line(dark,1,[x,y,z],[x,y,z+16],[x+44,y,z+16],[x+44,y,z])+
    face(x,y,z+16,1,rect(4,0,10,11,coral)+rect(17,0,9,12,ivory)+rect(28,0,6,8,teal)+rect(36,0,5,7,gold))
}
function sunshade(x,y,z,metal) {
  return metal?many(3,i=>poly('#355973',[x+15*i,y,z+9],[x+15*i+14,y,z+9],[x+15*i+14,y+16,z+1],[x+15*i,y+16,z+1])+
    line('#81b6cf',1,[x+15*i+7,y,z+9],[x+15*i+7,y+16,z+1])):clothes(x,y,z)
}

function pump() {
  const petrol=(x,y)=>box(x,y,0,15,10,19,red,'#772625',ivory)+box(x,y,10,15,10,8,ivory,pale,ivory)+
    face(x,y+10,18,1,rect(2,1,11,5,ink)+rect(3,3,7,1,'#97c076')+
      '<path d="M15,6Q23,22 20,3L17,0" stroke="#263946" stroke-width="2" fill="none"/>')
  return top(77,77,0,206,206,'#e7d3b7')+
    highrise(92,92,93,72,2,paints[2],'SERVICE')+use('palm',238,108)+use('tree1',254,161)+
    box(90,205,0,152,15,3,pale,'#b78f65',ivory)+[112,170,221].map(x=>
    box(x,209,0,6,6,49,teal,dark,teal)+petrol(x-5,216)).join('')+
    box(81,185,48,168,57,11,coral,red,ivory)+box(81,185,57,168,57,3,gold,'#cb882e',ivory)+
    face(81,242,59,1,label(84,10,10,ivory,'PETROL'))+
    box(264,245,0,4,4,56,teal,dark,pale)+box(247,243,34,36,6,27,teal,dark,ivory)+
    face(247,249,60,1,rect(1,1,34,8,gold)+label(18,16,7,ivory,'FUEL')+rect(6,20,24,3,ivory))+
    use('person1',100,236)+use('bike',124,248)+use('person2',192,247)+use('lamp',240,280)
}
function pitch() {
  const grass=top(79,79,0,202,202,'#8db743')+many(5,i=>top(79+i*40,79,0,20,202,'#a1c753'))
  const boundary='<ellipse cx="0" cy="180" rx="113" ry="66" fill="none" stroke="#ffedbc" stroke-width="2"/>'
  const wickets=y=>many(3,i=>line('#f3d599',1.6,[175+i*4,y,0],[175+i*4,y,11]))+
    line(ivory,1.2,[174,y,11],[185,y,11])
  return grass+boundary+top(162,132,0,35,96,'#d9ac6f')+
    top(159,142,0,41,2,ivory)+top(159,217,0,41,2,ivory)+
    wickets(137)+use('person3',175,153)+use('person2',218,173)+
    use('person3',146,181)+use('person3',175,214)+wickets(222)+
    line('#f8c47b',3,[180,216,11],[190,215,1])+at(190,191,3,circle(0,0,2,red))+
    use('tree0',98,191)+use('palm',249,123)+use('tree1',102,249)+
    use('tree1',257,203)+use('person4',199,283)+use('person2',215,274)+
    use('lamp',260,275)+use('bike',120,285)
}
function busStop() {
  return highrise(83,91,121,105,2,paints[1])+highrise(187,102,79,129,2,paints[3])+
    use('tree0',140,224)+use('palm',101,260)+
    box(154,245,0,98,3,34,teal,dark,pale)+box(158,248,0,90,6,9,'#b57032','#915431',gold)+
    [154,249].map(x=>box(x,264,0,3,3,32,dark,ink,dark)).join('')+
    box(150,242,31,106,29,9,red,'#7c2829',coral)+face(150,271,40,1,label(53,8,8,ivory,'BUS STOP'))+
    use('person1',165,270)+use('person0',186,263)+use('person3',193,276)+use('person4',228,281)+
    use('bike',125,281)+use('lamp',264,278)+use('tree0',276,193)
}

function residential(index) {
  const first=index%5, second=(first+2)%5
  const shops=[['DAIRY','BAKERY'],['FRESH','KIRANA'],['SODA','BOOKS'],['TAILOR','ARTS'],['CAFE','HOTEL']]
  const [a,b]=shops[first]
  return highrise(86,81,86,98,2,paints[first])+
    highrise(171,88,85,107,2+index%2,paints[second])+
    use('tree1',81,189,0,.88)+use('palm',274,147,0,.85)+
    (index%2===0?shop(87,252,84,a,paints[second][1],paints[second][2],true):
      highrise(89,183,80,73,2,paints[second],a))+
    (index%3===0?highrise(172,197,87,66,2,paints[first],b):
      shop(172,252,86,b,paints[first][1],paints[first][2]))+
    use('tree'+(index%3),101,279,0,.76)+use('lamp',151,286)+use('person'+first,172,277)+
    use('person'+second,193,280)+use('person3',279,171)+use('tree1',274,236,0,.83)
}

export function city(night=false) {
  const blocks = {
    '-1,-1':busStop, '2,0':pump, '0,2':pitch, '3,1':busStop, '1,3':pump,
    '-1,0':station, '0,0':chaiBlock, '-1,1':snackBlock, '0,1':park,
    '1,1':park,'4,0':pitch,'4,3':busStop,'3,5':park,'5,6':pitch,'6,4':pump,
    '0,5':busStop,'1,6':park,'6,2':park,'2,6':pump,'5,1':busStop,'2,3':pitch
  }
  for(const [name,draw] of Object.entries({hospital,college,society,market,mall})){
    const [x,y]=gridPoint(places[name])
    blocks[[x-1,y-1]]=draw
  }
  // Symbols keep the repeated buildings compact even when zoomed out.
  let s=definitions()+'<defs>'+many(7,i=>def('res'+i,residential(i)))+'</defs>'
  for(let depth=-4;depth<=2*side;depth++) {
    for(let i=-2;i<=side;i++) {
      const j=depth-i
      if(j < -2 || j>side)continue
      const block=blocks[i+','+j]
      s+=block ? at(i*360,j*360,0,block(night)) : use('res'+((i+1+5*(j+1)+7)%7),i*360,j*360)
    }
  }
  return night?s:s.replaceAll('night-shop',ink)
}
