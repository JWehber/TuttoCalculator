import { editPlayers, type Game } from './game.ts'

// Edits live only in this form until Save. Moving the input elements keeps
// unsaved names with their original seat, including when names are identical.
export function bindPlayerEditor(form: HTMLFormElement, game: Game, save: (next: Game) => void) {
  const list = form.querySelector<HTMLElement>('.seats')!
  const rows = () => Array.from(list.querySelectorAll<HTMLElement>('.seat'))
  list.querySelector('.seat:has(input:checked)')?.scrollIntoView({ block: 'nearest' })
  const openRows = () => rows().filter((row) => row.querySelector('.grip'))

  function move(row: HTMLElement, to: number) {
    const open = openRows()
    if (to < 0 || to >= open.length) return
    const selected = form.querySelector<HTMLInputElement>('input[name=active]:checked')!
    const all = rows()
    const slots = open.map((item) => all.indexOf(item))
    open.splice(open.indexOf(row), 1)
    open.splice(to, 0, row)
    slots.forEach((slot, i) => {
      all[slot] = open[i]
    })
    const scrollTop = list.scrollTop
    list.replaceChildren(...all)
    selected.checked = true
    list.scrollTop = scrollTop
    all.forEach((el, i) => {
      el.querySelector<HTMLInputElement>('input[type=text]')!.ariaLabel = 'Name auf Platz ' + (i + 1)
      for (const button of el.querySelectorAll<HTMLButtonElement>('[data-shift]')) {
        const up = button.dataset.shift === '-1'
        button.disabled = up ? el === open[0] : el === open.at(-1)
        button.ariaLabel = 'Platz ' + (i + 1) + (up ? ' nach oben' : ' nach unten')
      }
    })
    row.scrollIntoView({ block: 'nearest' })
  }

  form.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement
    if (input.type !== 'text') return
    input.setCustomValidity('')
    input.closest('.seat')!.querySelector<HTMLInputElement>('input[type=radio]')!.ariaLabel =
      (input.value.trim() || input.ariaLabel) + ' am Zug'
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const names = [...game.names]
    const order: number[] = []
    for (const row of rows()) {
      const id = Number(row.dataset.seat)
      const input = row.querySelector<HTMLInputElement>('input[type=text]')!
      if (!input.value.trim()) {
        input.setCustomValidity('Bitte einen Namen eingeben.')
        input.reportValidity()
        return
      }
      order.push(id)
      names[id] = input.value
    }
    save(editPlayers(game, order, names, Number(new FormData(form).get('active'))))
  })

  list.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-shift]')
    if (!button || list.classList.contains('dragging')) return
    const row = button.closest<HTMLElement>('.seat')!
    move(row, openRows().indexOf(row) + Number(button.dataset.shift))
    const focus = button.disabled ? row.querySelector<HTMLButtonElement>('button:enabled') : button
    focus?.focus({ preventScroll: true })
  })

  list.addEventListener('pointerdown', (event) => {
    const grip = (event.target as Element).closest<HTMLElement>('.grip')
    if (!grip || !event.isPrimary || event.button !== 0 || list.classList.contains('dragging')) return
    event.preventDefault()
    const items = openRows()
    const row = grip.closest<HTMLElement>('.seat')!
    const from = items.indexOf(row)
    const offsets = items.map((el) => el.offsetTop - row.offsetTop)
    const start = event.clientY - list.scrollTop
    let y = event.clientY,
      to = from,
      frame = 0
    const listeners = new AbortController()
    const options = { signal: listeners.signal }
    grip.setPointerCapture(event.pointerId)
    list.classList.add('dragging')
    row.classList.add('lifted')

    function paint() {
      const rect = list.getBoundingClientRect()
      const dy = y - start + list.scrollTop
      const offset = Math.max(offsets[0], Math.min(offsets.at(-1)!, dy))
      to = offsets.findLastIndex((top, i) => i === 0 || offset >= (top + offsets[i - 1]) / 2)
      row.style.transform = `translateY(${offset}px)`
      items.forEach((item, index) => {
        if (item === row) return
        const destination =
          from < index && index <= to ? index - 1 : to <= index && index < from ? index + 1 : index
        item.style.transform = `translateY(${offsets[destination] - offsets[index]}px)`
      })
      const speed = y < rect.top + 30 ? -8 : y > rect.bottom - 30 ? 8 : 0
      if (speed && list.scrollHeight > list.clientHeight) {
        const old = list.scrollTop
        list.scrollTop += speed
        if (old !== list.scrollTop) frame = requestAnimationFrame(paint)
      }
    }

    function stop(commit = false) {
      listeners.abort()
      cancelAnimationFrame(frame)
      row.classList.remove('lifted')
      list.classList.remove('dragging')
      items.forEach((item) => (item.style.transform = ''))
      if (grip?.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId)
      if (commit && from !== to) move(row, to)
    }

    const abort = () => stop()
    grip.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== event.pointerId) return
        y = e.clientY
        cancelAnimationFrame(frame)
        paint()
      },
      options,
    )
    grip.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerId === event.pointerId) stop(true)
      },
      options,
    )
    grip.addEventListener('lostpointercapture', abort, options)
    grip.addEventListener('pointercancel', abort, options)
    window.addEventListener('blur', abort, options)
    form.closest('dialog')!.addEventListener('close', abort, options)
  })
}
