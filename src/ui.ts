import {
  GripVertical,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  Play,
  BookOpen,
  Users,
  Trophy,
  Crown,
  Smartphone,
  Check,
  ChevronRight,
  RotateCcw,
  History,
  House,
  Eraser,
  ArrowRight,
  UserPlus,
  Layers,
  CheckCheck,
  type IconNode,
} from 'lucide'
import { bonuses, specials, type Kind, type Card } from './game.ts'

const icons = {
  GripVertical,
  ArrowDownUp,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  Play,
  BookOpen,
  Users,
  Trophy,
  Crown,
  Smartphone,
  Check,
  ChevronRight,
  RotateCcw,
  History,
  House,
  Eraser,
  ArrowRight,
  UserPlus,
  Layers,
  CheckCheck,
}
export function icon(name: keyof typeof icons, size = 21) {
  const shape: IconNode = icons[name]
  const svg = shape
    .map(
      ([tag, props]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(props)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return `<svg width="${size}" height="${size}" class="icon ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg>`
}

const symbols = {
  bonus: '<path d="M4 13h24v-6H4zM6 13v14h20V13M16 7v20M16 7C11-5 1 5 11 7M16 7c5-12 15-2 5 0"/>',
  double: '<path d="m3 13 9 9m-9 0 9-9m5-1c0-7 12-7 12 0 0 4-9 7-12 12h12"/>',
  stop: '<path d="M11 3h10l8 8v10l-8 8H11l-8-8V11Z"/><path stroke-width="4" d="M10 16h12"/>',
  fire: '<path d="M14 16C4 11 3 19 3 19M13 18Q6 19 6 26M15 13Q9 2 4 9M18 15Q24 3 29 11M19 18Q27 14 29 22M17 11l1-8M16 21v8M20 21l4 5M24 4v1M3 13v.2"/>',
  transfer: '<path d="M3 10h12M9 4v12m-4 12L27 4M17 23h12"/>',
  straight: '<path d="M12 3 3 29M20 3l9 26M16 5v3m0 5v4m0 6v5"/>',
  clover:
    '<path d="M16 7C12-2 2 4 9 12c-10-4-10 10 0 7-7 9 4 13 7 4 4 9 15 4 7-4 10 3 10-11 0-7 7-8-3-14-7-5Zm0 10q6 6 10 13"/>',
}
export function symbol(kind: Kind) {
  const s = typeof kind === 'number' ? 'bonus' : kind
  return `<span class="symbol ${s}"><svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${symbols[s]}</svg></span>`
}
export const fmt = (n: number) => n.toLocaleString('de-DE')
export const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const label = (k: Kind) =>
  typeof k === 'number'
    ? 'Bonus ' + k
    : {
        double: '×2',
        stop: 'Stop',
        fire: 'Feuerwerk',
        transfer: 'Plus/Minus',
        straight: 'Straße',
        clover: 'Kleeblatt',
      }[k]
export const hint = (k: Kind) =>
  typeof k === 'number'
    ? 'Bei einem Tutto kommen ' + k + ' Punkte dazu.'
    : {
        double:
          'Ein Tutto verdoppelt alle bisherigen Würfelpunkte dieses Zugs. Feste Boni bleiben gleich.',
        stop: 'Der Zug endet. Alle ungesicherten Punkte verfallen.',
        fire: 'Lege alle gültigen Würfel heraus. Würfle auch nach einem Tutto ohne neue Karte weiter. Trage bei der Niete die Summe dieser Karte ein.',
        transfer:
          'Ein Tutto bringt 1.000 Punkte. Alle anderen Führenden verlieren bis zu 1.000 Punkte. Der Mindeststand ist null.',
        straight:
          'Sammle die Zahlen 1 bis 6. Lege pro Wurf mindestens eine neue Zahl heraus. Die volle Straße zählt als Tutto und bringt 2.000 Punkte.',
        clover: 'Zwei Tuttos hintereinander auf dieser Karte gewinnen sofort die Partie.',
      }[k]
export const describe = (c: Card) =>
  label(c.kind) +
  (typeof c.kind === 'number' || c.kind === 'double'
    ? ' · ' + fmt(c.points) + ' gewürfelt' + (c.tutto ? ' · Tutto' : ' · ohne Tutto')
    : c.kind === 'fire'
      ? ' · bis zur Niete'
      : '')

export function rules() {
  return `<div class="rules"><h3>Würfelpunkte</h3>
    <p>Trage pro Karte die Summe der Würfelpunkte ein. Jeder Würfel zählt einmal. Ein Drilling muss aus einem Wurf stammen.</p>
    <div class="values"><span>Einzelne 1</span><b>100</b><span>Einzelne 5</span><b>50</b>
    <span>Drei Einsen</span><b>1.000</b><span>Drei gleiche 2 bis 6</span><b>Augenzahl × 100</b></div>
    <h3>Wie läuft ein Zug?</h3>
    <p>Decke eine Karte auf und würfle mit allen sechs Würfeln. Lege bei jedem Wurf mindestens einen gültigen Würfel oder Drilling heraus. Würfle mit den übrigen weiter oder sichere deine Punkte, sofern die Karte es erlaubt.</p>
    <p>Sind alle sechs Würfel herausgelegt, hast du ein <b>Tutto</b>. Auch eine Straße zählt als Tutto.</p>
    <h3>Wann darf ich eine weitere Karte ziehen?</h3>
    <p>Nach einem Tutto bei Bonus, ×2, Plus/Minus oder Straße kannst du sichern oder eine weitere Karte ziehen. Dann würfelst du wieder mit allen sechs Würfeln. Bei Feuerwerk und Kleeblatt bleibst du auf derselben Karte.</p>
    <p>Bei <b>Stop</b> oder einer <b>Niete</b> verlierst du alle ungesicherten Punkte des laufenden Zugs. Frühere Züge bleiben erhalten. Beim Feuerwerk sichert die Niete den Zuggewinn.</p>
    <h3>Die sieben Karten</h3>
    ${[bonuses[0], ...specials]
      .map(
        (
          k,
        ) => `<div class="rule">${symbol(k)}<div><b>${typeof k === 'number' ? 'Bonus 200 – 600' : label(k)}</b>
    <p>${typeof k === 'number' ? 'Bei Tutto erhältst du zusätzlich den Kartenwert. Ohne Tutto kannst du nur die Würfelpunkte sichern.' : hint(k)}
    ${k === 'double' ? 'Ohne Tutto gibt es keine Verdopplung.' : ''}
    ${k === 'straight' || k === 'transfer' || k === 'clover' ? 'Du darfst nicht vorzeitig aufhören.' : ''}</p></div></div>`,
      )
      .join('')}
    <h3>Spielende</h3><p>Ab 6.000 Punkten spielt ihr die Runde zu Ende, damit alle gleich oft dran waren. Die höchste Punktzahl gewinnt. Bei Gleichstand teilt ihr euch den Sieg.</p>
    <p>In dieser App gelten Abzüge von Plus/Minus erst beim Sichern. Bei ×2 werden feste Kartenwerte separat gezählt.</p>
    <a target="_blank" rel="noopener noreferrer" href="https://abacusspiele.de/wp-content/uploads/2024/08/Tutto2024_Regel_DE_080524_klein.pdf">Originalregeln von ABACUSSPIELE (PDF)</a></div>`
}
