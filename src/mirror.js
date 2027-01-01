// The player, swaying in front of the baobabs. Drag to turn them around.
import * as THREE from 'three'
import { person } from '../kit/person3d.js'
import { dressed, followOutfit } from './wardrobe.js'

export function mirror(holder) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  holder.append(renderer.domElement)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffd9b8', '#7a2f1c', 2))
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.6)
  sun.position.set(-3, 4, 5)
  scene.add(sun)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30)
  camera.position.set(0, 1.5, 5.6)
  camera.lookAt(0, 1.08, 0)
  let you = null
  let turn = 0
  let held = null

  const outfit = followOutfit((skin) => window.Square.wear(skin))
  const size = () => {
    const { clientWidth: w, clientHeight: height } = holder
    renderer.setSize(w, height, false)
    camera.aspect = w / Math.max(1, height)
    camera.updateProjectionMatrix()
  }
  const watch = new ResizeObserver(size)
  watch.observe(holder)
  window.Square.ready().then(async (square) => {
    await window.Square.wear(await dressed())
    you = person(square)
    scene.add(you.body)
  })

  holder.onpointerdown = (e) => { held = { x: e.clientX, turn }; holder.setPointerCapture(e.pointerId) }
  holder.onpointermove = (e) => { if (held) turn = held.turn + (e.clientX - held.x) / 90 }
  holder.onpointerup = holder.onpointercancel = () => { held = null }

  let before = performance.now()
  renderer.setAnimationLoop((now) => {
    if (!held) turn *= Math.exp(-(now - before) / 1600) // let go, and they face you again
    before = now
    if (!you) return
    you.body.rotation.y = turn + Math.sin(now / 1300) * 0.5
    you.pose(now / 1000, 0.12, false)
    renderer.render(scene, camera)
  })

  return () => {
    renderer.setAnimationLoop(null)
    renderer.dispose()
    watch.disconnect()
    outfit.stop()
  }
}
