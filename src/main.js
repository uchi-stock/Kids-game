import './style.css'
import { mountSandMode } from './modes/sandMode.js'
import { mountPendulumMode } from './modes/pendulumMode.js'
import { mountMorseMode } from './modes/morseMode.js'
import { mountMagnetMode } from './modes/magnetMode.js'
import { mountWaterMode } from './modes/waterMode.js'

const MODES = [
  { id: 'sand', label: '砂ステージ', mount: mountSandMode },
  { id: 'pendulum', label: '振り子検証', mount: mountPendulumMode },
  { id: 'morse', label: 'モールス練習', mount: mountMorseMode },
  { id: 'magnet', label: '砂鉄と磁石', mount: mountMagnetMode },
  { id: 'water', label: '水ステージ', mount: mountWaterMode },
]

const app = document.querySelector('#app')
app.innerHTML = `
  <nav id="mode-nav"></nav>
  <div id="mode-container"></div>
`

const nav = app.querySelector('#mode-nav')
const modeContainer = app.querySelector('#mode-container')

let activeMode = null

function switchMode(mode) {
  // 表示中のモードをもう一度押しても作り直さない（砂の配置やモールスの
  // 入力途中など、そのモードの状態が消えてしまうため）
  if (activeMode?.id === mode.id) return
  if (activeMode) activeMode.instance.unmount()
  for (const button of nav.querySelectorAll('button')) {
    button.setAttribute('aria-current', String(button.dataset.modeId === mode.id))
  }
  activeMode = { id: mode.id, instance: mode.mount(modeContainer) }
}

for (const mode of MODES) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = mode.label
  button.dataset.modeId = mode.id
  button.addEventListener('click', () => switchMode(mode))
  nav.appendChild(button)
}

switchMode(MODES[0])
