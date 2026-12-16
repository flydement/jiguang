const $ = (q) => document.querySelector(q),
  icon = (id) => '<svg><use href="#' + id + '"/></svg>',
  dialog = $('dialog'),
  slider = $('input')
let data = { index: 0, sizes: [0], cleared: 0, sound: true, endings: [] }
try {
  Object.assign(data, JSON.parse(localStorage.getItem('jiguang-v1')))
} catch {}
function save() {
  try {
    localStorage.setItem('jiguang-v1', JSON.stringify(data))
  } catch {}
}
let L,
  p,
  fire,
  size,
  day,
  drag,
  selected,
  tip,
  ready,
  heat,
  last = 0,
  ac,
  won,
  view,
  guideSpot
function play(note) {
  if (!data.sound || !window.AudioContext) return
  ac ??= new AudioContext()
  const osc = ac.createOscillator(),
    v = ac.createGain()
  osc.frequency.value = note
  osc.connect(v)
  v.connect(ac.destination)
  v.gain.setValueAtTime(0.055, ac.currentTime)
  v.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.7)
  osc.start()
  osc.stop(ac.currentTime + 0.75)
}
function modal(title, body, items) {
  $('#content').innerHTML = '<h2>' + title + '</h2>' + body
  for (let [label, fn, primary, disabled] of items) {
    let b = document.createElement('button')
    b.textContent = label
    b.disabled = !!disabled
    if (primary) b.className = 'primary'
    b.onclick = () => {
      dialog.close()
      play(440)
      fn?.()
    }
    $('#content').append(b)
  }
  dialog.showModal()
}
function start(n = data.index) {
  data.index = n
  L = levels[n]
  size = data.sizes[n]
  save()
  p = { x: L.lamp[0], y: L.lamp[1] }
  fire = L.fire && { x: L.fire[0], y: L.fire[1] }
  selected = p
  slider.value = L.h
  drag = null
  day = won = false
  tip = 0
  guideSpot = guide(L, size)
  ready = heat = 0
  $('#chap').innerHTML =
    '<span>第' + '一二三四五六七八'[n] + '夜</span>' + L.name + icon('down')
  $('#status').innerHTML =
    icon('moon') +
    '影兽 · ' +
    ['幼影', '小影', '暮影', '夜影', '满影'][size] +
    Array.from(
      { length: 4 },
      (_, i) => '<i class="' + (i < size ? 'on' : '') + '"></i>',
    ).join('')
  $('#mission').textContent = L.mirror
    ? '让影子经蓝镜折回爪印'
    : L.gate
      ? '穿过窄缝，抵达爪印'
      : L.max
        ? '缩短影子，蜷进爪印'
        : '让影兽抵达爪印'
  update()
}
function update() {
  room(day, data.index)
  $('#day').innerHTML = icon(day ? 'moon' : 'sun') + (day ? '入夜' : '白昼')
  slider.disabled = day
  $('#hint').innerHTML =
    icon('bulb') + (tip === 2 ? '收起' : tip ? '标记' : '提示')
}
$('#goal').innerHTML = icon('paw')
$('#resetBtn').innerHTML = icon('reset')
$('#resetBtn').onclick = () => {
  play(330)
  start()
}
$('#day').onclick = () => {
  day = !day
  drag = null
  ready = heat = 0
  play(day ? 660 : 392)
  update()
}
$('#hint').onclick = () => {
  tip = (tip + 1) % 3
  play(523)
  update()
}
$('#audio').innerHTML = icon(data.sound ? 'sound' : 'mute')
$('#audio').onclick = () => {
  data.sound = !data.sound
  $('#audio').innerHTML = icon(data.sound ? 'sound' : 'mute')
  save()
  play(523)
}
$('#helpBtn').innerHTML = icon('help')
$('#helpBtn').onclick = () =>
  modal(
    '借光 · 玩法',
    '<p>拖动金色提灯，影兽会从木凳向反方向伸展。离得越远，影子越长。调低灯高，影子会变细、变长。</p><p>让影兽的头对准薄荷绿爪印，松开并停留片刻。白昼可暂停并查看房间。方向键也能移灯，空格切换灯与红烛。</p><p>红烛会灼伤影子，及时把它拖开。喂光能让影兽长得更远，也会让它更怕红烛。点击顶部夜名可选关。</p>',
    [['知道了', null, true]],
  )
$('#chap').onclick = () =>
  modal(
    '八夜手记',
    '',
    levels
      .map((l, i) => [
        (i < data.cleared ? '✓  ' : i > data.cleared ? '未解锁  ' : '') +
          '0' +
          (i + 1) +
          '　' +
          l.name,
        () => start(i),
        i === data.index,
        i > data.cleared,
      ])
      .concat([['返回']]),
  )
function finish() {
  won = true
  play(659)
  setTimeout(() => play(988), 175)
  const i = data.index
  data.cleared = Math.max(data.cleared, i + 1)
  save()
  if (i === 7) {
    const end = (big) => {
      const title = big ? '永夜的拥抱' : '掌心的清晨'
      if (!data.endings.includes(title)) data.endings.push(title)
      save()
      modal(
        title,
        '<p>' +
          (big
            ? '它吞下最后一束光，整间阁楼变成一只呼吸的黑猫。窗外的人再也想不起白天。'
            : '你把提灯留在窗台。天亮时，影兽缩回你的掌心，楼下又传来开窗的声音。') +
          '</p><p>已收集结局 ' +
          data.endings.length +
          ' / 2</p>',
        [
          ['重温第一夜', () => start(0), true],
          ['再选一次', finish],
        ],
      )
    }
    modal('最后一盏灯', '<p>窗外已经泛白。它望着你手中的光。</p>', [
      ['留下灯，等天亮', () => end(false), true],
      [
        size < 3 ? '吞下房间 · 需成长 3 次' : '喂它最后一束光',
        () => end(true),
        false,
        size < 3,
      ],
    ])
    return
  }
  function next(feed) {
    data.sizes[i + 1] = Math.min(4, size + feed)
    start(i + 1)
  }
  modal(
    '第' + '一二三四五六七'[i] + '夜 · 留影',
    '<p>' +
      [
        '它把爪子搭在光里，第一次发出了呼噜声。',
        '它蜷成一颗小小的夜。窗外，有一盏灯熄了。',
        '门缝下，漏出隔壁人家的笑声。',
        '它在红光中颤抖。邻居说，今天的午后好短。',
        '它的尾巴上，沾着别人家的黄昏。',
        '镜子里的它，比昨天多了一双眼睛。',
        '窗外只剩最后一扇亮着的窗。',
      ][i] +
      '</p><p>成长 ' +
      size +
      ' / 4　喂光会延长影子，也会扩大红烛的灼伤范围。成长 3 次可开启另一种结局。</p>',
    [
      [
        size === 4 ? '已长大' : '喂一口光 · 进入下一夜',
        () => next(1),
        true,
        size === 4,
      ],
      ['保留体型 · 进入下一夜', () => next(0)],
      ['保存剪影 PNG', snapshot],
    ],
  )
}
function snapshot() {
  let a = document.createElement('a')
  a.download = '借光-' + L.name + '.png'
  a.href = canvas.toDataURL()
  a.click()
  dialog.showModal()
}
dialog.oncancel = () => {
  if (won || dialog.querySelector('h2').textContent === '影兽躲起来了') start()
}
function pointer(e) {
  const b = canvas.getBoundingClientRect()
  return {
    x: view.x + ((e.clientX - b.left) * view.w) / b.width,
    y: view.y + ((e.clientY - b.top) * view.h) / b.height,
  }
}
function move(a, x, y) {
  a.x = Math.min(996, Math.max(203, x))
  a.y = Math.min(537, Math.max(309, y))
}
canvas.onpointerdown = (e) => {
  if (day || drag || won) return
  play(330)
  let q = pointer(e),
    dist = (a) => distance(q, { x: a.x, y: a.y - 35 })
  let a = fire && dist(fire) < dist(p) ? fire : p
  if (dist(a) > 70) return
  canvas.setPointerCapture(e.pointerId)
  selected = a
  drag = { id: e.pointerId, x: q.x - a.x, y: q.y - a.y }
}
canvas.onpointermove = (e) => {
  let q = pointer(e)
  if (drag?.id === e.pointerId) move(selected, q.x - drag.x, q.y - drag.y)
  canvas.style.cursor = day
    ? 'default'
    : drag
      ? 'grabbing'
      : [p, fire].some((a) => a && distance(q, { x: a.x, y: a.y - 35 }) < 70)
        ? 'grab'
        : 'default'
}
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null
}
window.addEventListener('keydown', (e) => {
  if (
    day ||
    dialog.open ||
    e.target === slider ||
    e.target.tagName === 'BUTTON'
  )
    return
  if (e.key === ' ' && fire) {
    selected = selected === p ? fire : p
    e.preventDefault()
  }
  let dir = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  }[e.key]
  if (dir) {
    e.preventDefault()
    move(selected, selected.x + dir[0] * 6, selected.y + dir[1] * 6)
  }
})
function draw(ms) {
  requestAnimationFrame(draw)
  let dt = Math.min(0.05, (ms - last) / 1000)
  last = ms
  if (dialog.open || dt < 0.001 || document.hidden) return
  let t = ms / 1000,
    h = +slider.value
  let s = project(L, p, h, size, fire)
  if (!day) {
    heat = s.danger ? heat + dt : 0
    ready = s.ok && !drag ? ready + dt : 0
    if (heat > 2.5) {
      drag = null
      play(156)
      modal(
        '影兽躲起来了',
        '<p>红烛照到了它。先把红烛拖到远离影子的地方，再移动提灯。</p>',
        [['重试本夜', () => start(), true]],
      )
      heat = 0
      return
    }
  }
  let mobile = innerWidth <= 650
  view = mobile
    ? { x: 142, y: 0, w: 916, h: 620 }
    : { x: 0, y: 0, w: 1200, h: 620 }
  if (canvas.width !== view.w * 2) canvas.width = view.w * 2
  c.setTransform(2, 0, 0, 2, -view.x * 2, 0)
  c.drawImage(bg, 0, 0, 1200, 620)
  if (!day) {
    c.globalCompositeOperation = 'screen'
    glow(p.x, p.y - 26, 385, '#ff9231bb', 0.67)
    glow(p.x, p.y - 8, 193, '#ffab3cc9', 0.53)
    glow(p.x, p.y - 58, 124, '#ffa732ab')
    if (fire) glow(fire.x, fire.y, radius(size) * 1.7, '#ff3838cd')
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 63; i++) {
      let x = (i * 379 + t * 5) % 1200,
        y = (i * 91 + Math.sin(t + i) * 8) % 610
      oval(x, y, 1.4, 1.4, '#ffe7a577')
    }
  }
  target(L, s, t)
  obstacles(L)
  if (!day) cat(s, t, size)
  stool()
  if (fire) {
    oval(fire.x, fire.y, radius(size), radius(size), '#ff59472e')
    lantern(fire, t, true, selected === fire)
  }
  lantern(p, t, false, p === selected)
  if (!day && !drag && !data.index && p.x === 319 && p.y === 368 && !s.ok) {
    let x = p.x,
      y = p.y - 133 + Math.sin(t * 2) * 3
    box(x - 67, y - 19, 134, 37, '#211b29ed', 18)
    path('M310 ' + (y + 16) + 'l9 10 9 -10', '#211b29')
    c.fillStyle = '#ffda91'
    c.font = 'bold 16px system-ui'
    c.textAlign = 'center'
    c.fillText('↔   拖动提灯', x, y + 5)
  }
  if (tip === 2) {
    for (let [spot, color] of [
      [guideSpot.p, '#ffe099'],
      [guideSpot.fire, '#ff9383'],
    ]) {
      if (!spot) continue
      c.save()
      c.strokeStyle = color
      c.lineWidth = 3
      c.setLineDash([5, 4])
      c.beginPath()
      c.ellipse(spot.x, spot.y, 33, 13, 0, 0, 7)
      c.stroke()
      c.restore()
      star(spot.x, spot.y, 9, color)
    }
  }
  if (ready > 0) {
    c.beginPath()
    c.arc(L.x, L.y, 53, -Math.PI / 2, -Math.PI / 2 + ready * 7)
    c.lineWidth = 4
    c.strokeStyle = '#aaffde'
    c.stroke()
  }
  $('output').textContent = h
  let msg = heat
    ? '快移开红烛！ ' + (2.5 - heat).toFixed(1) + ' 秒'
    : tip === 2
      ? '灯高调到 ' + guideSpot.h + '，将灯座对准同色星标'
      : tip
        ? L.tip
        : day
          ? '白昼侦察中 · 入夜后移动灯光'
          : s.blocked
            ? '影子被挡住了，降低灯高或调整方向'
            : s.hit && L.mirror && !s.bounced
              ? '还需要让影子碰到蓝镜'
              : s.end.x < view.x + 20 ||
                  s.end.x > view.x + view.w - 20 ||
                  s.end.y < 60 ||
                  s.end.y > 595
                ? '影兽跑远了，升高灯或把灯移近木凳'
                : ''
  $('#tip').hidden = !msg
  $('#tip').textContent = msg
  $('#detail').textContent = day
    ? '预计影长 ' +
      Math.round(s.len) +
      ' · 影宽 ' +
      Math.round(s.width * 2) +
      (L.gate ? ' · 缝宽 ' + L.gate[2] * 2 : '')
    : s.ok
      ? '对准了，松开并停留片刻'
      : L.fire
        ? '拖开红烛，避开红光范围'
        : L.mirror
          ? '蓝镜会让影子沿相反的横向折回'
          : L.gate
            ? '调低灯高，让影子变细'
            : '拖动提灯，让影兽的头对准绿色爪印'
  if (ready > 0.9 && !won) finish()
}
start()
requestAnimationFrame(draw)
