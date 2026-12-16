const { chromium } = require('playwright'),
  solutions = require('./test.js'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        hasTouch: mobile,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1320, height: 850 },
      })
      const errors = []
      page.on('pageerror', (error) => errors.push(error))
      const session = await page.context().newCDPSession(page)
      await page.goto(
        require('node:url').pathToFileURL(__dirname + '/index.html').href,
      )
      await page.waitForTimeout(400)
      await page.screenshot({ path: mobile ? '/tmp/mob.png' : '/tmp/desk.png' })
      if (process.env.SHOT) continue
      page.setDefaultTimeout(5000)
      await page.click('#day')
      assert.equal(await page.isDisabled('input'), true)
      await page.click('#day')
      await page.click('#hint')
      await page.click('#hint')
      await page.waitForSelector('#tip')
      await page.click('#hint')
      for (let i = 0; i < 8; i++) {
        const a = solutions[i][mobile ? 0 : Math.min(i, 4)]
        const b = await page.locator('canvas').boundingBox()
        async function drag(key, to) {
          const from = await page.evaluate(
            (key) => (key === 'p' ? p : fire),
            key,
          )
          const pos = (q) => [
            b.x +
              ((q.x - (mobile ? 142 : 0)) * b.width) / (mobile ? 916 : 1200),
            b.y + ((q.y - 35) * b.height) / 620,
          ]
          if (mobile) {
            const touch = (type, [x, y]) =>
              session.send('Input.dispatchTouchEvent', {
                type,
                touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
              })
            await touch('touchStart', pos(from))
            await touch('touchMove', pos(to))
            await touch('touchEnd', [])
            return
          }
          await page.mouse.move(...pos(from))
          await page.mouse.down()
          await page.mouse.move(...pos(to), { steps: 5 })
          await page.mouse.up()
        }
        if (a.fire) await drag('fire', a.fire)
        await page.fill('input', String(a.h))
        await drag('p', a.p)
        await page.waitForSelector('dialog[open]')
        if (!mobile && i === 0) {
          const download = page.waitForEvent('download')
          await page.locator('dialog button').nth(2).click()
          assert.equal(
            (await download).suggestedFilename(),
            '借光-初次相遇.png',
          )
        }
        console.log(mobile, i, await page.textContent('h2'))
        if (i < 7)
          await page
            .locator('dialog button')
            .nth(mobile || i >= 4 ? 1 : 0)
            .click()
        else {
          await page
            .locator('dialog button')
            .nth(mobile ? 0 : 1)
            .click()
          assert.equal(
            await page.textContent('h2'),
            mobile ? '掌心的清晨' : '永夜的拥抱',
          )
        }
      }
      assert.deepEqual(errors, [])
      await page.reload()
      assert.equal(await page.evaluate(() => data.cleared), 8)
    }
  } finally {
    await browser.close()
  }
})()
