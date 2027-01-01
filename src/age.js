// The door. Shown once per browser, in the language the visitor picks.
import { h } from './dom.js'
import { lang, setLang, t } from './text.js'

export function askAge() {
  if (localStorage.getItem('adult') === 'yes') return
  const dialog = h('dialog.sheet.door', {})
  dialog.oncancel = (e) => e.preventDefault()
  const draw = (out = false) => {
    const words = t()
    dialog.replaceChildren(
      h('img.face', { src: '/art/face.webp', alt: '' }),
      h('div.langs', {}, ...[['en', 'English'], ['es', 'Español']].map(([code, name]) => h('button', { 'aria-pressed': String(lang() === code), text: name, onclick: () => { setLang(code); draw() } }))),
      h('h2', { text: words.ageTitle }),
      h('p', { text: out ? words.ageOut : words.ageLead }),
      out ? '' : h('div.row', {},
        h('button.scale', { text: words.ageYes, onclick: () => { localStorage.setItem('adult', 'yes'); dialog.close(); dialog.remove() } }),
        h('button.bark', { text: words.ageNo, onclick: () => draw(true) })))
  }
  draw()
  document.body.append(dialog)
  dialog.showModal()
}
