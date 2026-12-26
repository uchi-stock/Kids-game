import { createIronParticles, stepMagnet, countInRectParticles } from '../sim/magnetSim.js'

const WIDTH = 360
const HEIGHT = 600
const PARTICLE_COUNT = 500
const GOAL_RECT = { x: 0, y: 0, width: 130, height: 130 }
const CLEAR_RATIO = 0.7

/**
 * 「磁石をドラッグして砂鉄をゴールへ集める」ステージ（Kids-game #11）。
 * containerへDOMを構築し、アニメーションループを開始する。
 * 返り値のunmount()で後片付けする。
 */
export function mountMagnetMode(container) {
  container.innerHTML = `
    <div id="stage">
      <canvas id="canvas" width="${WIDTH}" height="${HEIGHT}"></canvas>
      <div id="hud">
        <p id="status">磁石をドラッグして、砂鉄を左上のゴールへ集めよう</p>
      </div>
      <div id="clear-overlay" hidden>
        <p>クリア！🎉</p>
      </div>
    </div>
  `

  const canvas = container.querySelector('#canvas')
  const ctx = canvas.getContext('2d')
  const clearOverlay = container.querySelector('#clear-overlay')

  let particles = createIronParticles(PARTICLE_COUNT, WIDTH, HEIGHT)
  let magnet = null
  let cleared = false
  let disposed = false

  const toCanvasPoint = (event) => {
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }
  const onPointerDown = (event) => {
    magnet = toCanvasPoint(event)
  }
  const onPointerMove = (event) => {
    if (magnet) magnet = toCanvasPoint(event)
  }
  const onPointerUp = () => {
    magnet = null
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)

  function draw() {
    ctx.fillStyle = '#0b1021'
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.fillStyle = 'rgba(80, 200, 255, 0.25)'
    ctx.fillRect(GOAL_RECT.x, GOAL_RECT.y, GOAL_RECT.width, GOAL_RECT.height)
    ctx.fillStyle = '#c8ccd4'
    for (const particle of particles) {
      ctx.fillRect(particle.x, particle.y, 2, 2)
    }
    if (magnet) {
      ctx.fillStyle = '#e5484d'
      ctx.beginPath()
      ctx.arc(magnet.x, magnet.y, 16, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('磁', magnet.x, magnet.y)
    }
  }

  function tick() {
    if (disposed) return
    if (!cleared) {
      particles = stepMagnet(particles, magnet, WIDTH, HEIGHT)
      if (countInRectParticles(particles, GOAL_RECT) >= PARTICLE_COUNT * CLEAR_RATIO) {
        cleared = true
        clearOverlay.hidden = false
      }
    }
    draw()
    requestAnimationFrame(tick)
  }

  draw()
  requestAnimationFrame(tick)

  return {
    unmount() {
      disposed = true
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    },
  }
}
