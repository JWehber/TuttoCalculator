import {
  bonuses,
  specials,
  canContinue,
  newGame,
  standings,
  type Card,
  type Draft,
  type Game,
} from './game.ts'

export type Session = { game?: Game; setup?: string[] }
const key = 'tutto-calculator.v1'
function warn(text: string) {
  document.querySelector('#warning')!.textContent = text
}

function isCard(c: Card) {
  return (
    c &&
    (typeof c.kind === 'number' ? bonuses.includes(c.kind) : specials.includes(c.kind)) &&
    Number.isSafeInteger(c.points) &&
    c.points >= 0 &&
    typeof c.tutto === 'boolean'
  )
}

function validDraft(draft: Draft) {
  return (
    draft.chain.every((c) => isCard(c) && canContinue(c)) &&
    (draft.card === undefined || isCard(draft.card))
  )
}

export function load(): Session {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return {}
    const data: Session = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Speicherformat')
    if (
      data.setup !== undefined &&
      (!Array.isArray(data.setup) ||
        data.setup.length < 2 ||
        data.setup.length > 10 ||
        !data.setup.every((name) => typeof name === 'string'))
    )
      throw Error('Spielerliste')
    if (data.game !== undefined) {
      const { names, draft, turns } = data.game
      newGame(names)
      if (
        !validDraft(draft) ||
        !Object.values(data.game.paused ?? {}).every(validDraft) ||
        !turns.every((turn) => turn.cards.every(isCard))
      )
        throw Error('Karten')
      standings(data.game)
    }
    return data
  } catch {
    warn('Spielstand konnte nicht geladen werden. Prüfe den Browserspeicher.')
    return {}
  }
}
export function store(data: Session) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    warn('')
  } catch {
    warn('Speichern fehlgeschlagen. Lass die App geöffnet, um weiterzuspielen.')
  }
}
