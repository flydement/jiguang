;(function (root) {
  'use strict'

  // 场景使用固定的逻辑坐标（1200 × 620），与实际像素分辨率无关。
  const SCENE = { w: 1200, h: 620 }
  // 窄屏只显示房间中部。
  const VIEWS = {
    desktop: { x: 0, y: 0, w: 1200, h: 620 },
    mobile: { x: 142, y: 0, w: 916, h: 620 },
  }
  const MOBILE_QUERY = '(max-width: 650px)'
  // 灯座可移动范围；提示解取略小的范围，确保标记点可以拖到。
  const LAMP_BOUNDS = { minX: 203, maxX: 996, minY: 309, maxY: 537 }
  const GUIDE_BOUNDS = { minX: 210, maxX: 988, minY: 312, maxY: 530 }
  const LAMP_HEIGHT = { min: 30, max: 100 }
  const MAX_SIZE = 4
  const GROWTH_PER_SIZE = 0.065
  const TARGET_RADIUS = 32
  // 计算提示解时，红烛假定已被拖到右下角。
  const GUIDE_FIRE = { x: 920, y: 520 }
  const ENDINGS = ['永夜的拥抱', '掌心的清晨']

  // 木凳：投影原点。
  const O = { x: 574, y: 403 },
    distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

  const levels = [
    {
      name: '初次相遇',
      x: 909,
      y: 347,
      lamp: [319, 368],
      h: 68,
      tip: '把提灯往左下方拖，影兽就会向右上方伸展。',
    },
    {
      name: '蜷成一团',
      x: 731,
      y: 474,
      lamp: [289, 454],
      h: 54,
      max: 190,
      tip: '把灯移到木凳左上方，再升高灯芯，让影兽缩短。',
    },
    {
      name: '门缝里的风',
      x: 943,
      y: 457,
      lamp: [348, 413],
      h: 72,
      gate: [780, 433, 29],
      tip: '降低灯高到 40 左右，细长的影子才能穿过门缝。',
    },
    {
      name: '怕光的夜',
      x: 260,
      y: 354,
      lamp: [690, 309],
      h: 61,
      fire: [392, 379],
      tip: '先将红烛拖到右侧，再把提灯移到木凳右下方。',
    },
    {
      name: '穿针引线',
      x: 214,
      y: 486,
      lamp: [754, 429],
      h: 65,
      gate: [386, 446, 26],
      fire: [281, 470],
      tip: '移开红烛。把提灯降至 40 左右，往木凳右上方靠。',
    },
    {
      name: '镜中来客',
      x: 740,
      y: 512,
      lamp: [354, 431],
      h: 60,
      mirror: 861,
      tip: '把爪印想象在镜子右边同样远的位置。提灯往左上移动，降低灯高。',
    },
    {
      name: '折返的月光',
      x: 473,
      y: 510,
      lamp: [710, 309],
      h: 64,
      mirror: 289,
      fire: [312, 430],
      tip: '将红烛拖到右侧，再把提灯移到右上方，投出足够长的影子。',
    },
    {
      name: '天亮之前',
      x: 679,
      y: 328,
      lamp: [297, 369],
      h: 75,
      mirror: 899,
      gate: [664, 391, 27],
      fire: [826, 351],
      tip: '将红烛放在左侧。把灯高调到 38，向左下方拖灯，让影子穿缝后折回。',
    },
  ]

  function scaleFor(h, size) {
    return (40 / (h - 20)) * (1 + GROWTH_PER_SIZE * size)
  }

  function radius(size) {
    return 51 + size * 10
  }

  // 点到线段 ab 的最近距离。
  function segmentDistance(q, a, b) {
    const u = b.x - a.x,
      v = b.y - a.y
    const t = Math.max(
      0,
      Math.min(1, ((q.x - a.x) * u + (q.y - a.y) * v) / (u * u + v * v || 1)),
    )
    return distance(q, { x: a.x + t * u, y: a.y + t * v })
  }

  function project(L, p, h, size, fire) {
    const scale = scaleFor(h, size)
    let dx = (O.x - p.x) * scale,
      dy = (O.y - p.y) * scale
    const len = Math.hypot(dx, dy),
      width = 10 + h * 0.24 + size * 1.3
    let end = { x: O.x + dx, y: O.y + dy },
      points = [O],
      blocked = false,
      bounced = false
    const cross = (x) => ({ x, y: O.y + (dy * (x - O.x)) / dx })
    if (L.gate) {
      const [x, y, r] = L.gate
      if (
        (x - O.x) * (end.x - x) >= 0 &&
        Math.abs(cross(x).y - y) + width > r
      ) {
        end = cross(x)
        blocked = true
      }
    }
    if (L.mirror && (L.mirror - O.x) * (end.x - L.mirror) >= 0) {
      points.push(cross(L.mirror))
      end.x = L.mirror * 2 - end.x
      bounced = true
    }
    points.push(end)
    let danger = false
    if (fire)
      for (let i = 1; i < points.length && !danger; i++)
        danger =
          segmentDistance(fire, points[i - 1], points[i]) < radius(size) + width
    const hit = distance(end, L) <= TARGET_RADIUS
    return {
      points,
      end,
      len,
      width,
      blocked,
      bounced,
      danger,
      hit,
      ok:
        hit &&
        !danger &&
        !blocked &&
        (!L.mirror || bounced) &&
        (!L.max || len <= L.max),
    }
  }

  // 为当前体型寻找一个参考解（灯座位置、灯高）。找不到时返回 undefined。
  function guide(L, size) {
    const fire = L.fire && GUIDE_FIRE
    const B = GUIDE_BOUNDS
    let best = Infinity,
      solution
    for (let h = LAMP_HEIGHT.min; h <= LAMP_HEIGHT.max; h++) {
      const k = scaleFor(h, size),
        x = O.x - ((L.mirror ? 2 * L.mirror - L.x : L.x) - O.x) / k,
        y = O.y - (L.y - O.y) / k
      if (x < B.minX || x > B.maxX || y < B.minY || y > B.maxY) continue
      const p = { x: Math.round(x), y: Math.round(y) }
      const s = project(L, p, h, size, fire)
      if (!s.ok || distance(s.end, L) > 3) continue
      const score =
        Math.abs(h - (L.gate ? 36 : 60)) + Math.abs(distance(O, p) - 270) / 10
      if (score < best) {
        best = score
        solution = { p, h, fire }
      }
    }
    return solution
  }

  // 校验本地存档。无效字段回退为默认值，保证每个已解锁的夜都有起始体型。
  function normalizeSave(raw) {
    const data = { index: 0, sizes: [0], cleared: 0, sound: true, endings: [] }
    if (!raw || typeof raw !== 'object') return data
    const int = (v, max) =>
      Number.isInteger(v) && v >= 0 && v <= max ? v : undefined
    const last = levels.length - 1
    data.cleared = int(raw.cleared, levels.length) ?? 0
    const sizes = Array.isArray(raw.sizes) ? raw.sizes : []
    for (let i = 0; i <= Math.min(data.cleared, last); i++)
      data.sizes[i] = int(sizes[i], MAX_SIZE) ?? data.sizes[i - 1] ?? 0
    data.index = int(raw.index, Math.min(data.cleared, last)) ?? 0
    if (typeof raw.sound === 'boolean') data.sound = raw.sound
    if (Array.isArray(raw.endings))
      data.endings = ENDINGS.filter((e) => raw.endings.includes(e))
    return data
  }

  const api = {
    SCENE,
    VIEWS,
    MOBILE_QUERY,
    LAMP_BOUNDS,
    LAMP_HEIGHT,
    MAX_SIZE,
    ENDINGS,
    O,
    levels,
    distance,
    radius,
    project,
    guide,
    normalizeSave,
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else root.Jiguang = Object.assign(root.Jiguang || {}, api)
})(globalThis)
