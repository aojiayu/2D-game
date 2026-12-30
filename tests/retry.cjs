// Run with Playwright and Edge. Each file gets an isolated, offline profile.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const message = "难道这就是你的极限？😜";

async function check(browser, file) {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    // Unlock the map in this test profile. Failures come from normal gameplay.
    const scores = Array(8).fill(60);
    if (!localStorage.getItem("star-isles.v1")) {
      localStorage.setItem("star-isles.v1", JSON.stringify({ best:scores, hardBest:scores, sound:false }));
    }
    let now = 0, nextFrame;
    performance.now = () => now;
    window.requestAnimationFrame = fn => { nextFrame = fn; };
    window.advance = frames => {
      for (let n = 0; n < frames; n++) nextFrame(now += 100);
    };
  });
  await page.goto(pathToFileURL(file).href);
  for (const mode of ["hard", "easy"]) {
    if (mode === "easy") await page.click("#switchMode");
    await page.click("#" + mode);
    await page.evaluate(({mode, message}) => {
      const find = s => document.querySelector(s);
      const click = s => find(s).click();
      function press(code, down) {
        window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", {code}));
      }
      for (let level = 1; level <= 8; level++) {
        const tile = ".map button:nth-child(" + level + ")";
        click("#select");
        click(tile);
        for (let attempt = 1; attempt <= 10; attempt++) {
          const check = (ok, reason) => {
            if (!ok) throw Error([mode, level, attempt, reason].join(" "));
          };
          const notice = find("#notice");
          const expected = [4, 7, 10].includes(attempt);
          check(+find("#num").textContent === level, "wrong level");
          check(notice.textContent === (expected ? message : ""), "wrong notice");
          if (expected) {
            advance(60);
            check(notice.textContent === message && notice.getClientRects().length &&
              find("#overlay").hidden, "missing before first move");
          }
          if (attempt === 10) break;
          for (let lives = mode === "easy" ? 3 : 0; lives >= 0; lives--) {
            press("ArrowRight", true);
            advance(25);
            press("ArrowRight", false);
            check(find("#overlay").hidden === (lives > 0), "revival or failure");
            check(notice.textContent !== message, "prompt on revival or failure");
          }
          check(find("#title").textContent === "挑战失败", "expected failure");
          if (attempt === 6) {
            press("KeyR", true);
            press("KeyR", false);
          } else if (attempt === 9) {
            click("#choices button:last-child");
            click(tile);
          } else click("#choices .primary");
        }
      }
    }, {mode, message});
    // The last level is the default after a reload in this profile.
    await page.reload();
    await page.click("#" + mode);
    assert.equal(await page.innerText("#notice"), message);
    await page.keyboard.press("Space");
    await page.evaluate(() => advance(10));
    assert.equal(await page.innerText("#notice"), message);
    await page.evaluate(() => advance(42));
    assert.equal(await page.textContent("#notice"), "");
    await page.keyboard.press("r");
    assert.equal(await page.textContent("#notice"), "");
    console.log(file, mode, "8/8 levels, attempts 4, 7, 10 and reload passed");
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel:"msedge", headless:true});
  try {
    const files = process.argv.slice(2);
    for (const file of files.length ? files : ["index.html"]) await check(browser, file);
  } finally {
    await browser.close();
  }
})();
