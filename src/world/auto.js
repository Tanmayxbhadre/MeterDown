// The local X axis points at the front tyre. Paint the far shell, cabin, near
// shell and canopy in that order, so the open doors work from either side.
export function auto(angle, spin = 0) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const forward = c + s, lateral = c - s, side = lateral >= 0 ? 1 : -1
  const fmt = n => Math.round(n * 100) / 100
  const project = ([x, y, z]) => [fmt(.8660254 * (lateral * x - forward * y)), fmt(.5 * (forward * x + lateral * y) - z)]
  const p = (...point) => project(point).join(',')
  let svg = ''
  const shape = (color, points, stroke = color, width = .16) => {
    svg += '<path d="M' + points.map(project).join('L') + 'Z" fill="' + color +
      '" stroke="' + stroke + '" stroke-width="' + width + '"/>'
  }
  const pipe = (color, width, ...points) => {
    svg += '<path d="M' + points.map(project).join('L') + '" stroke="' + color +
      '" fill="none" stroke-width="' + width + '"/>'
  }
  const oval = (color, point, rx, ry = rx) => {
    const [x, y] = project(point)
    svg += '<ellipse fill="' + color + '" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"/>'
  }
  const ink = '#111b24', black = '#202932', blue = '#374652', silver = '#c9ddd6'
  const yellow = '#ffbe13', lemon = '#ffe778', orange = '#e18910', glass = '#285362'
  // A ring traces each profile clockwise from the rear right corner.
  const ring = (x0, x1, w, cut, z) => [[x0,-w+cut,z],[x0+cut,-w,z],[x1-cut,-w,z],
    [x1,-w+cut,z],[x1,w-cut,z],[x1-cut,w,z],[x0+cut,w,z],[x0,w-cut,z]]
  const fillBand = (lo, hi, light, mid, dark) => {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      const dx = lo[j][0] - lo[i][0], dy = lo[j][1] - lo[i][1]
      if (forward * dy - lateral * dx <= .001) continue
      const normal = (lateral * dy + forward * dx) / Math.hypot(dx,dy)
      shape(normal < -.35 ? light : normal > .35 ? dark : mid, [lo[i],lo[j],hi[j],hi[i]])
    }
  }

  // Sunlight falls across two soft penumbras and a tight contact shadow.
  for (const [offset, size, alpha] of [[9, 1.2, .13],[6, 1.09, .22],[1, .93, .38]]) {
    svg += '<g opacity="' + alpha + '" transform="translate(' + offset + ' 1) scale(' + size + ')">'
    shape('#331e28', ring(-35,34,20,10,0))
    svg += '</g>'
  }

  const wheel = (x, y) => {
    const far = y - side * 2.2, near = y + side * 2.2
    // Each tyre is an extruded circle, its hub rotates in the axle plane.
    const disc = (d, radius, color) => {
      svg += '<circle transform="matrix(' + fmt(.8660254*lateral) + ' ' + fmt(.5*forward) +
        ' 0 1 ' + p(x,d,6.65) + ')" r="' + radius + '" fill="' + color + '"/>'
    }
    // Bridge the two tangents of the projected circles, including the
    // edge-on view where each disc collapses to a single vertical line.
    const tangent = 6.65 / Math.hypot(1, forward)
    const edge = (dx, d) => [x+dx, d, 6.65-forward*dx]
    disc(far,6.65,ink)
    shape(ink,[edge(tangent,far),edge(-tangent,far),edge(-tangent,near),edge(tangent,near)])
    disc(near,6.65,'#10141e')
    disc(near,5.65,black)
    disc(near,4.35,ink)
    disc(near,3.7,'#91a5a5')
    disc(near,3.1,blue)
    disc(near,1.6,silver)
    for (let j = 0; j < 3; j++) {
      const phi = spin + j * 2.094395
      const hub = r => [x + r*Math.cos(phi), near, 6.65 - r*Math.sin(phi)]
      pipe('#c3d1ca', .65, hub(1.4), hub(3))
    }
  }
  wheel(-22,-17*side)
  wheel(28,0)
  const foot = ring(-34,25,18,5,6.6), sill = ring(-35,26,19,5,11)
  fillBand(foot,sill,black,ink,'#0d131d')
  shape('#3d3634',sill)
  // Front fork and steel mudguard.
  {
    pipe(blue, 3, [27,0,8], [24,0,18])
    const fender = [[21,10],[24,13.7],[30,14.5],[34,12.8],[36,9.3]]
    for (let j=1; j<fender.length; j++) {
      const [x,z] = fender[j-1], [u,v] = fender[j]
      shape(j < 3 ? '#5a6970' : black, [[x,-3,z],[x,3,z],[u,3,v],[u,-3,v]])
    }
    pipe(ink,1.6,...fender.map(([x,z]) => [x,3*side,z]))
    pipe(silver,.6,[29,3*side,14],[34,3*side,12.5],[35,3*side,10.5])
  }
  wheel(-22,17*side)

  // Passenger compartment and the folding step.
  const flank = (d, near) => {
    const at = (x,z,w=19) => [x,w*d,z]
    const panel = near ? (forward>0 ? blue : black) : ink
    shape(panel, [at(-30,11),at(-10,11),at(-10,22),at(-19,26),at(-30,26)])
    shape(near ? '#2d3840' : ink, [at(-30,25),at(-19,25),at(-16,40),at(-30,40)])
    shape('#131e29', [at(-27,28),at(-21,28),at(-19,37),at(-27,37)])
    pipe(near ? yellow : orange,1.65,at(-30,24),at(-16,24),at(-10,21))
    pipe(ink,2,at(-18,25),at(-16,40))
    pipe(silver,.72,at(-17.5,25),at(-15.5,40))
    pipe('#889ea0',1.55,at(-10,11),at(17,11))
    shape(blue,[at(-9,9),at(15,9),at(15,9,22),at(-9,9,22)])
    pipe(ink,1.7,at(-9,9,22),at(15,9,22))
    pipe(silver,.65,at(-9,9.5,22),at(15,9.5,22))
    if (near) {
      // The outer wheel arch leaves a crescent of daylight above the tyre.
      pipe(ink,2.25,at(-30,9,20),at(-27,14,20),at(-18,14,20),at(-14,9,20))
      pipe('#899697',.72,at(-30,9,20),at(-27,14,20),at(-18,14,20),at(-14,9,20))
      shape('#f29c16',[at(-15,15),at(-11.5,15),at(-11.5,17),at(-15,17)])
    }
  }
  const back = () => {
    const low=ring(-35,26,19,5,11), high=ring(-35,26,19,5,40)
    for(const i of [6,7,0]){
      const j=(i+1)%8
      if (-forward + (i===6 ? lateral : i===0 ? -lateral : 0) > .001)
        shape(i===7?black:blue,[low[i],low[j],high[j],high[i]])
    }
    if (forward >= -.001) return
    const rear = (y,z) => [-35,y,z]
    shape(ink,[rear(-12,28),rear(12,28),rear(12,37),rear(-12,37)],'#667577',.7)
    shape(glass,[rear(-11,29),rear(11,29),rear(11,36),rear(-11,36)])
    shape('#6896a0',[rear(-9,29),rear(-4,29),rear(3,36),rear(-2,36)])
    pipe(yellow,2.3,rear(-14,24),rear(14,24))
    pipe('#8ca2a0',1.5,rear(-15,9),rear(15,9))
    for (const d of [-1,1]) {
      pipe('#ef432b',3.4,rear(d*11.5,14),rear(d*11.5,18))
      pipe(lemon,2.8,rear(d*11.5,19),rear(d*11.5,19.6))
    }
    for (let j=0;j<3;j++) pipe(ink,1,rear(-6,17+j*1.8),rear(6,17+j*1.8))
    pipe(yellow,4,rear(-4,13),rear(4,13))
    pipe(ink,.8,rear(-3,13),rear(3,13))
  }
  const cab = near => {
    const base=ring(-35,26,19,8,11), dash=ring(-35,27,19,8,25), top=ring(-35,20,19,8,40)
    for (const i of [2,3,4]){
      const j=i+1
      const facing = i===3 ? forward : forward + (i===4?1:-1)*lateral
      if (facing <= .001) {
        if (!near) shape(ink, [base[i],base[j],dash[j],top[j],top[i],dash[i]])
        continue
      }
      if (!near) continue
      shape(i===3 ? black : blue,[base[i],base[j],dash[j],dash[i]])
      const lo=dash[i], ro=dash[j], hi=top[i], ri=top[j]
      shape(glass,[lo,ro,ri,hi],ink,1.3)
      const wind = (u,v) => lo.map((a,k) => a+(ro[k]-a)*u+(hi[k]-a)*v)
      shape('#467889',[wind(.05,.91),wind(.95,.91),wind(.95,.55),wind(.05,.42)])
      shape('#85b2b5',[wind(.07,.11),wind(.34,.11),wind(.66,.91),wind(.39,.91)])
      shape('#aacbc4',[wind(.43,.11),wind(.49,.11),wind(.81,.91),wind(.75,.91)])
      pipe(yellow,2.25,lo,ro)
      pipe(ink,1.3,lo,hi)
      pipe(ink,1.3,ro,ri)
      if(i===3) pipe('#122435',.9,wind(.42,.03),wind(.86,.53))
      else oval(orange,wind(.48,-.24),1.9,1.4)
    }
    if (!near || forward <= .001) return
    pipe('#829598',1.1,[26,-10,13],[26,10,13])
    pipe(yellow,2.8,[27,-4,22],[27,4,22])
    pipe(black,.5,[27,-3,22],[27,3,22])
    oval(ink,[27,0,17.4],5.3,4.3)
    oval('#afc0b7',[27.4,0,17.4],4.4,3.8)
    oval('#ffe196',[28,0,17.4],3.6,3.1)
    oval('#fffad9',[28,0,18],3.1,2.3)
  }
  const mirror = d => {
    pipe(ink,1,[18,18*d,25],[22,22*d,30],[22,22*d,33])
    oval(ink,[22,22*d,33],2.2,3)
    oval(forward < 0 ? '#a0c6c2' : '#586569',[22,22*d,33.5],1.5,2)
  }
  mirror(-side)
  flank(-side,false)
  cab(false)
  // Vinyl bench, partition rail and a khaki-clad driver.
  const bench = (x,w,z,h,color) => {
    const bottom=ring(x,x+10,w,1.5,z), cushion=ring(x,x+10,w,1.5,h)
    fillBand(bottom,cushion, color, color, ink)
    shape('#985644',cushion)
  }
  bench(-28,16,12,18,'#6b3f32')
  bench(-4,14,12,15,'#382d2c')
  pipe('#9fa69c',1.2,[-7,-18,26],[-7,18,26],[-7,18,11])
  pipe(ink,1.2,[-7,-18*side,11],[-7,-18*side,39])
  // Project a slight lean towards the open door. Ease through the middle
  // at head-on views to avoid flipping the driver from side to side.
  const lean = 13 * Math.max(-1, Math.min(1, lateral * 1.25))
  pipe(ink,1.4,[16,lean,11],[16,lean,22],[16,lean-5,22],[16,lean+5,22])
  const [dx,dy] = project([-1, lean, -4])
  svg += '<g transform="translate(' + dx + ' ' + dy + ')">'
  for (const d of [-side,side]) {
    const leg=[7,d*3,19]
    pipe('#765138',4.2,[2,d*3,18],leg,[12,d*3,15])
    pipe('#382a26',2,[12,d*3,15],[14,d*3,15])
  }
  pipe('#b47740',8,[2,0,20],[3,0,26])
  for (const d of [-side,side]) {
    pipe('#e8b368',4.2,[3,d*2,26],[5,d*5,24],[7,d*5,22])
    pipe('#bb673d',2.55,[7,d*5,22],[17,d*5,26])
    oval('#e49859',[17,d*5,26],1.4)
  }
  oval('#d4854e',[4,0,30.5],4.6,4.8)
  oval('#291e20',[3,0,33],4.8,3.4)
  oval('#291e20',[1,0,31],2.8,3.1)
  oval('#e5975a',[3,4*side,30.6],1.1,1.3)
  if (forward > -.15) {
    for (const d of [-side,side]) {
      if(d!==side && forward<.7)continue
      oval('#281d1e',[7.7,d*2.1,31.3],.55,.8)
      pipe('#3c2522',.95,[8,0,29.4],[7.6,2*d,29])
    }
  }
  svg += '</g>'
  flank(side,true)
  pipe(ink,1.85,[-7,18*side,11],[-7,18*side,40])
  pipe(silver,.6,[-7,18*side,12],[-7,18*side,39])
  shape(black,[[15,19*side,11],[19,19*side,11],[19,19*side,25],[16,19*side,25]])
  pipe(yellow,1.5,[16,19*side,25],[19,19*side,25])
  cab(true)
  back()
  mirror(side)

  const brim=ring(-36,22,20,6,39), hem=ring(-36,22,20,6,41)
  const crown=ring(-34,20,19,6,45.5), peak=ring(-30,16,15,5,48)
  fillBand(brim,hem,black,ink,ink)
  fillBand(hem,crown,yellow,'#f5a308',orange)
  fillBand(crown,peak,'#ffdf51',yellow,'#ffaf08')
  shape('#ffcf22',peak)
  pipe(lemon,.85,peak[6],peak[7],peak[0],peak[1])
  for (const x of [-18,5]){
    pipe('#f3ac11',.7,[x,19*side,45.5],[x,15*side,48],[x,-15*side,48])
    pipe('#ffdf64',.7,[x+.7,-15,48],[x+.7,15,48])
  }
  return '<g stroke-linecap="round" stroke-linejoin="round">' + svg + '</g>'
}
