;(function (root) {
  'use strict'
  const J = root.Jiguang
  const { levels, project, guide, radius, distance, normalizeSave } = J
  const { VIEWS, MOBILE_QUERY, LAMP_BOUNDS, MAX_SIZE, ENDINGS } = J
  const art = J.art,
    { canvas, c } = art

  const STORAGE_KEY = 'jiguang-v1'
  const BURN_TIME = 2.5 // 红烛连续照射多久后失败（秒）
  const HOLD_TIME = 0.9 // 对准后需保持多久（秒）
  const GRAB_RADIUS = 70 // 指针离灯多近可以抓取
  const GRAB_OFFSET = 35 // 抓取点位于灯座上方
  const KEY_STEP = 6
  const MAX_SCALE = 2 // 画布像素 / 场景单位的上限
  const SNAPSHOT_SCALE = 2
  const FINAL_FEED_SIZE = 3
  const NIGHTS = '一二三四五六七八'
  const FORMS = ['幼影', '小影', '暮影', '夜影', '满影']
  const STORIES = [
    '它把爪子搭在光里，第一次发出了呼噜声。',
    '它蜷成一颗小小的夜。窗外，有一盏灯熄了。',
    '门缝下，漏出隔壁人家的笑声。',
    '它在红光中颤抖。邻居说，今天的午后好短。',
    '它的尾巴上，沾着别人家的黄昏。',
    '镜子里的它，比昨天多了一双眼睛。',
    '窗外只剩最后一扇亮着的窗。',
  ]
  const [BIG_ENDING, SMALL_ENDING] = ENDINGS

  const $ = (q) => document.querySelector(q),
    icon = (id) => '<svg><use href="#' + id + '"/></svg>',
    dialog = $('dialog'),
    slider = $('input'),
    ui = {
      chap: $('#chap'),
      status: $('#status'),
      mission: $('#mission'),
      detail: $('#detail'),
      tip: $('#tip'),
      output: $('output'),
      day: $('#day'),
      hint: $('#hint'),
      audio: $('#audio'),
      content: $('#content'),
    }

  // ---------- 存档 ----------
  let data
  try {
    data = normalizeSave(JSON.parse(localStorage.getItem(STORAGE_KEY)))
  } catch {
    data = normalizeSave(null)
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {}
  }

  // ---------- 状态 ----------
  let L, // 当前关卡
    p, // 提灯位置
    fire, // 红烛位置
    size, // 体型（成长次数）
    day, // 白昼暂停
    drag, // 正在拖动：{ id, x, y }
    selected, // 键盘控制的对象
    tip, // 0 无提示，1 文字提示，2 显示标记
    ready, // 对准累计时间
    heat, // 被红烛照射累计时间
    won,
    guideSpot,
    modalKind,
    lastFrame,
    last = 0,
    ac
  let view = VIEWS.desktop,
    scale = MAX_SCALE

  // ---------- 音效 ----------
  function play(note) {
    if (!data.sound || !window.AudioContext) return
    ac ??= new AudioContext()
    if (ac.state === 'suspended') ac.resume()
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

  // ---------- 对话框 ----------
  function modal(kind, title, body, items) {
    modalKind = kind
    ui.content.innerHTML = '<h2 id="dialogTitle">' + title + '</h2>' + body
    for (const [label, fn, primary, disabled] of items) {
      const b = document.createElement('button')
      b.textContent = label
      b.disabled = !!disabled
      if (primary) b.className = 'primary'
      b.onclick = () => {
        dialog.close()
        play(440)
        fn?.()
      }
      ui.content.append(b)
    }
    dialog.showModal()
  }
  dialog.oncancel = () => {
    if (won || modalKind === 'burn') start()
  }

  // ---------- 文本更新：只在内容变化时写入 DOM ----------
  const shown = new Map()
  function setText(el, text) {
    if (shown.get(el) === text) return
    shown.set(el, text)
    el.textContent = text
  }

  // ---------- 关卡 ----------
  function start(n = data.index) {
    data.index = n
    L = levels[n]
    size = data.sizes[n] ?? 0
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
    ui.chap.innerHTML =
      '<span>第' + NIGHTS[n] + '夜</span>' + L.name + icon('down')
    ui.status.innerHTML =
      icon('moon') +
      '影兽 · ' +
      FORMS[size] +
      Array.from(
        { length: MAX_SIZE },
        (_, i) => '<i class="' + (i < size ? 'on' : '') + '"></i>',
      ).join('')
    ui.mission.textContent = L.mirror
      ? '让影子经蓝镜折回爪印'
      : L.gate
        ? '穿过窄缝，抵达爪印'
        : L.max
          ? '缩短影子，蜷进爪印'
          : '让影兽抵达爪印'
    update()
  }
  // 找不到参考解时，提示按钮只在“文字提示”和“收起”之间切换。
  function maxTip() {
    return guideSpot ? 2 : 1
  }
  function update() {
    art.room(day, data.index, scale)
    ui.day.innerHTML = icon(day ? 'moon' : 'sun') + (day ? '入夜' : '白昼')
    slider.disabled = day
    ui.hint.innerHTML =
      icon('bulb') + (tip === maxTip() ? '收起' : tip ? '标记' : '提示')
  }

  function finish() {
    won = true
    play(659)
    setTimeout(() => play(988), 175)
    const i = data.index
    data.cleared = Math.max(data.cleared, i + 1)
    save()
    if (i === levels.length - 1) {
      const end = (big) => {
        const title = big ? BIG_ENDING : SMALL_ENDING
        if (!data.endings.includes(title)) data.endings.push(title)
        save()
        modal(
          'win',
          title,
          '<p>' +
            (big
              ? '它吞下最后一束光，整间阁楼变成一只呼吸的黑猫。窗外的人再也想不起白天。'
              : '你把提灯留在窗台。天亮时，影兽缩回你的掌心，楼下又传来开窗的声音。') +
            '</p><p>已收集结局 ' +
            data.endings.length +
            ' / ' +
            ENDINGS.length +
            '</p>',
          [
            ['重温第一夜', () => start(0), true],
            ['再选一次', finish],
          ],
        )
      }
      modal('win', '最后一盏灯', '<p>窗外已经泛白。它望着你手中的光。</p>', [
        ['留下灯，等天亮', () => end(false), true],
        [
          size < FINAL_FEED_SIZE
            ? '吞下房间 · 需成长 ' + FINAL_FEED_SIZE + ' 次'
            : '喂它最后一束光',
          () => end(true),
          false,
          size < FINAL_FEED_SIZE,
        ],
      ])
      return
    }
    function next(feed) {
      data.sizes[i + 1] = Math.min(MAX_SIZE, size + feed)
      start(i + 1)
    }
    modal(
      'win',
      '第' + NIGHTS[i] + '夜 · 留影',
      '<p>' +
        STORIES[i] +
        '</p><p>成长 ' +
        size +
        ' / ' +
        MAX_SIZE +
        '　喂光会延长影子，也会扩大红烛的灼伤范围。成长 ' +
        FINAL_FEED_SIZE +
        ' 次可开启另一种结局。</p>',
      [
        [
          size === MAX_SIZE ? '已长大' : '喂一口光 · 进入下一夜',
          () => next(1),
          true,
          size === MAX_SIZE,
        ],
        ['保留体型 · 进入下一夜', () => next(0)],
        ['保存剪影 PNG', snapshot],
      ],
    )
  }

  function burn() {
    drag = null
    heat = 0
    play(156)
    modal(
      'burn',
      '影兽躲起来了',
      '<p>红烛照到了它。先把红烛拖到远离影子的地方，再移动提灯。</p>',
      [['重试本夜', () => start(), true]],
    )
  }

  // ---------- 分辨率 ----------
  // 按实际显示尺寸和 devicePixelRatio 决定画布像素，上限为 2 倍场景单位。
  function resize() {
    view = matchMedia(MOBILE_QUERY).matches ? VIEWS.mobile : VIEWS.desktop
    const css = canvas.getBoundingClientRect().width || view.w
    const want = (css * (devicePixelRatio || 1)) / view.w
    // 以 0.25 为步长，避免窗口拖动时反复重建背景。
    scale = Math.min(MAX_SCALE, Math.max(1, Math.ceil(want * 4) / 4))
    setCanvasSize(scale)
    if (L) art.room(day, data.index, scale)
    if (lastFrame && dialog.open) render(lastFrame)
  }
  function setCanvasSize(k) {
    const w = Math.round(view.w * k),
      h = Math.round(view.h * k)
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
  }
  new ResizeObserver(resize).observe(canvas)
  addEventListener('resize', resize)

  function snapshot() {
    // 导出图片固定使用 2 倍分辨率，与屏幕分辨率无关。
    const k = scale
    scale = SNAPSHOT_SCALE
    setCanvasSize(scale)
    art.room(day, data.index, scale)
    render(lastFrame)
    const a = document.createElement('a')
    a.download = '借光-' + L.name + '.png'
    a.href = canvas.toDataURL()
    a.click()
    scale = k
    setCanvasSize(scale)
    art.room(day, data.index, scale)
    render(lastFrame)
    modalKind = 'win'
    dialog.showModal()
  }

  // ---------- 输入 ----------
  function pointer(e) {
    const b = canvas.getBoundingClientRect()
    return {
      x: view.x + ((e.clientX - b.left) * view.w) / b.width,
      y: view.y + ((e.clientY - b.top) * view.h) / b.height,
    }
  }
  const B = LAMP_BOUNDS
  function move(a, x, y) {
    a.x = Math.min(B.maxX, Math.max(B.minX, x))
    a.y = Math.min(B.maxY, Math.max(B.minY, y))
  }
  const grabDistance = (q, a) => distance(q, { x: a.x, y: a.y - GRAB_OFFSET })

  canvas.onpointerdown = (e) => {
    if (day || drag || won) return
    play(330)
    const q = pointer(e)
    const a = fire && grabDistance(q, fire) < grabDistance(q, p) ? fire : p
    if (grabDistance(q, a) > GRAB_RADIUS) return
    canvas.setPointerCapture(e.pointerId)
    selected = a
    drag = { id: e.pointerId, x: q.x - a.x, y: q.y - a.y }
  }
  canvas.onpointermove = (e) => {
    const q = pointer(e)
    if (drag?.id === e.pointerId) move(selected, q.x - drag.x, q.y - drag.y)
    canvas.style.cursor = day
      ? 'default'
      : drag
        ? 'grabbing'
        : [p, fire].some((a) => a && grabDistance(q, a) < GRAB_RADIUS)
          ? 'grab'
          : 'default'
  }
  canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  addEventListener('keydown', (e) => {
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
    const dir = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key]
    if (dir) {
      e.preventDefault()
      move(
        selected,
        selected.x + dir[0] * KEY_STEP,
        selected.y + dir[1] * KEY_STEP,
      )
    }
  })

  // ---------- 按钮 ----------
  $('#goal').innerHTML = icon('paw')
  $('#resetBtn').innerHTML = icon('reset')
  $('#resetBtn').onclick = () => {
    play(330)
    start()
  }
  ui.day.onclick = () => {
    day = !day
    drag = null
    ready = heat = 0
    play(day ? 660 : 392)
    update()
  }
  ui.hint.onclick = () => {
    tip = (tip + 1) % (maxTip() + 1)
    play(523)
    update()
  }
  function renderAudio() {
    ui.audio.innerHTML = icon(data.sound ? 'sound' : 'mute')
    ui.audio.setAttribute('aria-pressed', String(data.sound))
  }
  renderAudio()
  ui.audio.onclick = () => {
    data.sound = !data.sound
    renderAudio()
    save()
    play(523)
  }
  $('#helpBtn').innerHTML = icon('help')
  $('#helpBtn').onclick = () =>
    modal(
      'help',
      '借光 · 玩法',
      '<p>拖动金色提灯，影兽会从木凳向反方向伸展。离得越远，影子越长。调低灯高，影子会变细、变长。</p><p>让影兽的头对准薄荷绿爪印，松开并停留片刻。白昼可暂停并查看房间。方向键也能移灯，空格切换灯与红烛。</p><p>红烛会灼伤影子，及时把它拖开。喂光能让影兽长得更远，也会让它更怕红烛。点击顶部夜名可选关。</p>',
      [['知道了', null, true]],
    )
  ui.chap.onclick = () =>
    modal(
      'levels',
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

  // ---------- 主循环 ----------
  function tick(ms) {
    requestAnimationFrame(tick)
    const dt = Math.min(0.05, (ms - last) / 1000)
    last = ms
    if (dialog.open || dt < 0.001 || document.hidden) return
    const t = ms / 1000,
      h = +slider.value
    const s = project(L, p, h, size, fire)
    if (!day) {
      heat = s.danger ? heat + dt : 0
      ready = s.ok && !drag ? ready + dt : 0
      if (heat > BURN_TIME) return burn()
    }
    lastFrame = { s, t }
    render(lastFrame)
    hud(s, h)
    if (ready > HOLD_TIME && !won) finish()
  }

  function render({ s, t }) {
    c.setTransform(scale, 0, 0, scale, -view.x * scale, -view.y * scale)
    art.background()
    if (!day) art.lights(p, fire, radius(size), t, scale)
    art.target(L, s, t)
    art.obstacles(L)
    if (!day) art.cat(s, t, size)
    art.stool()
    if (fire) {
      art.dangerZone(fire, radius(size))
      art.lantern(fire, t, true, selected === fire)
    }
    art.lantern(p, t, false, p === selected)
    // 第一夜未动灯时提示拖动。
    if (
      !day &&
      !drag &&
      !data.index &&
      p.x === L.lamp[0] &&
      p.y === L.lamp[1] &&
      !s.ok
    )
      art.bubble(p.x, p.y - 133 + Math.sin(t * 2) * 3, '↔   拖动提灯')
    if (tip === 2 && guideSpot) {
      art.marker(guideSpot.p, '#ffe099')
      if (guideSpot.fire) art.marker(guideSpot.fire, '#ff9383')
    }
    if (ready > 0) art.progressRing(L.x, L.y, ready)
  }

  function hud(s, h) {
    setText(ui.output, String(h))
    const msg = heat
      ? '快移开红烛！ ' + (BURN_TIME - heat).toFixed(1) + ' 秒'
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
    if (ui.tip.hidden !== !msg) ui.tip.hidden = !msg
    setText(ui.tip, msg)
    setText(
      ui.detail,
      day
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
                : '拖动提灯，让影兽的头对准绿色爪印',
    )
  }

  // 测试用的只读入口（smoke.cjs）。
  J.debug = {
    get p() {
      return p
    },
    get fire() {
      return fire
    },
    get data() {
      return data
    },
    get scale() {
      return scale
    },
  }

  resize()
  start()
  requestAnimationFrame(tick)
})(globalThis)
