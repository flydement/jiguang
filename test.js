const {
  levels,
  O,
  project,
  guide,
  normalizeSave,
  LAMP_BOUNDS,
  MAX_SIZE,
} = require('./levels')
const assert = require('node:assert/strict')

// 每夜所有可达体型：第 i 夜之前最多成长 i 次。
const solutions = []
for (const [i, L] of levels.entries()) {
  const row = []
  for (let size = 0; size <= Math.min(i, MAX_SIZE); size++) {
    const label = 'night ' + (i + 1) + ' size ' + size
    const solution = guide(L, size)
    assert.ok(solution, label + ': no guide solution')
    const fire = L.fire && { x: L.fire[0], y: L.fire[1] }
    const init = project(L, { x: L.lamp[0], y: L.lamp[1] }, L.h, size, fire)
    assert.ok(!init.ok && !init.danger, label + ': initial state')
    const solved = project(L, solution.p, solution.h, size, solution.fire)
    assert.ok(solved.ok, label + ': guide solves')
    if (L.mirror) assert.ok(solved.bounced, label + ': bounces')
    if (L.gate) {
      // 从远端用低灯高硬投，影子应被窄缝挡住。
      const far = {
        x: L.gate[0] > O.x ? LAMP_BOUNDS.minX + 2 : LAMP_BOUNDS.maxX - 6,
        y: 530,
      }
      assert.ok(
        project(L, far, 40, size, solution.fire).blocked,
        label + ': gate blocks',
      )
    }
    if (fire)
      assert.ok(
        project(L, solution.p, solution.h, size, fire).danger,
        label + ': candle must be moved',
      )
    row.push(solution)
  }
  solutions.push(row)
}

// 存档校验
const fresh = { index: 0, sizes: [0], cleared: 0, sound: true, endings: [] }
assert.deepEqual(normalizeSave(null), fresh)
assert.deepEqual(normalizeSave('junk'), fresh)
assert.deepEqual(
  normalizeSave({
    index: 3,
    sizes: [0, 1, 2, 2],
    cleared: 3,
    sound: false,
    endings: ['掌心的清晨'],
  }),
  {
    index: 3,
    sizes: [0, 1, 2, 2],
    cleared: 3,
    sound: false,
    endings: ['掌心的清晨'],
  },
)
// 越界关卡、缺失体型、非法值
const broken = normalizeSave({
  index: 6,
  sizes: [0, 1, 'x', 9],
  cleared: 4,
  sound: 'yes',
  endings: ['x', '永夜的拥抱', '永夜的拥抱'],
})
assert.equal(broken.index, 0)
assert.deepEqual(broken.sizes, [0, 1, 1, 1, 1])
assert.equal(broken.sound, true)
assert.deepEqual(broken.endings, ['永夜的拥抱'])
assert.deepEqual(normalizeSave({ cleared: 8, index: 7 }).sizes.length, 8)

module.exports = solutions
if (require.main === module)
  console.log('Verified', solutions.flat().length, 'solutions and save checks')
