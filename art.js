;(function (root) {
  'use strict'
  const { O, SCENE, distance } = root.Jiguang

  const canvas = document.querySelector('canvas'),
    c = canvas.getContext('2d')
  // 当前绘制目标：主画布或背景缓存。
  let g = c,
    seed = 4
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }

  // 每帧都要用的形状预先解析，避免重复构造 Path2D。
  const shapes = new Map()
  function shape(d) {
    let p = shapes.get(d)
    if (!p) shapes.set(d, (p = new Path2D(d)))
    return p
  }

  function box(x, y, w, h, color, r = 0) {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  function oval(x, y, w, h, color, a = 0) {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, 7)
    g.fill()
  }
  // d 为字符串时现场解析（用于只画一次的背景），为 Path2D 时直接使用。
  function path(d, color, line = 0) {
    const p = typeof d === 'string' ? new Path2D(d) : d
    if (line) {
      g.lineWidth = line
      g.strokeStyle = color
      g.stroke(p)
    } else {
      g.fillStyle = color
      g.fill(p)
    }
  }
  function grad(y, h, ...colors) {
    const v = g.createLinearGradient(0, y, 0, y + h)
    colors.forEach((a, i) => v.addColorStop(i / (colors.length - 1), a))
    return v
  }
  function radial(r, color) {
    const v = g.createRadialGradient(0, 0, 0, 0, 0, r)
    v.addColorStop(0, color)
    v.addColorStop(1, color.slice(0, 7) + '00')
    return v
  }
  // 精确的径向光晕，用于背景。
  function glow(x, y, r, color, sy = 1) {
    g.save()
    g.translate(x, y)
    g.scale(1, sy)
    box(-r, -r, r * 2, r * 2, radial(r, color))
    g.restore()
  }
  // 提灯的三层暖光：按当前分辨率预先叠好，每帧只贴一次，不再缩放。
  // screen 混合满足交换律和结合律，先叠再贴与逐层绘制结果相同。
  const LAMP_GLOWS = [
    [0, -26, 385, '#ff9231bb', 0.67],
    [0, -8, 193, '#ffab3cc9', 0.53],
    [0, -58, 124, '#ffa732ab', 1],
  ]
  const LAMP_BOX = { x: -385, y: -284, w: 770, h: 516 }
  let lampLight, lampScale
  function lampLayer(scale) {
    if (lampScale === scale) return lampLight
    lampScale = scale
    lampLight ??= document.createElement('canvas')
    lampLight.width = Math.ceil(LAMP_BOX.w * scale)
    lampLight.height = Math.ceil(LAMP_BOX.h * scale)
    const prev = g
    g = lampLight.getContext('2d')
    g.setTransform(scale, 0, 0, scale, -LAMP_BOX.x * scale, -LAMP_BOX.y * scale)
    g.globalCompositeOperation = 'screen'
    for (const args of LAMP_GLOWS) glow(...args)
    g = prev
    return lampLight
  }
  const STAR = shape('M0 -1Q.1 -.1 .75 0Q.1 .1 0 1Q-.1 .1 -.75 0Q-.1 -.1 0 -1')
  function star(x, y, r, col) {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    path(STAR, col)
    g.restore()
  }
  function plant(x, y, s) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    for (let i = 0; i < 15; i++) {
      let a = (rand() - 0.5) * 2.8,
        l = 40 + rand() * 60
      g.save()
      g.translate(0, -32)
      g.rotate(a)
      path(
        'M0 0Q-24 -35 0 -' + l + 'Q22 -29 0 0',
        ['#174052', '#23616a', '#356f77', '#142d44'][i % 4],
      )
      path('M0 0L0 -' + l * 0.86, '#8ac1b244', 1.5)
      g.restore()
    }
    path('M-31 -36L-23 0H23L31 -36Z', grad(-36, 36, '#815455', '#35263b'))
    box(-34, -42, 68, 11, '#99625b', 4)
    box(-32, -42, 64, 2, '#f2ae7c88')
    g.restore()
  }
  function books(x, y, n, s = 1) {
    g.save()
    g.translate(x, y)
    g.scale(s, s)
    for (let i = 0; i < n; i++) {
      let h = 30 + rand() * 27,
        w = 8 + rand() * 10
      box(
        0,
        -h,
        w,
        h,
        ['#835057', '#446478', '#af7756', '#354058', '#486b68'][i % 5],
        2,
      )
      box(1, 5 - h, w - 2, 2, '#ffc77f88')
      box(1, -7, w - 2, 1, '#ffc77f80')
      box(1, 2 - h, 2, h - 4, '#ffffff18')
      g.translate(w + 1, 0)
    }
    g.restore()
  }
  function frame(x, y, w, h) {
    box(x + 4, y + 7, w, h, '#060f2288', 2)
    box(x, y, w, h, '#76504a', 3)
    box(x + 4, y + 4, w - 8, h - 8, '#b48460')
    box(x + 6, y + 6, w - 12, h - 12, '#25253c')
    g.save()
    g.translate(x + w * 0.12, y + h * 0.12)
    g.scale(w * 0.0076, h * 0.0076)
    box(0, 0, 100, 100, grad(0, 100, '#46558a', '#efab8e'))
    oval(65, 32, 14, 14, '#f7d59e')
    path('M0 70L30 31L70 74L89 50L100 65V100H0Z', '#424361')
    path('M0 62Q50 95 100 68V100H0Z', '#212a46')
    g.restore()
  }

  // 背景缓存：只有昼夜、关卡或分辨率变化时才重画。
  const bg = document.createElement('canvas')
  let bgKey
  function room(day, n, scale) {
    const key = day + '|' + n + '|' + scale
    if (key === bgKey) return
    bgKey = key
    bg.width = Math.round(SCENE.w * scale)
    bg.height = Math.round(SCENE.h * scale)
    g = bg.getContext('2d')
    g.setTransform(scale, 0, 0, scale, 0, 0)
    seed = 13 + n
    box(0, 0, 1200, 620, grad(0, 300, '#131831', '#36456a', '#191f3b'))
    for (let x = 0; x < 1200; x += 32) {
      box(x, 0, 15, 300, '#090e201d')
      for (let y = 8; y < 280; y += 36) star(x + 7, y, 4, '#88abcb19')
    }
    box(0, 244, 1200, 50, '#191930')
    box(0, 244, 1200, 5, '#584359')
    for (let x = 0; x < 1200; x += 42) box(x, 253, 36, 34, '#28243a', 3)
    box(0, 286, 1200, 6, '#101326')
    box(0, 292, 1200, 340, grad(292, 330, '#302a41', '#504055', '#282238'))
    for (let y = 292; y < 620;) {
      let h = 30 + (y - 292) * 0.11
      box(0, y, 1200, 2, '#100f22aa')
      box(0, y + 2, 1200, 1, '#d8a28d46')
      for (let x = -rand() * 280; x < 1200;) {
        let w = 200 + rand() * 190
        box(x, y, w, h, rand() < 0.5 ? '#ffa67e09' : '#130d2422')
        path(
          'M' + x + ' ' + y + 'l' + (x - 600) * 0.04 + ' ' + h,
          '#140d20aa',
          2,
        )
        for (let i = 0; i < 22; i++)
          oval(
            x + rand() * w,
            y + rand() * h,
            rand() * 68,
            rand() * 1.4,
            rand() < 0.6 ? '#100a2429' : '#de907519',
          )
        x += w
      }
      y += h
    }
    // Arched dormer window
    let win = 'M124 228V87A117 117 0 0 1 358 87V228Z'
    path(win, '#10152c', 30)
    path(win, '#617393', 16)
    path(win, '#20253e', 10)
    g.save()
    g.clip(new Path2D(win))
    box(
      107,
      0,
      270,
      240,
      day
        ? grad(0, 220, '#64c5f6', '#ffebb8')
        : grad(0, 220, '#203976', '#589bd2', '#ebaebb'),
    )
    for (let i = 0; i < 75; i++)
      star(130 + rand() * 220, rand() * 164, rand() * 3, '#eeeeff')
    glow(257, 77, 76, '#fff7d599')
    oval(257, 77, 29, 29, '#fff7ce')
    for (let j = 0; j < 3; j++)
      for (let x = 110; x < 370; x += 25) {
        let y = 123 + rand() * 42 + j * 29
        box(x, y, 26, 110, ['#575d92', '#343f71', '#212847'][j])
        if (rand() < 0.6) path('M' + x + ' ' + y + 'l13 -18 13 18Z', '#27365f')
        for (let k = 0; k < 6; k++)
          box(
            x + 5 + (k % 2) * 10,
            y + 5 + Math.floor(k / 2) * 13,
            4,
            6,
            rand() > 0.5 ? '#ffd6a1' : '#14183866',
          )
      }
    for (let x of [193, 290]) {
      box(x, 0, 9, 233, '#1b2446')
      box(x, 0, 2, 233, '#9ab6cf')
    }
    box(120, 111, 240, 8, '#1d2643')
    g.restore()
    path(
      'M122 225L357 225L855 620H-100Z',
      grad(225, 395, '#84caff59', '#679bfe02'),
    )
    for (let x of [193, 290])
      path('M' + x + ' 226l' + (x - 240 + 104) + ' 175', '#29385b55', 12)
    box(98, 225, 290, 16, '#24233e', 4)
    box(98, 224, 290, 5, '#8891a5', 3)
    for (let flip of [false, true]) {
      g.save()
      if (flip) {
        g.translate(482, 0)
        g.scale(-1, 1)
      }
      path(
        'M46 0H177Q175 74 119 149Q157 228 148 296Q83 314 30 295Q24 209 78 149Q44 82 46 0',
        grad(0, 310, '#402e58', '#755078', '#30233f'),
      )
      for (let i = 0; i < 4; i++)
        path(
          'M' +
            (64 + i * 29) +
            ' 0Q' +
            (70 + i * 28) +
            ' 80 ' +
            (78 + i * 12) +
            ' 150Q' +
            (41 + i * 30) +
            ' 245 ' +
            (48 + i * 29) +
            ' 296',
          '#190f3059',
          14,
        )
      path('M68 147L122 155', '#d09a64', 7)
      oval(114, 166, 5, 10, '#efb96b')
      g.restore()
    }
    plant(161, 225, 0.53)
    books(283, 225, 3, 0.67)
    glow(239, 157, 347, '#679dff42')
    frame(466, 85, 109, 126)
    frame(595, 128, 64, 71)
    frame(607, 55, 46, 55)
    // Pendulum clock
    box(730, 93, 68, 115, '#211829', 28)
    box(742, 106, 44, 91, '#544052', 20)
    box(762, 114, 4, 60, '#c8996f')
    oval(764, 174, 11, 11, '#db9c62')
    oval(764, 90, 54, 54, '#2d1d31')
    oval(764, 90, 47, 47, '#97634b')
    oval(764, 90, 42, 42, '#ebc596')
    for (let i = 0; i < 12; i++)
      oval(
        764 + 35 * Math.sin(i * 0.524),
        90 + 35 * Math.cos(i * 0.524),
        2,
        2,
        '#503244',
      )
    path('M747 79L764 90L775 64', '#402039', 4)
    // Bookcase
    oval(1030, 304, 223, 34, '#0b102477')
    box(907, 51, 253, 260, '#241829', 6)
    box(921, 67, 225, 214, '#131327')
    books(927, 131, 9)
    plant(1104, 131, 0.48)
    books(1022, 204, 9)
    frame(944, 146, 55, 54)
    books(930, 276, 7)
    for (let i = 0; i < 3; i++)
      box(
        1052 + i * 4,
        260 - 13 * i,
        76,
        12,
        ['#855158', '#99745e', '#38556a'][i],
        3,
      )
    for (let y of [51, 131, 204, 276, 299]) {
      box(903, y, 261, 11, '#543344', 3)
      box(903, y, 261, 3, '#976459')
    }
    plant(1000, 51, 0.76)
    books(1052, 51, 6, 0.86)
    for (let x of [925, 951, 1164, 901])
      for (let i = 0; i < 11; i++)
        oval(
          x + Math.sin(i) * 7,
          35 + i * 10,
          6,
          12,
          i % 2 ? '#204752' : '#36605a',
          Math.sin(i),
        )
    // String lights
    path('M376 -8Q672 106 946 -12', '#161425', 3)
    for (let i = 1; i < 14; i++) {
      let t = i / 14,
        x = 376 + 590 * t - 20 * t * t,
        y = -8 + 228 * t - 232 * t * t
      box(x, y, 2, 13, '#201522')
      glow(x, y + 14, 31, '#ffc16390')
      oval(x, y + 14, 4, 6, '#ffe5a0')
    }
    plant(48, 357, 1.32)
    plant(1173, 344, 1.12)
    glow(600, 421, 580, '#7981d825', 0.55)
    // Foreground
    for (let i = 0; i < 2; i++) {
      g.save()
      if (i) {
        g.translate(1200, 0)
        g.scale(-1, 1)
      }
      path('M0 465L150 527L108 620H0Z', '#100f20')
      path('M0 457L156 520L106 620H0Z', '#362739')
      path('M0 459L155 522', '#80505a', 4)
      g.translate(23, 526)
      g.rotate(0.36)
      for (let j = 0; j < 3; j++) {
        box(0, -j * 18, 104, 18, '#644053', 3)
        box(3, 3 - j * 18, 95, 12, '#bb886b', 2)
      }
      g.restore()
    }
    plant(10, 610, 1.4)
    plant(1190, 612, 1.56)
    let v = g.createRadialGradient(600, 320, 220, 600, 320, 668)
    v.addColorStop(0, '#060a1a00')
    v.addColorStop(1, '#02071bd9')
    box(0, 0, 1200, 620, v)
    if (day) {
      g.globalCompositeOperation = 'screen'
      glow(240, 165, 790, '#ffe2a6e0')
      box(0, 0, 1200, 620, '#ffda9055')
      g.globalCompositeOperation = 'source-over'
    }
    g = c
  }
  function background() {
    g.drawImage(bg, 0, 0, SCENE.w, SCENE.h)
  }

  // 夜间灯光与漂浮的灰尘。
  function lights(p, fire, fireRadius, t, scale) {
    g.globalCompositeOperation = 'screen'
    // 对齐到设备像素，贴图时不做插值。
    const snap = (v) => Math.round(v * scale) / scale
    g.drawImage(
      lampLayer(scale),
      snap(p.x + LAMP_BOX.x),
      snap(p.y + LAMP_BOX.y),
      lampLight.width / scale,
      lampLight.height / scale,
    )
    if (fire) glow(fire.x, fire.y, fireRadius * 1.7, '#ff3838cd')
    g.globalCompositeOperation = 'source-over'
    // 所有灰尘同色，合并为一条路径一次填充。
    g.fillStyle = '#ffe7a577'
    g.beginPath()
    for (let i = 0; i < 63; i++) {
      const x = (i * 379 + t * 5) % 1200,
        y = (i * 91 + Math.sin(t + i) * 8) % 610
      g.moveTo(x + 1.4, y)
      g.ellipse(x, y, 1.4, 1.4, 0, 0, 7)
    }
    g.fill()
  }

  const LANTERN = {
    bail: shape('M-17 -68C-29 -115 29 -115 17 -68'),
    cap: shape('M-29 -56L-14 -72H14L29 -56Z'),
  }
  let metal
  function lantern(p, t, red, selected) {
    let { x, y } = p
    g.save()
    g.translate(x, y)
    oval(0, 2, 48, 11, '#160c2277')
    if (selected) {
      g.setLineDash([6, 6])
      g.lineWidth = 2
      g.strokeStyle = red ? '#ff9988' : '#ffe7a5'
      g.beginPath()
      g.ellipse(0, 0, 52, 17, 0, 0, 7)
      g.stroke()
      g.setLineDash([])
    }
    g.scale(red ? 0.79 : 1, red ? 0.79 : 1)
    // 渐变以灯为局部坐标，可复用。
    metal ??= grad(
      -80,
      80,
      '#583135',
      '#c37834',
      '#402633',
      '#aa622b',
      '#261827',
    )
    path(LANTERN.bail, '#322033', 5)
    path(LANTERN.bail, '#fdb058', 2)
    box(-22, -60, 44, 50, red ? '#ff6b51' : '#ffcf59', 12)
    glow(0, -35, 78, red ? '#ff5030cf' : '#ffb32edb')
    oval(0, -32, 13, 20 + Math.sin(t * 4), '#fff8bd')
    for (let a of [-1, 1]) {
      box(19 * a - 3, -59, 6, 49, metal, 2)
      box(20 * a, -58, 1, 43, '#ffb44b')
    }
    path(LANTERN.cap, metal)
    box(-12, -77, 24, 7, '#643335', 3)
    box(-28, -59, 56, 5, '#442230', 2)
    box(-25, -16, 50, 10, metal, 3)
    box(-29, -8, 58, 12, metal, 4)
    box(-25, -10, 50, 2, '#ffd17b')
    glow(0, -34, 44, '#fff67d88')
    g.restore()
  }

  const STOOL_LEGS = [-1, 1].map((a) => [
    shape('M' + a * 24 + ' -40l' + a * 6 + ' 42'),
    shape('M' + (a * 24 - 4) + ' -40l' + a * 6 + ' 41'),
  ])
  let stoolTop
  function stool() {
    g.save()
    g.translate(O.x, O.y)
    oval(0, 3, 54, 16, '#0b081c88')
    for (const [dark, light] of STOOL_LEGS) {
      path(dark, '#301a24', 13)
      path(light, '#995533', 4)
    }
    box(-44, -51, 88, 13, '#562f2b')
    oval(0, -38, 44, 16, '#49232a')
    oval(0, -50, 45, 17, '#ffc375')
    stoolTop ??= grad(-67, 33, '#bc7044', '#804032')
    oval(1, -51, 43, 16, stoolTop)
    for (let i = 0; i < 5; i++)
      oval(-12 + i * 6, -60 + i * 5, 23, 1, '#f9ab5f66')
    g.restore()
  }

  const SHADOW = '#070818'
  const CAT = {
    body: shape(
      'M0 -10 Q67 -44 123 -26 Q160 -24 207 -40 L213 26 Q100 41 50 23 Z',
    ),
    spine: shape(
      'M170 -12 Q94 -53 69 -38 Q37 -19 20 -43 Q38 -13 73 -31 Q95 -41 154 1',
    ),
    tail: shape(
      'M-16 8Q-60 18 -71 -12Q-75 -36 -96 -21Q-76 -48 -60 -23Q-48 -5 -18 -10Z',
    ),
    fringe: shape('M-12 6L-13 21L5 10Z'),
    ears: shape(
      'M-35 2L-39 -38Q-38 -44 -31 -39L-12 -25Q0 -28 13 -24L33 -41Q39 -45 38 -34L36 4Z',
    ),
  }
  function cat(s, t, size) {
    let a = s.points.at(-2),
      e = s.end,
      sign = e.x < a.x ? -1 : 1
    g.save()
    g.globalAlpha = s.danger ? 0.36 : 1
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(O.x, O.y)
    for (let p of s.points.slice(1)) g.lineTo(p.x, p.y)
    g.lineWidth = s.width * 2
    g.strokeStyle = SHADOW
    g.stroke()
    if (s.points.length === 2) {
      let d = distance(e, O)
      g.save()
      g.translate(O.x, O.y)
      g.rotate(Math.atan2(e.y - O.y, e.x - O.x))
      g.scale(d / 220, s.width / 26)
      path(CAT.body, SHADOW)
      path(CAT.spine, SHADOW)
      g.restore()
    }
    g.translate(e.x, e.y)
    g.scale(sign * (1 + size * 0.08), 1 + size * 0.08)
    g.translate(0, Math.sin(t * 2) * 2)
    path(CAT.tail, SHADOW)
    oval(-14, -3, 51, 29, SHADOW)
    for (let i = 0; i < 6; i++) {
      g.save()
      g.translate(-49 + i * 13, 8)
      g.rotate(Math.sin(t * 3 + i) * 0.2)
      path(CAT.fringe, SHADOW)
      g.restore()
    }
    g.translate(4, -24)
    path(CAT.ears, SHADOW)
    oval(1, 0, 39, 31, SHADOW)
    if (s.ok)
      for (let i = 0; i < 5; i++)
        star(-32 + 16 * i, -45 + 4 * Math.sin(t * 4 + i), 6, '#ffe6a6')
    for (let x of [-11, 15]) {
      glow(x, -1, 13, '#ffda733b')
      oval(x, -1, 5.4, s.ok ? 2 : Math.sin(t * 1.6) > 0.986 ? 1 : 9, '#ffeb9c')
    }
    if (s.danger) star(1, -48, 13, '#ff7254')
    g.restore()
  }

  const PAW = shape('M6 16Q12 6 18 16Q22 23 13 20Q12 19 10 20Q2 22 6 16')
  function target(L, s, t) {
    g.save()
    g.translate(L.x, L.y)
    let col = '#96ffe0'
    glow(0, 0, 91, '#4dfed958', 0.72)
    g.strokeStyle = col
    g.lineWidth = 2.5
    g.setLineDash([8, 7])
    g.lineDashOffset = -t * 10
    g.beginPath()
    g.ellipse(0, 0, 62, 34, 0, 0, 7)
    g.stroke()
    if (!s.hit) {
      // 爪印未命中时，星点也沿用爪印的缩放（与原版效果一致）。
      g.scale(1.75, 1.65)
      g.translate(-12, -13)
      path(PAW, col)
      for (let [x, y] of [
        [5, 10],
        [10, 6],
        [16, 6.5],
        [20, 11],
      ])
        oval(x, y, 2.2, 3, col)
    }
    for (let i = 0; i < 5; i++)
      star(
        34 * Math.cos(i * 2.5),
        -22 - i * 3,
        3 + Math.sin(t * 2 + i) * 2,
        col,
      )
    g.restore()
  }
  function obstacles(L) {
    if (L.gate) {
      let [x, y, r] = L.gate
      for (let [a, b] of [
        [286, y - r],
        [y + r, 560],
      ]) {
        box(x - 10, a, 20, b - a, '#171329', 4)
        box(x - 8, a, 5, b - a, '#a17556')
        box(x - 11, a === 286 ? b - 5 : a, 22, 5, '#ffdf94', 2)
      }
    }
    if (L.mirror) {
      let x = L.mirror
      box(x - 10, 286, 20, 274, '#273e62', 10)
      box(x - 4, 286, 8, 274, '#89dfff', 4)
      for (let y = 305; y < 550; y += 40) star(x, y, 7, 'white')
    }
  }
  function dangerZone(fire, r) {
    oval(fire.x, fire.y, r, r, '#ff59472e')
  }
  // 引导标记：虚线椭圆 + 星标。
  function marker(spot, color) {
    g.save()
    g.strokeStyle = color
    g.lineWidth = 3
    g.setLineDash([5, 4])
    g.beginPath()
    g.ellipse(spot.x, spot.y, 33, 13, 0, 0, 7)
    g.stroke()
    g.restore()
    star(spot.x, spot.y, 9, color)
  }
  const BUBBLE_ARROW = shape('M-9 0l9 10 9 -10')
  function bubble(x, y, text) {
    box(x - 67, y - 19, 134, 37, '#211b29ed', 18)
    g.save()
    g.translate(x, y + 16)
    path(BUBBLE_ARROW, '#211b29')
    g.restore()
    g.fillStyle = '#ffda91'
    g.font = 'bold 16px system-ui'
    g.textAlign = 'center'
    g.fillText(text, x, y + 5)
  }
  function progressRing(x, y, ready) {
    g.beginPath()
    g.arc(x, y, 53, -Math.PI / 2, -Math.PI / 2 + ready * 7)
    g.lineWidth = 4
    g.strokeStyle = '#aaffde'
    g.stroke()
  }

  root.Jiguang.art = {
    canvas,
    c,
    room,
    background,
    lights,
    lantern,
    stool,
    cat,
    target,
    obstacles,
    dangerZone,
    marker,
    bubble,
    progressRing,
  }
})(globalThis)
