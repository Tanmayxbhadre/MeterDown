import {side} from '../game/roads.js'
import {evening} from './evening.js'
import {city} from './city.js'
const k=.8660254
export const project=(x,y)=>[(x-y)*k,(x+y)*.5]
const at=(x,y,body)=>`<g transform="translate(${x},${y})">${body}</g>`
const rect=(x,y,w,h,color,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
export const svg=(body,box)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box}">${body.replaceAll(' href=', ' xlink:href=')}</svg>`
export function roadSurface(){
  let p=''
  p+=`<defs><pattern id="paving" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#f2d6ac"/><path d="M0 18V0H18" stroke="#dbb996" fill="none" stroke-width="1"/></pattern>
    <pattern id="kerb" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="28" height="28" fill="#383f46"/><rect width="14" height="28" fill="#ffc553"/></pattern>
    <g id="island">
    ${rect(47,47,270,270,'#3e444d',25)}${rect(54,54,252,252,'url(#kerb)',17)}${rect(57,57,244,244,'#fff1ce',14)}${rect(59,59,240,240,'url(#paving)',14)}
    </g>
    <g id="span">
    <path d="M79 0H282" stroke="#f6e8ca" stroke-width="2.5" stroke-dasharray="17 13" opacity=".84"/>
    <path d="M80 -47H281 M80 47H281" stroke="#fad085" stroke-width="1.4" opacity=".85"/>
    <path d="M83 -44V-5 M277 5V44" stroke="#f2edd7" stroke-width="2.5" opacity=".85"/>
    ${Array.from({length:11},(_,i)=>[60,284].map(x=>rect(x,i*8-42,16,4.6,'#efe9d5',.6)).join('')).join('')}
    ${[106,250].map(x=>at(x,45,rect(-6,-2,12,4,'#353f49',1)+rect(-4,-1,1,2,'#939594')+rect(-1,-1,1,2,'#939594')+rect(2,-1,1,2,'#939594'))).join('')}
    <circle cx="193" cy="-25" r="6" fill="#4c555e" stroke="#848586" stroke-width="1"/>
    <path d="M190 -29v8m3 -9v10m3 -9v8" stroke="#797c7e"/>
    </g></defs>`
  let plane=rect(-850,-850,(side+4)*360,(side+4)*360,'#626975')
  for(let i=-2;i<=side;i++)for(let j=-2;j<=side;j++){
    plane+=at(i*360,j*360,'<use href="#island"/><use href="#span"/><use href="#span" transform="rotate(90)"/>')
  }
  return p+`<g transform="matrix(${k} .5 ${-k} .5 0 0)">${plane}</g>`
}
export function streets(night=false){
  const scene=roadSurface()+city(night)
  return night?evening(scene):scene
}

export const barrier=`<ellipse rx="30" ry="7" fill="#2e292f" opacity=".3"/>
<path d="M-20 -15V0M20 -15V0" stroke="#2c3943" stroke-width="4"/>
<rect x="-26" y="-19" width="52" height="12" rx="1" fill="#fff4d9"/>
<path d="M-23 -7l6 -12m6 12 6 -12m6 12 6 -12m6 12 6 -12" stroke="#fa5d28" stroke-width="6"/>
<circle cy="-30" r="14" fill="#ce3725" stroke="#fff" stroke-width="2"/><rect x="-9" y="-32" width="18" height="4" fill="white"/>`

// Background traffic sprite. Player and closure clearances are applied by the camera.
export function car(color){
  return `<ellipse rx="39" ry="14" cy="-1" fill="#202437" opacity=".25"/>
    <path d="M-36 -23l22 -12 50 29v10L14 17 -36 -12Z" fill="${color}"/>
    <g fill="#28313c" stroke="#21232c"><ellipse cx="-24" cy="-7" rx="6" ry="8"/><ellipse cx="4" cy="9" rx="6" ry="8"/></g>
    <path d="M-36 -23l22 -12 50 29L14 7Z" fill="#fff" opacity=".36"/>
    <path d="M-31 -20l7 -10 15 -9 23 13 10 12L5 -2Z" fill="#254459"/>
    <path d="M-24 -30l15 -9 23 13 -17 9Z" fill="${color}"/>
    <path d="M-2 -16l16 -9 7 10L6 -5Z" fill="#8bc2ce"/>
    <path d="M-13 -24v14" stroke="${color}" stroke-width="2"/>
    <path d="M16 10l6 -3M29 3l6 -3" stroke="#fff8c7" stroke-width="3"/>`
}

// A local baraat on the closed street. Staggered groups keep the barrier visible.
export function procession(){
  const group=Array.from({length:9},(_,i)=>{
    const x=(i<5?-62:30)+(i%5)*9,y=x*.56+(i%3)*7-10
    const dress=['#faba22','#eb426d','#08b8a2','#fc773b'][i%4]
    return at(x,y,`<ellipse rx="7" ry="3" opacity=".22"/>
      <g class="dancer" style="animation-delay:-${i*.19}s">
      <path d="M-2 0v-9M3 0v-9" stroke="#412536" stroke-width="3"/>
      <path d="M-4 -17h8l2 13h-12Z" fill="${dress}"/>
      <path d="M-3 -14l-5 -6m11 6 6 -6" stroke="#934628" stroke-width="3"/>
      <circle cy="-20" r="4" fill="#a75a33"/>
      <path d="M-5 -21q-1 -8 8 -5l3 3Z" fill="#ffdf42"/></g>`)
  }).join('')
  return `<path d="M-64 -36v-47l126 71v33" fill="none" stroke="#513f36" stroke-width="2"/>`+
  Array.from({length:13},(_,i)=>at(-60+i*9.8,-80+i*5.5,`<path d="M0 0l8 4 -5 6Z" fill="${['#ffad28','#fe4a71','#fff1ae'][i%3]}"/>`)).join('')+group
}
