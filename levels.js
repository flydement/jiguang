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
function project(L, p, h, size, fire) {
  const scale = (40 / (h - 20)) * (1 + 0.065 * size)
  let dx = (O.x - p.x) * scale,
    dy = (O.y - p.y) * scale
  const len = Math.hypot(dx, dy),
    width = 10 + h * 0.24 + size * 1.3
  let end = { x: O.x + dx, y: O.y + dy },
    points = [O],
    blocked = false,
    bounced = false
  function cross(x) {
    return { x, y: O.y + (dy * (x - O.x)) / dx }
  }
  if (L.gate) {
    const [x, y, r] = L.gate
    if ((x - O.x) * (end.x - x) >= 0 && Math.abs(cross(x).y - y) + width > r) {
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
    for (let i = 1; i < points.length; i++) {
      let a = points[i - 1],
        b = points[i],
        u = b.x - a.x,
        v = b.y - a.y
      let t = Math.max(
        0,
        Math.min(
          1,
          ((fire.x - a.x) * u + (fire.y - a.y) * v) / (u * u + v * v || 1),
        ),
      )
      if (
        distance(fire, { x: a.x + t * u, y: a.y + t * v }) <
        radius(size) + width
      )
        danger = true
    }
  const hit = distance(end, L) <= 32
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
function radius(size) {
  return 51 + size * 10
}
function guide(L, size) {
  const fire = L.fire && { x: 920, y: 520 }
  let best = Infinity,
    solution
  for (let h = 30; h <= 100; h++) {
    const k = (40 / (h - 20)) * (1 + 0.065 * size),
      x = O.x - ((L.mirror ? 2 * L.mirror - L.x : L.x) - O.x) / k,
      y = O.y - (L.y - O.y) / k
    if (x < 210 || x > 988 || y < 312 || y > 530) continue
    const p = { x: Math.round(x), y: Math.round(y) }
    let s = project(L, p, h, size, fire)
    if (!s.ok || distance(s.end, L) > 3) continue
    let score =
      Math.abs(h - (L.gate ? 36 : 60)) + Math.abs(distance(O, p) - 270) / 10
    if (score < best) {
      best = score
      solution = { p, h, fire }
    }
  }
  return solution
}
if (typeof module !== 'undefined')
  module.exports = { levels, O, project, distance, guide }
