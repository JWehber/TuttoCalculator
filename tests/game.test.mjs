import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  editPlayers,
  selectPlayer,
  newGame,
  standings,
  finish,
  undo,
  preview,
  canSave,
  canContinue,
} from '../src/game.ts'

const card = (kind, points = 0, tutto = true) => ({ kind, points, tutto })
const play = (game, cards, result = 'save') =>
  finish({ ...game, draft: { chain: cards.slice(0, -1), card: cards.at(-1) } }, result)
const base = newGame(['Anna', 'Tom', 'Lea'])
const score = (g, n) => play(g, [card('fire', n)])
const setup = (...points) => points.reduce(score, base)
const chain = [card(600, 800), card('straight')]

test('player limits and names', () => {
  for (const names of [['A'], ['A', ' '], Array(11).fill('X')]) assert.throws(() => newGame(names))
  assert.equal(standings(newGame(Array(10).fill('X'))).scores.length, 10)
})
test('bonus, straight and subsequent doubles only multiply rolled points', () => {
  assert.equal(standings(play(base, chain)).scores[0], 3400)
  assert.equal(preview([...chain, card('double', 500), card('double', 500)], [0, 0], 0).total, 8800)
  assert.equal(preview([card(500, 250, false), card('double', 300, false)], [0, 0], 0).total, 550)
  assert.equal(canContinue(card(600, 400, false)), false)
  for (const n of [-50, 0, 45, 5.5]) assert.equal(canSave(card(300, n)), false)
})
test('miss or stop wipes the turn', () => {
  for (const [kind, result] of [
    ['stop', 'stop'],
    ['straight', 'miss'],
    ['clover', 'miss'],
    [300, 'miss'],
  ])
    assert.deepEqual(standings(play(base, [...chain, card(kind)], result)).scores, [0, 0, 0])
})
test('fireworks credits all throws and earlier cards, including first-roll bust', () => {
  assert.equal(standings(play(base, [...chain, card('fire', 2200)])).scores[0], 5600)
  assert.equal(standings(play(base, [...chain, card('fire', 0)])).scores[0], 3400)
  assert.equal(canContinue(card('fire', 800)), false)
  assert.throws(() => play(base, [card('fire', 450)], 'miss'))
})
test('plus/minus, ties, leading player, minimum zero and undo', () => {
  for (const [initial, expected] of [
    [
      [100, 800, 800],
      [1100, 0, 0],
    ],
    [
      [1200, 1200, 500],
      [2200, 200, 500],
    ],
    [
      [1400, 800, 500],
      [2400, 800, 500],
    ],
    [
      [50, 1300, 500],
      [1050, 300, 500],
    ],
  ]) {
    const g = setup(...initial)
    const next = play(g, [card('transfer')])
    assert.deepEqual(standings(next).scores, expected)
    assert.deepEqual(undo(next), g)
    assert.deepEqual(standings(play(g, [card('transfer'), card('stop')], 'stop')).scores, initial)
  }
})
test('instant clover win and undo', () => {
  const g = play(score(base, 1000), [card('clover')], 'win')
  assert.deepEqual(standings(g).winners, [1])
  assert.equal(standings(g).finished, true)
  assert.equal(standings(undo(g)).finished, false)
  assert.throws(() => score(g, 500))
})
test('finish only after equal turns, ties and last round remain after transfer', () => {
  const g = score(base, 6000)
  assert.equal(standings(g).finished, false)
  assert.equal(standings(g).finalRound, true)
  const end = standings(score(score(g, 6000), 50))
  assert.deepEqual(end.winners, [0, 1])
  assert.equal(end.finished, true)
  assert.equal(end.round, 1)
  assert.equal(standings(score(play(g, [card('transfer')]), 50)).finished, true)
  assert.equal(standings(setup(50, 50, 6000)).finished, true)
})
test('unfinished chain survives storage round trip', () => {
  const saved = JSON.stringify({ ...base, draft: { chain, card: card('double', 100) } })
  assert.equal(standings(finish(JSON.parse(saved), 'save')).scores[0], 4400)
})
test('a turn with no Tutto can be banked but cannot precede another card', () => {
  for (const kind of [200, 300, 400, 500, 600, 'double']) {
    const partial = card(kind, 150, false)
    assert.equal(standings(play(base, [partial])).scores[0], 150)
    assert.throws(() => play(base, [partial, card('straight')]))
  }
})
test('repeat transfers use the original leaders, never deduct below zero, and undo the entire turn', () => {
  const g = setup(250, 1450, 1300)
  const next = play(g, [card('transfer'), card('transfer')])
  assert.deepEqual(standings(next).scores, [2250, 0, 1300])
  assert.deepEqual(undo(next), g)
})
test('selection and order are recorded together without changing prior transfers', () => {
  const legacy = setup(2000, 500, 500)
  const moved = editPlayers(legacy, [1, 0, 2], legacy.names, 1)
  assert.deepEqual(standings(moved).order, [1, 0, 2])
  assert.deepEqual(standings(moved).scores, [2000, 500, 500])
  const next = play(moved, [card('transfer')])
  const restored = standings(JSON.parse(JSON.stringify(next)))
  assert.deepEqual(restored.scores, [1000, 1500, 500])
  assert.deepEqual(
    restored.history.map((t) => t.player),
    [0, 1, 2, 1],
  )
  assert.deepEqual(restored.order, [1, 0, 2])
  assert.equal(restored.player, 0)
  assert.deepEqual(undo(next), moved)
})

test('reordering keeps in-progress chains attached to their own player', () => {
  const draft = { chain, card: card('double', 500, true) }
  const moved = editPlayers({ ...base, draft }, [1, 0, 2])
  assert.deepEqual(moved.draft, draft)
  assert.equal(standings(moved).player, 0)
  const switched = selectPlayer(moved, 1)
  assert.deepEqual(switched.draft, { chain: [] })
  const back = score(JSON.parse(JSON.stringify(switched)), 400)
  assert.deepEqual(back.draft, draft)
  assert.deepEqual(standings(finish(back, 'save')).scores, [5200, 400, 0])
})

test('moving between two seats preserves each player’s own round and equal final turn counts', () => {
  const g = score(newGame(['A', 'B']), 4500)
  const swapped = selectPlayer(g, 0)
  assert.equal(standings(swapped).round, 2)
  const final = score(swapped, 1500)
  assert.equal(standings(final).remaining, 2)
  assert.equal(selectPlayer(final, 0), final)
  const end = standings(score(score(final, 3000), 3100))
  assert.equal(end.finished, true)
  assert.deepEqual(
    end.history.map((t) => t.round),
    [1, 2, 1, 2],
  )
  assert.deepEqual(end.winners, [1])
})

test('last round can be reordered among players still owed a turn', () => {
  const moved = selectPlayer(score(base, 6000), 2)
  assert.deepEqual(standings(moved).order, [0, 1, 2])
  assert.equal(standings(moved).player, 2)
  const after = score(moved, 7000)
  assert.equal(standings(after).remaining, 1)
  assert.deepEqual(standings(score(after, 500)).winners, [2])
})

test('stop on the second card loses the 400 for this turn only', () => {
  const g = setup(2850, 2800, 0)
  const cards = [card(200, 200), card('stop')]
  const end = standings(play(g, cards, 'stop'))
  assert.equal(end.history.at(-1).steps[0].gain, 400)
  assert.deepEqual(end.scores, [2850, 2800, 0])
})

test('a direct selection preserves all seats and a second selection restores a draft', () => {
  const g = { ...setup(200, 300, 400), draft: { chain, card: card('double', 500, true) } }
  const picked = selectPlayer(g, 2)
  assert.deepEqual(standings(picked).order, [0, 1, 2])
  assert.equal(standings(picked).player, 2)
  assert.deepEqual(standings(picked).scores, [200, 300, 400])
  assert.deepEqual(standings(picked).history, standings(g).history)
  assert.deepEqual(selectPlayer(picked, 0).draft, g.draft)
  assert.deepEqual(standings(score(picked, 250)).order, [0, 1, 2])
})

test('renaming and sorting two other seats keeps current input and history', () => {
  const g = { ...setup(100, 200, 300), draft: { chain } }
  const change = editPlayers(g, [0, 2, 1], [' Anna ', 'Tom', 'Mara'])
  assert.deepEqual(change.names, ['Anna', 'Tom', 'Mara'])
  assert.deepEqual(change.draft, g.draft)
  assert.deepEqual(standings(change).history, standings(g).history)
  assert.deepEqual(standings(change).order, [0, 2, 1])
  assert.throws(() => editPlayers(g, [0, 0, 1]))
  assert.throws(() => editPlayers(g, [0, 2, 1], ['A', ' ', 'C']))
})

test('selection and editor respect the last round and a finished game', () => {
  const g = score(base, 6000)
  assert.equal(selectPlayer(g, 0), g)
  assert.throws(() => editPlayers(g, [1, 0, 2]))
  assert.throws(() => editPlayers(g, [0, 1, 2], g.names, 0))
  const end = score(score(g, 100), 200)
  assert.equal(selectPlayer(end, 1), end)
  assert.equal(editPlayers(end, [1, 0, 2]), end)
})

test('select a non-first row, score, advance in seat order, undo and reload', () => {
  const game = editPlayers(base, [2, 0, 1], base.names, 0)
  const next = score(game, 500)
  assert.deepEqual(standings(next).scores, [500, 0, 0])
  assert.equal(standings(next).player, 1)
  assert.deepEqual(standings(next).order, [2, 0, 1])
  assert.deepEqual(undo(JSON.parse(JSON.stringify(next))), game)
  assert.equal(standings(score(next, 50)).player, 2)
})

test('old saved queues replay their original scores and accept a new selection', () => {
  const legacy = setup(100, 200, 300)
  legacy.turns[1].order = [2, 1, 0]
  legacy.order = [1, 0, 2]
  assert.deepEqual(standings(legacy).scores, [100, 300, 200])
  assert.equal(standings(legacy).player, 1)
  const changed = selectPlayer(legacy, 0)
  assert.equal(standings(changed).player, 0)
  assert.deepEqual(standings(score(changed, 100)).scores, [200, 300, 200])
})

test('last round can have fixed seats between unplayed people', () => {
  const g = score(selectPlayer(newGame(['A', 'B', 'C', 'D']), 1), 6000)
  assert.deepEqual(standings(g).available, [0, 2, 3])
  const selected = editPlayers(g, [2, 1, 0, 3], g.names, 2)
  assert.equal(standings(score(selected, 100)).player, 0)
})
