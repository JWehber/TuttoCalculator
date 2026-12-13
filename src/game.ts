export const GOAL = 6000
export const bonuses = [200, 300, 400, 500, 600] as const
export const specials = ['double', 'stop', 'fire', 'transfer', 'straight', 'clover'] as const
export type Kind = (typeof bonuses)[number] | (typeof specials)[number]
export type Card = { kind: Kind; points: number; tutto: boolean }
export type Draft = { chain: Card[]; card?: Card }
export type Turn = {
  active?: number
  order?: number[]
  cards: Card[]
  result: 'save' | 'miss' | 'stop' | 'win'
}
export type Game = {
  names: string[]
  turns: Turn[]
  draft: Draft
  order?: number[]
  active?: number
  paused?: Record<number, Draft>
}
export const emptyDraft = (): Draft => ({ chain: [] })

export function newGame(names: string[]): Game {
  const clean = names.map((name) => name.trim())
  if (clean.length < 2 || clean.length > 10 || clean.some((name) => !name))
    throw Error('Bitte gib 2 bis 10 Namen ein.')
  return { names: clean, turns: [], draft: emptyDraft() }
}

export function acceptsPoints(kind: Kind) {
  return typeof kind === 'number' || kind === 'double' || kind === 'fire'
}
export function canSave(c: Card) {
  if (!acceptsPoints(c.kind)) return c.kind === 'transfer' || c.kind === 'straight'
  return (
    Number.isSafeInteger(c.points) &&
    c.points % 50 === 0 &&
    (c.points > 0 || (c.kind === 'fire' && c.points === 0))
  )
}
export function canContinue(c: Card) {
  return canSave(c) && (c.kind === 'straight' || c.kind === 'transfer' || (c.kind !== 'fire' && c.tutto))
}

// Fixed awards never enter the subtotal affected by a later double.
export function preview(cards: Card[], scores: number[], player: number) {
  let rolled = 0,
    fixed = 0
  const costs = scores.map(() => 0)
  const steps = cards.map((c) => {
    const before = rolled + fixed
    if (acceptsPoints(c.kind)) rolled += c.points
    if (typeof c.kind === 'number' && c.tutto) fixed += c.kind
    if (c.kind === 'double' && c.tutto) rolled *= 2
    if (c.kind === 'straight') fixed += 2000
    if (c.kind === 'transfer') {
      fixed += 1000
      const high = Math.max(...scores)
      scores.forEach((s, i) => {
        if (s === high && i !== player) costs[i] = Math.min(s, costs[i] + 1000)
      })
    }
    return { card: c, gain: rolled + fixed - before, total: rolled + fixed }
  })
  return { total: rolled + fixed, steps, costs }
}

function settle(turn: Turn, scores: number[], player: number) {
  const cards = turn.cards
  const last = cards.at(-1)
  if (!last || !cards.slice(0, -1).every(canContinue)) throw Error('Ungültige Kartenfolge')
  const valid = {
    save: canSave(last),
    miss: last.kind !== 'fire' && last.kind !== 'stop',
    stop: last.kind === 'stop',
    win: last.kind === 'clover' && last.tutto,
  }
  if (!valid[turn.result]) throw Error('Ungültiger Zug')
  const saved = turn.result === 'save'
  const value = preview(saved ? cards : cards.slice(0, -1), scores, player)
  const delta = scores.map((_, i) => (!saved ? 0 : i === player ? value.total : -value.costs[i] || 0))
  return { ...turn, player, delta, steps: value.steps }
}

// Seats stay in place as the active player advances. Older saves used the
// first seat in each explicit order as the player for that turn.
export function standings(game: Game) {
  const count = game.names.length
  const scores = game.names.map(() => 0)
  const played = game.names.map(() => 0)
  let order = game.names.map((_, i) => i)
  let player = 0
  let target = 0
  let instant: number | undefined
  const eligible = (i: number) => !target || played[i] < target

  function applySelection(next?: number[], active?: number) {
    if (next !== undefined) {
      if (!Array.isArray(next) || next.length !== count || !order.every((id) => next.includes(id)))
        throw Error('Ungültige Reihenfolge')
      order = next
      player = next[0]
    }
    if (active !== undefined) player = active
    if (!order.includes(player) || ((next || active !== undefined) && !eligible(player)))
      throw Error('Ungültige Spielerauswahl')
  }

  const history = game.turns.map((turn) => {
    applySelection(turn.order, turn.active)
    if (instant !== undefined || !eligible(player)) throw Error('Partie bereits beendet')
    const entry = settle(turn, scores, player)
    entry.delta.forEach((v, i) => {
      scores[i] += v
    })
    const round = ++played[player]
    if (turn.result === 'win') instant = player
    if (!target && scores[player] >= GOAL) target = Math.max(...played)
    const seat = order.indexOf(player)
    for (let step = 1; step <= count; step++) {
      player = order[(seat + step) % count]
      if (eligible(player)) break
    }
    return { ...entry, round }
  })
  applySelection(game.order, game.active)
  const finished = instant !== undefined || !eligible(player)
  const high = Math.max(...scores)
  const leaders = scores.flatMap((s, i) => (s === high ? [i] : []))
  const round = target || (finished ? Math.max(...played) : played[player] + 1)
  return {
    player,
    order,
    scores,
    history,
    round,
    leaders,
    instant,
    finished,
    available: finished ? [] : order.filter(eligible),
    finalRound: target > 0,
    remaining: target ? played.reduce((sum, n) => sum + target - n, 0) : 0,
    winners: instant === undefined ? leaders : [instant],
  }
}

function resumeDraft(game: Game, player: number) {
  const paused = { ...game.paused }
  game.draft = paused[player] ?? emptyDraft()
  delete paused[player]
  if (Object.keys(paused).length) game.paused = paused
  else delete game.paused
  return game
}

// Seat IDs never move in names, so edits do not reassign any previous turn.
export function editPlayers(game: Game, next: number[], names = game.names, active?: number): Game {
  const { player, order, available, finished } = standings(game)
  if (finished) return game
  const selected = active ?? player
  const clean = names.map((name) => name.trim())
  if (clean.length !== order.length || clean.some((name) => !name || name.length > 24))
    throw Error('Bitte gib für jede Person einen Namen ein.')
  if (
    next.length !== order.length ||
    !order.every((id) => next.includes(id)) ||
    order.some((id, i) => !available.includes(id) && next[i] !== id) ||
    !available.includes(selected)
  )
    throw Error('Ungültige Reihenfolge oder Spielerauswahl')
  const moved = { ...game, names: clean }
  if (order.some((id, i) => next[i] !== id)) moved.order = [...next]
  if (moved.order || selected !== player) moved.active = selected
  if (player === selected) return moved
  if (game.draft.card || game.draft.chain.length) moved.paused = { ...game.paused, [player]: game.draft }
  return resumeDraft(moved, selected)
}

export function selectPlayer(game: Game, id: number): Game {
  const { order, available, player } = standings(game)
  if (player === id || !available.includes(id)) return game
  return editPlayers(game, order, game.names, id)
}

export function finish(game: Game, result: Turn['result']): Game {
  const { chain, card } = game.draft
  if (!card) throw Error('Karte fehlt')
  const turn: Turn = { cards: [...chain, card], result }
  if (game.order) turn.order = game.order
  if (game.active !== undefined) turn.active = game.active
  const next = { ...game, turns: [...game.turns, turn] }
  delete next.order
  delete next.active
  return resumeDraft(next, standings(next).player)
}

export function undo(game: Game): Game {
  const last = game.turns.at(-1)
  if (!last) return game
  const previous = { ...game, turns: game.turns.slice(0, -1) }
  if (last.order) previous.order = last.order
  else delete previous.order
  if (last.active !== undefined) previous.active = last.active
  else delete previous.active
  return resumeDraft(previous, standings(previous).player)
}
