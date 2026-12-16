const { levels, O, project, guide } = require('./levels')
const assert = require('node:assert/strict')
const solutions = []
for (const [i, L] of levels.entries()) {
  let row = []
  for (let size = 0; size <= Math.min(i, 4); size++) {
    const solution = guide(L, size)
    const fire = L.fire && { x: L.fire[0], y: L.fire[1] }
    const init = project(L, { x: L.lamp[0], y: L.lamp[1] }, L.h, size, fire)
    assert.ok(!init.ok && !init.danger)
    assert.ok(project(L, solution.p, solution.h, size, solution.fire).ok)
    if (L.mirror)
      assert.ok(project(L, solution.p, solution.h, size, solution.fire).bounced)
    if (L.gate)
      assert.ok(
        project(
          L,
          { x: L.gate[0] > O.x ? 205 : 990, y: 530 },
          40,
          size,
          solution.fire,
        ).blocked,
      )
    assert.ok(solution, 'night ' + (i + 1) + ' size ' + size)
    if (fire)
      assert.equal(
        project(L, solution.p, solution.h, size, { x: L.fire[0], y: L.fire[1] })
          .danger,
        true,
      )
    row.push(solution)
  }
  solutions.push(row)
}
module.exports = solutions
if (require.main === module)
  console.log('Verified', solutions.flat().length, 'solutions')
