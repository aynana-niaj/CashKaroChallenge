# A3: sort every demo item, then check Today all-caught-up card. Paste body into browser_automation (LATER flag toggles one "later").
LATER = True
await page.set_viewport_size({"width": 390, "height": 844})
async def vis(tid):
    return await page.locator(f'[data-testid="{tid}"]').first.is_visible()
try:
    await page.wait_for_timeout(3000)
    await page.evaluate("localStorage.clear()")
    await page.reload()
    await page.wait_for_selector('[data-testid="onboarding-name-input"]', timeout=20000)
    await page.fill('[data-testid="onboarding-name-input"]', "Tess")
    await page.click('[data-testid="onboarding-next-button"]', force=True)
    await page.wait_for_selector('[data-testid="onboarding-size-next"]', timeout=5000)
    await page.click('[data-testid="onboarding-size-next"]', force=True)
    await page.wait_for_selector('[data-testid="onboarding-allow-button"]', timeout=5000)
    await page.click('[data-testid="onboarding-allow-button"]', force=True)
    await page.wait_for_selector('[data-testid="start-review-button"]', timeout=15000)
    await page.click('[data-testid="start-review-button"]', force=True)
    await page.wait_for_timeout(1200)
    later_done = not LATER
    keeps = 0
    log = []
    for step in range(90):
        if await vis("extra-mile-sheet"):
            log.append("extra-mile:" + (await page.inner_text('[data-testid="extra-mile-sheet"]'))[:40].replace("\n", " "))
            if await vis("extra-mile-keep-going"):
                await page.click('[data-testid="extra-mile-keep-going"]', force=True)
                await page.wait_for_timeout(800)
                continue
            await page.click('[data-testid="extra-mile-home"]', force=True)
            break
        if await vis("done-screen"):
            log.append("done-screen")
            if await vis("done-another-button"):
                await page.click('[data-testid="done-another-button"]', force=True)
                await page.wait_for_timeout(1200)
                continue
            await page.click('[data-testid="done-home-button"]', force=True)
            break
        if await vis("review-empty"):
            log.append("review-empty")
            await page.click('[data-testid="review-empty-home"]', force=True)
            break
        if await vis("review-keep-button"):
            if not later_done:
                await page.click('[data-testid="review-later-button"]', force=True)
                await page.wait_for_timeout(600)
                if await vis("later-option-1"):
                    await page.click('[data-testid="later-option-1"]', force=True)
                later_done = True
                log.append("later")
            else:
                await page.click('[data-testid="review-keep-button"]', force=True)
                keeps += 1
            await page.wait_for_timeout(750)
        else:
            await page.wait_for_timeout(500)
    print("keeps:", keeps, "log:", log)
    await page.wait_for_timeout(1500)
    if not await vis("greeting"):
        print("not on Today; url", page.url)
        if await vis("tab-today"):
            await page.click('[data-testid="tab-today"]', force=True)
            await page.wait_for_timeout(1000)
    print("all-caught-up visible:", await vis("all-caught-up"))
    if await vis("all-caught-up"):
        print("card text:", (await page.inner_text('[data-testid="all-caught-up"]')).replace("\n", " | "))
    print("start-another-button count:", await page.locator('[data-testid="start-another-button"]').count())
    print("batch-card count:", await page.locator('[data-testid="batch-card"]').count())
    print("next-return-label:", (await page.inner_text('[data-testid="next-return-label"]')) if await page.locator('[data-testid="next-return-label"]').count() else None)
    await page.screenshot(path=".screenshots/a3_today.jpg", quality=40, full_page=False)
except Exception as e:
    print("ERROR:", e)
    await page.screenshot(path=".screenshots/err_a3.jpg", quality=40, full_page=False)
