// Run with Playwright CLI against a fresh preview profile, see README.
async (page) => {
  const expect = (ok, message) => {
    if (!ok) throw Error(message)
  }
  const click = async (...names) => {
    for (const name of names)
      await page.getByRole('button', { name, exact: true }).click({ timeout: 3000 })
  }
  const contains = async (text) => expect((await page.locator('main').innerText()).includes(text), text)
  await page.setViewportSize({ width: 320, height: 568 })
  await click('Neues Spiel')
  for (let i = 1; i <= 10; i++) {
    if (i > 2) await click('Spieler hinzufügen')
    await page.getByLabel('Spieler ' + i, { exact: true }).fill('Person ' + i)
  }
  await click('Spiel starten', 'Eintragen für Person 1', 'Bonus 600', '+500', '+300')
  await page.getByLabel('Tutto erreicht').check()
  await click('Weitere Karte', 'Straße')
  await contains('3.400')
  await click('Straße sichern', 'Eintragen für Person 2', 'Plus/Minus', 'Weitere Karte', 'Doppelt')
  await page.getByLabel('Erwürfelte Punkte').fill('850')
  await page.getByLabel('Tutto erreicht').check()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.context().setOffline(true)
  try {
    await page.reload()
    await click('Spiel fortsetzen')
    await contains('2.700')
    await click('Punkte sichern', 'Verlauf')
    await contains('2.400')
    await page.locator('summary').first().click()
    await contains('Abzug für Person 1')
    await click('Zurück', 'Rückgängig')
    await page.getByRole('dialog').getByRole('button', { name: 'Rückgängig' }).click()
    await contains('3.400')
  } finally {
    await page.context().setOffline(false)
  }
  await click('Eintragen für Person 2', 'Feuerwerk')
  await page.getByLabel('Würfelpunkte bis zur Niete').fill('6000')
  await click('Niete · Punkte sichern')
  await contains('Letzte Runde')
  for (let i = 3; i <= 10; i++) {
    expect(
      await page.evaluate(() => {
        const active = document.querySelector('.active').getBoundingClientRect()
        const list = document.querySelector('.list').getBoundingClientRect()
        return (
          active.top >= list.top &&
          active.bottom <= list.bottom + 1 &&
          document.body.scrollWidth <= innerWidth
        )
      }),
      'Spieler ' + i + ' verdeckt',
    )
    await click('Eintragen für Person ' + i, 'Stop', 'Zug beenden · 0 Punkte')
  }
  await contains('Person 2 gewinnt!')
  await click(
    'Revanche',
    'Revanche starten',
    'Eintragen für Person 1',
    'Kleeblatt',
    'Erstes Tutto',
    'Zweites Tutto · Sieg',
  )
  await contains('Person 1 gewinnt!')
  await click('Revanche', 'Revanche starten', 'Eintragen für Person 1', 'Bonus 400', '+500', '+300')
  await click('Punkte abziehen', '−50')
  const points = page.getByLabel('Erwürfelte Punkte')
  expect((await points.inputValue()) === '750', 'Korrektur um 50')
  await click('−1.000')
  expect((await points.inputValue()) === '', 'Untergrenze null')
  await click('Punkte addieren', '+500', '+200', '+50')
  await page.getByLabel('Tutto erreicht').check()
  await contains('1.150')
  await click('Spielübersicht')
  const row = page.locator('.player').first()
  await click('Zu Person 6 wechseln')
  expect((await row.innerText()).includes('Person 1'), 'Sitzfolge bleibt gleich')
  await contains('Eintragen für Person 6')
  await page.reload()
  await click('Spiel fortsetzen', 'Eintragen für Person 6', 'Straße', 'Niete · 0 Punkte')
  await contains('Eintragen für Person 7')
  await click('Zu Person 1 wechseln', 'Eintragen für Person 1')
  await contains('1.150')
  await click('Punkte sichern', 'Reihenfolge')
  const field = (n) => page.getByLabel('Name auf Platz ' + n, { exact: true })
  const radio = (name) => page.getByRole('radio', { name: name + ' am Zug', exact: true })
  expect(await radio('Person 2').isChecked(), 'Aktiver Platz 2')
  await radio('Person 3').check()
  await field(3).fill('Mara')
  await click('Platz 3 nach oben', 'Abbrechen')
  await contains('Eintragen für Person 2')
  await click('Reihenfolge')
  expect(
    (await field(3).inputValue()) === 'Person 3' && (await radio('Person 2').isChecked()),
    'Abbrechen verwirft alle Änderungen',
  )
  await field(3).fill('Mara')
  await radio('Mara').check()
  await click('Platz 3 nach oben')
  expect(
    (await field(2).inputValue()) === 'Mara' && (await radio('Mara').isChecked()),
    'Auswahl folgt dem verschobenen Platz',
  )
  const grip = await page.locator('.grip').nth(1).boundingBox()
  await page.mouse.move(grip.x + 12, grip.y + 25)
  await page.mouse.down()
  await page.mouse.move(grip.x + 12, grip.y + 91, { steps: 10 })
  await page.mouse.up()
  expect(
    (await field(3).inputValue()) === 'Mara' && (await radio('Mara').isChecked()),
    'Häkchen bleibt beim Ziehen',
  )
  await click('Speichern')
  await contains('Eintragen für Mara')
  await page.reload()
  await click('Spiel fortsetzen', 'Reihenfolge')
  expect(await radio('Mara').isChecked(), 'Auswahl bleibt nach Neuladen')
  await click('Abbrechen', 'Eintragen für Mara', 'Stop', 'Zug beenden · 0 Punkte')
  await contains('Eintragen für Person 4')
  expect((await row.innerText()).includes('Person 1'), 'Spielen ändert die Sitzfolge nicht')
  await click('Verlauf')
  await contains('1.150')
  return 'Mobil, Offlinebetrieb, Spielende, Punktekorrektur und Reihenfolge geprüft'
}
