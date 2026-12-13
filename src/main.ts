import '@fontsource/lilita-one/latin-400.css'
import './style.css'
import {
  canContinue,
  canSave,
  finish,
  newGame,
  undo,
  standings,
  selectPlayer,
  type Kind,
  type Turn,
} from './game.ts'
import { load, store } from './storage.ts'
import { home, setupView, board, turnView, calculation, historyView, playerEditor } from './views.ts'
import { bindPlayerEditor } from './reorder.ts'
import { icon, rules, fmt } from './ui.ts'

const app = document.querySelector<HTMLElement>('#app')!
const modal = document.querySelector('dialog')!
const state = load()
type Page = 'home' | 'setup' | 'board' | 'turn' | 'history'
let page: Page = 'home'

function render(next: Page = page, flash = false) {
  const changed = next !== page
  page = next
  const g = state.game!
  app.className = page === 'home' ? 'landing' : 'screen ' + page
  switch (page) {
    case 'home':
      app.innerHTML = home(state)
      break
    case 'setup':
      app.innerHTML = setupView(state.setup!)
      break
    case 'board':
      app.innerHTML = board(g, flash)
      break
    case 'turn':
      app.innerHTML = turnView(g)
      break
    case 'history':
      app.innerHTML = historyView(g)
      break
  }
  if (changed || page === 'turn') window.scrollTo(0, 0)
  if (page === 'board' && window.innerHeight > 400)
    app.querySelector('.active')?.scrollIntoView({ block: 'nearest' })
}
function show(title: string, contents: string, confirm?: string, action?: () => void) {
  modal.innerHTML = `<header><h2 id="modalTitle">${title}</h2><button class="mini" data-act="close" aria-label="Schließen">${icon('X')}</button></header>${contents}
    ${confirm ? `<button class="primary" id="confirm">${confirm}</button><button class="plain" data-act="close">Abbrechen</button>` : ''}`
  if (action)
    modal.querySelector('#confirm')!.addEventListener('click', () => {
      modal.close()
      action()
    })
  modal.showModal()
  modal.scrollTop = 0
}
function start() {
  state.game = newGame(state.setup!)
  delete state.setup
  store(state)
  render('board')
}
function end(result: Turn['result']) {
  state.game = finish(state.game!, result)
  store(state)
  render('board', true)
}
function updatePoints() {
  const c = state.game!.draft.card!
  store(state)
  document.querySelector('#calc')!.innerHTML = calculation(state.game!)
  const save = app.querySelector<HTMLButtonElement>('[data-act=save]')!
  save.disabled = !canSave(c)
  const next = app.querySelector<HTMLButtonElement>('[data-act=next]')
  if (next) next.disabled = !canContinue(c)
}
function focusName(i: number) {
  app.querySelector<HTMLInputElement>('[data-index="' + i + '"]')?.focus()
}
app.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  if (input.dataset.index !== undefined) {
    state.setup![+input.dataset.index] = input.value
    input.setCustomValidity('')
    store(state)
  } else if (input.id === 'points') {
    input.value = input.value.replace(/\D/g, '')
    state.game!.draft.card!.points = Number(input.value)
    updatePoints()
  } else if (input.id === 'tutto') {
    state.game!.draft.card!.tutto = input.checked
    updatePoints()
  }
})
app.addEventListener('keydown', (e) => {
  const el = e.target as HTMLInputElement
  if (
    e.key === 'Enter' &&
    el.dataset.index !== undefined &&
    +el.dataset.index < state.setup!.length - 1
  ) {
    e.preventDefault()
    focusName(+el.dataset.index + 1)
  }
})
app.addEventListener('submit', (e) => {
  e.preventDefault()
  const i = state.setup!.findIndex((s) => !s.trim())
  if (i >= 0) {
    const input = app.querySelectorAll('input')[i]
    input.setCustomValidity('Bitte einen Namen eingeben.')
    input.reportValidity()
    return
  }
  if (state.game)
    show(
      'Neue Partie starten?',
      '<p>Die gespeicherte Partie und ihr Verlauf werden ersetzt.</p>',
      'Spiel starten',
      start,
    )
  else start()
})

function setSign(minus: boolean) {
  const panel = app.querySelector('.amount')!
  panel.classList.toggle('subtract', minus)
  panel.querySelector('[data-act=addPoints]')!.setAttribute('aria-pressed', String(!minus))
  panel.querySelector('[data-act=subtractPoints]')!.setAttribute('aria-pressed', String(minus))
  for (const step of panel.querySelectorAll<HTMLButtonElement>('.quick button')) {
    step.textContent = (minus ? '−' : '+') + fmt(Number(step.dataset.act!.split(':')[1]))
  }
}

function act(command: string) {
  const [action, value] = command.split(':')
  const i = Number(value)
  const g = state.game!
  const names = state.setup!
  const d = g?.draft
  const c = d?.card
  switch (action) {
    case 'close':
      modal.close()
      return
    case 'rules':
      show('Spielregeln', rules())
      return
    case 'install':
      show(
        'App installieren',
        `<p>Öffne diese Seite auf deinem Smartphone.</p>
      <h3>iPhone oder iPad</h3><p>Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“.</p>
      <h3>Android</h3><p>Öffne in Chrome das Menü ⋮ und wähle „Zum Startbildschirm hinzufügen“ oder „App installieren“.</p>
      <h3>Lokaler Spielstand</h3><p>Nach dem ersten vollständigen Laden kannst du offline spielen. Starte die Partie direkt in der installierten App. Browser und App können getrennte Speicher verwenden. Das Löschen der Websitedaten entfernt die Partie.</p>`,
      )
      return
    case 'new':
      state.setup ??= ['', '']
      render('setup')
      return
    case 'home':
      render('home')
      return
    case 'resume':
      render(d.card || d.chain.length ? 'turn' : 'board')
      return
    case 'board':
      render('board')
      return
    case 'turn':
      render('turn')
      return
    case 'history':
      render('history')
      return
    case 'rematch':
      show(
        'Revanche?',
        '<p>Ihr startet in derselben Reihenfolge mit null Punkten. Der bisherige Spielverlauf wird ersetzt.</p>',
        'Revanche starten',
        () => {
          state.game = newGame(standings(g).order.map((id) => g.names[id]))
          delete state.setup
          store(state)
          render('board')
        },
      )
      return
    case 'undo':
      show(
        'Zug zurücknehmen?',
        '<p>Der letzte Zug und alle zugehörigen Abzüge werden rückgängig gemacht.' +
          (d.card || d.chain.length ? ' Die aktuelle Eingabe wird verworfen.' : '') +
          '</p>',
        'Rückgängig',
        () => {
          state.game = undo(g)
          store(state)
          render('board')
        },
      )
      return
    case 'back':
      if (page === 'setup') {
        render('home')
        return
      }
      if (c) delete d.card
      else if (d.chain.length) d.card = d.chain.pop()
      else {
        render('board')
        return
      }
      break
    case 'add':
      names.push('')
      store(state)
      render()
      focusName(names.length - 1)
      return
    case 'remove':
      names.splice(i, 1)
      break
    case 'up':
    case 'down': {
      const j = i + (action === 'up' ? -1 : 1)
      ;[names[i], names[j]] = [names[j], names[i]]
      break
    }
    case 'pick':
      d.card = { kind: (i || value) as Kind, points: 0, tutto: false }
      break
    case 'select':
      state.game = selectPlayer(g, i)
      store(state)
      render('board')
      return
    case 'edit':
      show('Spieler & Reihenfolge', playerEditor(g))
      bindPlayerEditor(modal.querySelector('form')!, g, (next) => {
        state.game = next
        store(state)
        modal.close()
        render('board')
      })
      return
    case 'addPoints':
    case 'subtractPoints':
      setSign(action === 'subtractPoints')
      return
    case 'step':
    case 'clear':
      const step = app.querySelector('.amount.subtract') ? -i : i
      c!.points = action === 'clear' ? 0 : Math.max(0, Math.min(c!.points + step, 9999950))
      if (action === 'clear') setSign(false)
      app.querySelector<HTMLInputElement>('#points')!.value = String(c!.points || '')
      updatePoints()
      return
    case 'clover':
      if (c!.tutto) {
        end('win')
        return
      }
      c!.tutto = true
      break
    case 'resetClover':
      c!.tutto = false
      break
    case 'next':
      if (!c || !canContinue(c)) return
      d.chain.push(c)
      delete d.card
      break
    case 'save':
    case 'miss':
    case 'stop':
      end(action)
      return
  }
  store(state)
  render()
}
document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-act]')
  if (button && !button.disabled) act(button.dataset.act!)
})
render()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    document.querySelector('#warning')!.textContent =
      'Offlinebetrieb ist in diesem Browser nicht verfügbar.'
  })
}
