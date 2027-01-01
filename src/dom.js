// A tiny way to make elements: h('button.go', { onclick }, 'Play').
export function h(name, props = {}, ...children) {
  const [tag, ...classes] = name.split('.')
  const element = document.createElement(tag || 'div')
  if (classes.length) element.className = classes.join(' ')
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key in element && key !== 'list' && typeof value !== 'string') element[key] = value
    else if (key === 'text') element.textContent = value
    else element.setAttribute(key, value === true ? '' : value)
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false))
  return element
}
