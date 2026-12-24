// Enhance native links only. Older browsers retain the light DOM directory.
(() => {
  const host = document.getElementById('perspectives')
  const root = host?.shadowRoot
  if (!root) return
  const scene = root.querySelector('#scene')
  const directory = root.querySelector('#directory')
  const toggle = root.querySelector('button')
  toggle.hidden = false
  toggle.onclick = () => {
    scene.hidden = !scene.hidden
    directory.hidden = !scene.hidden
    toggle.textContent = scene.hidden ? 'Spatial view' : 'List view'
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const cards = [...root.querySelectorAll('.print')]
  const depths = () => cards.map(card => parseFloat(getComputedStyle(card).getPropertyValue('--z')) || 0)
  let z = depths()
  function light(index) {
    cards.forEach((card, i) => {
      root.querySelectorAll('.b' + i).forEach(path => path.classList.toggle('hot', i === index))
      card.style.setProperty('--lift', !motion.matches && i === index ? '44px' : '0px')
    })
  }
  cards.forEach((card, i) => {
    card.onfocus = card.onpointerenter = () => light(i)
    card.onblur = card.onpointerleave = () => light(-1)
  })
  function camera(x, y) {
    cards.forEach((card, i) => card.style.setProperty('--travel', z[i] * x * .21 + 'px'))
    scene.style.setProperty('--rx', x * 8 + 'deg')
    scene.style.setProperty('--ry', y * 5 + 'deg')
  }
  scene.onpointermove = event => {
    if (motion.matches) return
    const box = scene.getBoundingClientRect()
    camera((event.clientX - box.left) / box.width - .5, .5 - (event.clientY - box.top) / box.height)
  }
  scene.onpointerleave = () => camera(0, 0)
  addEventListener('resize', () => { z = depths() })
  motion.addEventListener('change', () => { light(-1); camera(0, 0) })
  if (motion.matches) toggle.click()
})()

