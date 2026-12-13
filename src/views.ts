import {
  GOAL,
  bonuses,
  specials,
  preview,
  standings,
  canContinue,
  canSave,
  acceptsPoints,
  type Game,
  type Card,
} from './game.ts'
import { icon, label, symbol, hint, fmt, describe, esc } from './ui.ts'
import type { Session } from './storage.ts'

const nav = (action: string, name: string, right = 'rules') => `<header>
  <button class="round" data-act="${action}" aria-label="${action === 'home' ? 'Startseite' : 'Zurück'}">${icon(action === 'home' ? 'House' : 'ArrowLeft')}</button>
  <h1>${name}</h1>
  <button class="round" data-act="${right}" aria-label="${right === 'rules' ? 'Spielregeln' : 'Spielübersicht'}">${icon(right === 'rules' ? 'BookOpen' : 'X')}</button>
</header>`
export function home({ game, setup }: Session) {
  const end = game && standings(game).finished
  return `<div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="home">
    <div class="identity">
      <img src="./dice.webp" width="800" height="533" alt="" class="hero">
      <h1>TUTTO<span>Calculator</span></h1>
    </div>
    <div class="facts">${icon('Users', 19)} 2–10 Spieler <i></i> ${icon('Trophy', 18)} 6.000 Punkte</div>
    <div class="homeButtons">
      ${game ? `<button class="primary" data-act="resume">${icon(end ? 'Trophy' : 'Play')} ${end ? 'Ergebnis ansehen' : 'Spiel fortsetzen'}</button>` : ''}
      <button class="${game ? 'secondary' : 'primary'}" data-act="new">${icon('Plus', 24)} ${setup?.some(Boolean) ? 'Spiel vorbereiten' : 'Neues Spiel'}</button>
      <button class="${game ? 'plain' : 'secondary'}" data-act="rules">${icon('BookOpen')} Spielregeln</button>
    </div>
    <button class="install plain" data-act="install">${icon('Smartphone', 17)} App installieren</button>
    </div>`
}
export function setupView(names: string[]) {
  return `${nav('back', 'Neues Spiel')}
  <section class="setup"><h2>Wer spielt mit?</h2>
  <p>Trage euch in Sitzreihenfolge ein. Die erste Person beginnt.</p>
  <form id="names">
    ${names
      .map(
        (name, i) => `<div class="nameRow">
      <span class="number">${i + 1}</span>
      <input autocomplete="off" enterkeyhint="${i === names.length - 1 ? 'done' : 'next'}" maxlength="24" data-index="${i}" placeholder="Spieler ${i + 1}" aria-label="Spieler ${i + 1}" value="${esc(name)}">
      <button type="button" class="mini" aria-label="Platz ${i + 1} nach oben" data-act="up:${i}" ${!i ? 'disabled' : ''}>${icon('ArrowUp', 18)}</button>
      <button type="button" class="mini" aria-label="Platz ${i + 1} nach unten" data-act="down:${i}" ${i === names.length - 1 ? 'disabled' : ''}>${icon('ArrowDown', 18)}</button>
      ${names.length > 2 ? `<button type="button" class="mini remove" aria-label="Platz ${i + 1} entfernen" data-act="remove:${i}">${icon('X', 19)}</button>` : ''}
    </div>`,
      )
      .join('')}
    ${names.length < 10 ? `<button type="button" class="add" data-act="add">${icon('UserPlus')} Spieler hinzufügen</button>` : ''}
    <div class="dock"><button class="primary" type="submit">Spiel starten ${icon('ArrowRight')}</button></div>
  </form></section>`
}

export function board(game: Game, flash = false) {
  const { names, draft } = game
  const {
    scores,
    history,
    player,
    round,
    leaders,
    finalRound,
    remaining,
    available,
    order: seats,
    finished,
    instant,
    winners,
  } = standings(game)
  const playing = draft.card || draft.chain.length
  const order = [...seats]
  if (finished) order.sort((a, b) => (a === instant ? -1 : b === instant ? 1 : scores[b] - scores[a]))
  return `${nav('home', 'TUTTO')}
    ${
      finished
        ? `<section class="victory">${icon('Trophy', 46)}
    <div class="kicker">${instant !== undefined ? 'Kleeblatt · Sofortsieg' : winners.length > 1 ? 'Geteilter Sieg' : 'Spielende'}</div>
    <h2>${winners.map((i) => esc(names[i])).join(' & ')} ${winners.length > 1 ? 'gewinnen' : 'gewinnt'}!</h2></section>`
        : ''
    }
    <div class="meta"><h2>Runde ${round}</h2><span>${icon('Trophy', 18)} Ziel ${fmt(GOAL)}</span></div>
    ${finalRound && !finished ? '<p class="notice">Letzte Runde · Noch ' + remaining + ' ' + (remaining === 1 ? 'Zug' : 'Züge') + '</p>' : ''}
    ${
      finished
        ? ''
        : `<div class="boardTools">
      <span>${available.length > 1 ? 'Zum Wechseln antippen' : 'Letzter Spieler'}</span>
      <button data-act="edit" aria-haspopup="dialog">${icon('ArrowDownUp', 16)} Reihenfolge</button>
    </div>`
    }
    <div class="list">
    ${order
      .map((i, pos) => {
        const active = !finished && player === i
        const last = history.findLast((e) => e.player === i)
        const leading = finished ? winners.includes(i) : leaders.includes(i) && scores[i] > 0
        const rank = finished
          ? order.findIndex((p) => scores[p] === scores[i] && (p === instant) === (i === instant)) + 1
          : i + 1
        const selectable = available.includes(i)
        const tag = selectable ? 'button' : 'div'
        const status = active
          ? 'Am Zug'
          : !selectable && !finished
            ? 'Fertig'
            : game.paused?.[i] && !finished
              ? 'Zug pausiert'
              : i === instant
                ? 'Kleeblatt'
                : last
                  ? 'Letzter Zug ' + (last.delta[i] > 0 ? '+' : '') + fmt(last.delta[i])
                  : 'Noch kein Zug'
        const action = active ? esc(names[i]) + ' · Zug eingeben' : 'Zu ' + esc(names[i]) + ' wechseln'
        return `<${tag} class="player ${active ? 'active' : ''}" ${active ? 'aria-current="true"' : ''}
        ${selectable ? `data-act="${active ? 'turn' : 'select:' + i}" aria-label="${action}" aria-description="${fmt(scores[i])} Punkte, ${status}"` : ''}>
        <span class="number">${active ? icon('Play', 17) : finished ? rank : pos + 1}</span>
        <span class="playerInfo"><strong>${esc(names[i])} ${leading ? icon('Crown', 18) : ''}</strong>
        <small>${status}</small></span>
        <b class="${flash && history.at(-1)?.delta[i] ? 'pop' : ''}">${fmt(scores[i])}</b>
      </${tag}>`
      })
      .join('')}</div>
    <div class="dock">
      ${
        finished
          ? `<button class="primary" data-act="rematch">${icon('RotateCcw')} Revanche</button>`
          : `<button class="primary" data-act="turn">${icon(playing ? 'Play' : 'Plus')} Eintragen für ${esc(names[player])}</button>`
      }
      <div class="actions"><button class="plain" data-act="undo" ${!history.length ? 'disabled' : ''}>${icon('RotateCcw', 18)} Rückgängig</button>
      <button class="plain" data-act="history">${icon('History', 19)} Verlauf</button></div>
    </div>`
}

export function playerEditor(game: Game) {
  const { order, player, available, finalRound } = standings(game)
  return `<form id="players">
    <p>Tippe auf den Kreis, um zu wählen, wer dran ist. Mit Griff und Pfeilen änderst du die Reihenfolge.</p>
    ${finalRound ? '<small>In der Schlussrunde kannst du nur Personen mit offenen Zügen auswählen oder verschieben.</small>' : ''}
    <div class="seats" role="group" aria-label="Wer ist am Zug?">
      ${order
        .map((id, pos) => {
          const slot = available.indexOf(id)
          const movable = slot >= 0 && available.length > 1
          return `<div class="seat" data-seat="${id}">
        ${movable ? `<span class="grip" aria-hidden="true">${icon('GripVertical', 22)}</span>` : ''}
        <label class="seatChoice">
          <input type="radio" name="active" value="${id}" aria-label="${esc(game.names[id])} am Zug" ${id === player ? 'checked' : ''} ${slot < 0 ? 'disabled' : ''}>
          <span aria-hidden="true">${icon('Check', 16)}</span>
        </label>
        <input type="text" aria-label="Name auf Platz ${pos + 1}" maxlength="24" autocomplete="off" value="${esc(game.names[id])}">
        ${
          movable
            ? `<button class="mini" type="button" data-shift="-1" aria-label="Platz ${pos + 1} nach oben" ${slot === 0 ? 'disabled' : ''}>${icon('ArrowUp', 18)}</button>
          <button class="mini" type="button" data-shift="1" aria-label="Platz ${pos + 1} nach unten" ${slot === available.length - 1 ? 'disabled' : ''}>${icon('ArrowDown', 18)}</button>`
            : '<small>Fest</small>'
        }
      </div>`
        })
        .join('')}
    </div>
    <div class="editActions"><button type="button" data-act="close">Abbrechen</button>
      <button type="submit" class="primary">${icon('Check', 18)} Speichern</button></div>
  </form>`
}

function amount(c: Card) {
  return `<div class="amount">
    <div class="pointHeader"><label for="points">${c.kind === 'fire' ? 'Würfelpunkte bis zur Niete' : 'Erwürfelte Punkte'}</label>
    <div class="sign" role="group" aria-label="Schnelltasten">
      <button data-act="addPoints" aria-label="Punkte addieren" aria-pressed="true">+</button>
      <button data-act="subtractPoints" aria-label="Punkte abziehen" aria-pressed="false">−</button>
    </div></div>
    <div class="pointInput"><input id="points" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="0" value="${c.points || ''}">
    <button class="mini" data-act="clear" aria-label="Eingabe löschen">${icon('Eraser')}</button></div>
    <div class="quick">${[50, 100, 200, 300, 500, 1000].map((n) => `<button data-act="step:${n}">+${fmt(n)}</button>`).join('')}</div>
    ${c.kind === 'fire' ? '' : `<label class="toggle"><input id="tutto" type="checkbox" ${c.tutto ? 'checked' : ''}><span>${icon('Check', 18)}</span>Tutto erreicht</label>`}
  </div>`
}

export function calculation(game: Game) {
  const { chain, card: c } = game.draft
  if (!c) return ''
  const { scores, player } = standings(game)
  const before = preview(chain, scores, player).total
  const { total, costs } = preview([...chain, c], scores, player)
  const loss = c.kind === 'stop'
  const roll = acceptsPoints(c.kind)
  const bonus = total - before - (roll ? c.points : 0)
  return `<div class="calc">
    ${before ? `<div>Bisher im Zug <b>${fmt(before)}</b></div>` : ''}
    ${roll ? `<div>Würfelpunkte <b>${fmt(c.points)}</b></div>` : ''}
    ${bonus ? `<div>${c.kind === 'double' ? 'Verdopplung' : typeof c.kind === 'number' ? 'Bonus' : label(c.kind)} <b>+${fmt(bonus)}</b></div>` : ''}
    ${!loss ? costs.map((n, i) => (n ? `<div>Abzug für ${esc(game.names[i])} <b>−${fmt(n)}</b></div>` : '')).join('') : ''}
    ${c.points % 50 ? '<p class="error">Bitte in 50er-Schritten eingeben.</p>' : ''}
    <div class="sum">${roll || loss ? 'Zuggewinn' : 'Bei Erfolg'} <b>${fmt(loss ? 0 : total)}</b></div>
    </div>`
}
export function turnView(game: Game) {
  const { scores, player } = standings(game)
  const { chain, card: c } = game.draft
  const prior = preview(chain, scores, player)
  const head = nav('back', esc(game.names[player]) + ' ist dran', 'board')
  if (!c)
    return `${head}
    <div class="pick">
      ${chain.length ? `<p class="notice">Im Zug · ${fmt(prior.total)} Punkte</p>` : ''}
      <h2>${chain.length ? 'Weitere Karte' : 'Welche Karte?'}</h2>
      <h3>Bonuskarten</h3>
      <div class="bonuses">${bonuses.map((k) => `<button aria-label="Bonus ${k}" data-act="pick:${k}">${symbol(k)}${k}</button>`).join('')}</div>
      <h3>Sonderkarten</h3>
      <div class="specials">${specials.map((k) => `<button data-act="pick:${k}">${symbol(k)}${k === 'double' ? 'Doppelt' : label(k)}</button>`).join('')}</div>
      ${chain.length ? `<button class="plain" data-act="back">${icon('RotateCcw', 18)} Letzte Karte bearbeiten</button>` : ''}
    </div>`
  const stop = c.kind === 'stop',
    clover = c.kind === 'clover',
    fire = c.kind === 'fire'
  return `${head}
    <section class="paper">
      <h2>${symbol(c.kind)} ${c.kind === 'double' ? 'Doppelt' : label(c.kind)}</h2><p>${hint(c.kind)}</p>
      ${acceptsPoints(c.kind) ? amount(c) : ''}
      ${
        clover
          ? `<p class="notice">${c.tutto ? '1 von 2 Tuttos erreicht' : '0 von 2 Tuttos erreicht'}</p>`
          : `<div id="calc" aria-live="polite">${calculation(game)}</div>`
      }
    </section>
    <div class="choices">
    ${
      clover
        ? `<button class="primary" data-act="clover">${icon('CheckCheck')}${c.tutto ? 'Zweites Tutto · Sieg' : 'Erstes Tutto'}</button>
    ${c.tutto ? '<button class="secondary" data-act="resetClover">Erstes Tutto zurücknehmen</button>' : ''}`
        : stop
          ? `<button class="primary" data-act="stop">Zug beenden · 0 Punkte</button>`
          : `<button class="primary" data-act="save" ${canSave(c) ? '' : 'disabled'}>${icon('Check')} ${fire ? 'Niete · Punkte sichern' : acceptsPoints(c.kind) ? 'Punkte sichern' : c.kind === 'straight' ? 'Straße sichern' : 'Tutto sichern'}</button>
    ${!fire ? `<button class="secondary" data-act="next" ${canContinue(c) ? '' : 'disabled'}>${icon('Layers')} Weitere Karte</button>` : ''}`
    }
    ${!stop && !fire ? '<button class="miss" data-act="miss">Niete · 0 Punkte</button>' : ''}
    </div>`
}

export function historyView(game: Game) {
  const { scores, history, round } = standings(game)
  const rows = Array.from({ length: Math.max(round, ...history.map((e) => e.round)) }, () =>
    game.names.map(() => null as number | null),
  )
  for (const entry of history) {
    const row = rows[entry.round - 1]
    entry.delta.forEach((amount, i) => {
      if (amount || entry.player === i) row[i] = (row[i] ?? 0) + amount
    })
  }
  return `${nav('board', 'Spielverlauf')}
    <div class="tableWrap"><table>
    <thead><tr><th>Runde</th>${game.names.map((name) => '<th>' + esc(name) + '</th>').join('')}</tr></thead>
    <tbody>${rows.map((row, r) => `<tr><th>${r + 1}</th>${row.map((total) => '<td>' + (total === null ? '–' : fmt(total)) + '</td>').join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th>Gesamt</th>${scores.map((n) => '<td>' + fmt(n) + '</td>').join('')}</tr></tfoot>
    </table></div>
    <p>Die Rundenwerte enthalten alle Plus/Minus-Abzüge.</p>
    <h2>Einzelne Züge</h2>
    ${!history.length ? '<p>Noch keine Züge eingetragen.</p>' : ''}
    <div class="entries">${history
      .map((e) => {
        const title = { miss: 'Niete', stop: 'Stop', win: 'Sofortsieg', save: 'Gesichert' }[e.result]
        return `<details><summary><span>R${e.round}</span> <strong>${esc(game.names[e.player])}</strong>
        <b>${e.result === 'save' ? '+' + fmt(e.delta[e.player]) : title}</b>${icon('ChevronRight', 18)}</summary>
        <div class="calc">${e.steps.map((s) => `<div>${describe(s.card)} <b>+${fmt(s.gain)}</b></div>`).join('')}
        ${e.result !== 'save' ? `<div>${label(e.cards.at(-1)!.kind)} · ${title}<b>0</b></div>` : ''}
        ${e.delta.map((n, i) => (n < 0 ? `<div>Abzug für ${esc(game.names[i])} <b>${fmt(n)}</b></div>` : '')).join('')}
        <div class="sum">Zuggewinn <b>${fmt(e.delta[e.player])}</b></div></div></details>`
      })
      .reverse()
      .join('')}</div>`
}
