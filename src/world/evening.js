// Bake twilight colours and practical lights into the scenery, once per theme change.
const palette={
  '#626975':'#282d49','#3e444d':'#161932','#f2d6ac':'#72637a','#dbb996':'#5a5067',
  '#efe9d5':'#9695a6','#ffc553':'#d78936','#383f46':'#171c32','#fad085':'#b97546',
  '#278581':'#146578','#65b7aa':'#36989b','#176761':'#164257','#50aa95':'#2b8588',
  '#d16b40':'#953f46','#f3ad66':'#cb7051','#de7844':'#c7503d','#ffc478':'#ed9566',
  '#ffce45':'#ffcb44','#395657':'#ffb94c','#457583':'#ffce86','#f07427':'#d05427',
  '#457981':'#ffa555','#78adb0':'#ffe7a1','#ffdb74':'#ffcb44','#54a59e':'#37a6a9'
}
function tone(hex){
  if(palette[hex])return palette[hex]
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16))
  const value=[r*.47+7,g*.45+11,b*.52+39]
  if(g>r*1.13)value[1]+=14
  if(r>g*1.5)value[0]+=56
  return '#'+value.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
}
const gradients=`<defs>
<radialGradient id="amber"><stop stop-color="#fffacd"/><stop offset=".12" stop-color="#ffcd61" stop-opacity=".83"/><stop offset=".45" stop-color="#ff8837" stop-opacity=".38"/><stop offset="1" stop-color="#ff7421" stop-opacity="0"/></radialGradient>
<radialGradient id="pool"><stop stop-color="#ffcb78" stop-opacity=".56"/><stop offset="1" stop-color="#ff7544" stop-opacity="0"/></radialGradient>
<linearGradient id="awning" x2="0" y2="1"><stop stop-color="#ff9e32"/><stop offset="1" stop-color="#ff6420" stop-opacity=".1"/></linearGradient>
<g id="bulb"><circle r="9" fill="url(#amber)"/><circle r="1.65" fill="#fff9c9"/></g>
</defs>`
export function evening(scene){
  const lamp=`<ellipse rx="72" ry="36" cx="18" cy="5" fill="url(#pool)"/>
    <path fill="url(#awning)" opacity=".24" d="M10 -47L-17 6Q13 21 52 7L20 -47Z"/>`
  return gradients+scene.replace(/#[a-f0-9]{6}\b/gi,tone)
    .replace('<g id="md-lamp">','<g id="md-lamp">'+lamp)
    .replace(/(<g id="md-lamp">[\s\S]*?)<\/g>/,'$1<circle cx="15" cy="-46" r="27" fill="url(#amber)"/><rect x="10" y="-47" width="10" height="2" fill="#fffcca"/></g>')
    .replace(/<text [^>]+>[^<]*/g,tag=>tag.replace(/fill="[^"]+"/,tag.endsWith('NAVA NAGAR')?'fill="#202339"':'fill="#fff3b9"'))
    .replace(/<circle cx="0" cy="0" r="12.5" [^>]*\/>/g,'<circle r="24" fill="url(#amber)"/><circle r="12.5" fill="#fff2bc"/>')
    .replaceAll('fill="night-shop"','fill="url(#awning)"')
}
export function festoon(x,y,width,count){
  let out=`<path d="M${x} ${y}q${width/2} 11 ${width} 0" fill="none" stroke="#262339" stroke-width=".9"/>`
  for(let i=0;i<=count;i++){
    const t=i/count
    out+=`<use href="#bulb" transform="translate(${x+t*width} ${y+1+22*t*(1-t)})"/>`
  }
  return out
}
