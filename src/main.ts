type GameState = 'menu' | 'playing' | 'paused' | 'gameover'

interface Rectangle {
  x: number
  y: number
  w: number
  h: number
}

type Obstacle = Rectangle & { speedOffset: number; color: string }

const canvas = document.getElementById('game') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!

const scoreEl = document.getElementById('score') as HTMLDivElement
const statusEl = document.getElementById('status') as HTMLDivElement

let state: GameState = 'menu'
let dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
let viewWidth = 0
let viewHeight = 0

const player: Rectangle & { vy: number; onGround: boolean } = {
  x: 80,
  y: 0,
  w: 42,
  h: 48,
  vy: 0,
  onGround: false,
}

let gravity = 2200
let jumpVelocity = -820
let groundY = 0
let baseSpeed = 360
let speed = baseSpeed
let maxSpeed = 820
let acceleration = 42
let obstacles: Obstacle[] = []
let spawnTimer = 0
let spawnInterval = 1.1
let score = 0
let highScore = 0
let lastTime = 0

function resize(): void {
  dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
  viewWidth = window.innerWidth
  viewHeight = window.innerHeight
  canvas.width = Math.floor(viewWidth * dpr)
  canvas.height = Math.floor(viewHeight * dpr)
  canvas.style.width = `${viewWidth}px`
  canvas.style.height = `${viewHeight}px`
  groundY = Math.floor(viewHeight * 0.84)
  if (player.y === 0 || state === 'menu') player.y = groundY - player.h
}

function updateOverlay(): void {
  scoreEl.textContent = `${Math.floor(score)}`
  statusEl.textContent =
    state === 'menu'
      ? 'Press Space/Enter or Tap to Start'
      : state === 'paused'
      ? 'Paused (P)'
      : state === 'gameover'
      ? `Game Over — High: ${Math.floor(highScore)} — Press R`
      : ''
}

function resetGame(): void {
  obstacles = []
  score = 0
  speed = baseSpeed
  spawnTimer = 0
  spawnInterval = 1.0
  player.y = groundY - player.h
  player.vy = 0
  player.onGround = true
}

function startGame(): void {
  resetGame()
  state = 'playing'
  updateOverlay()
}

function restartGame(): void {
  startGame()
}

function togglePause(): void {
  if (state === 'playing') state = 'paused'
  else if (state === 'paused') state = 'playing'
  updateOverlay()
}

function jump(): void {
  if (state === 'menu') {
    startGame()
    return
  }
  if (state !== 'playing') return
  if (!player.onGround) return
  player.vy = jumpVelocity
  player.onGround = false
}

function spawnObstacle(): void {
  const heightMin = 38
  const heightMax = Math.max(60, Math.min(120, Math.floor(viewHeight * 0.2)))
  const wMin = 32
  const wMax = 76
  const h = Math.floor(heightMin + Math.random() * (heightMax - heightMin))
  const w = Math.floor(wMin + Math.random() * (wMax - wMin))
  const gap = Math.max(140, Math.min(280, 220 - speed * 0.1))
  const x = viewWidth + Math.random() * gap
  const y = groundY - h
  const color = Math.random() > 0.5 ? '#7dd3fc' : '#a78bfa'
  const speedOffset = Math.random() * 60
  obstacles.push({ x, y, w, h, speedOffset, color })
}

function rectsOverlap(a: Rectangle, b: Rectangle): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  )
}

function update(dt: number): void {
  if (state !== 'playing') return

  speed = Math.min(maxSpeed, speed + acceleration * dt)
  spawnTimer -= dt
  if (spawnTimer <= 0) {
    spawnObstacle()
    const minI = Math.max(0.65, 1.0 - speed / 2200)
    const maxI = Math.max(0.95, 1.32 - speed / 2600)
    spawnInterval = minI + Math.random() * (maxI - minI)
    spawnTimer = spawnInterval
  }

  player.vy += gravity * dt
  player.y += player.vy * dt
  if (player.y >= groundY - player.h) {
    player.y = groundY - player.h
    player.vy = 0
    player.onGround = true
  }

  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const o = obstacles[i]
    o.x -= (speed + o.speedOffset) * dt
    if (o.x + o.w < 0) obstacles.splice(i, 1)
  }

  const playerRect: Rectangle = {
    x: player.x + 6,
    y: player.y + 4,
    w: player.w - 12,
    h: player.h - 8,
  }
  for (const o of obstacles) {
    if (rectsOverlap(playerRect, o)) {
      highScore = Math.max(highScore, Math.floor(score))
      state = 'gameover'
      updateOverlay()
      return
    }
  }

  score += (speed * dt) / 10
  updateOverlay()
}

function drawGround(ctx2d: CanvasRenderingContext2D): void {
  ctx2d.fillStyle = '#0e132a'
  ctx2d.fillRect(0, groundY, viewWidth, viewHeight - groundY)

  const stripeH = 3
  ctx2d.fillStyle = '#1b244a'
  for (let y = groundY + 8; y < viewHeight; y += 10) {
    ctx2d.fillRect(0, y, viewWidth, stripeH)
  }
}

function drawPlayer(ctx2d: CanvasRenderingContext2D): void {
  const bodyColor = '#34d399'
  ctx2d.fillStyle = bodyColor
  ctx2d.fillRect(player.x, player.y, player.w, player.h)
  ctx2d.fillStyle = '#10b981'
  ctx2d.fillRect(player.x + 8, player.y + 8, player.w - 16, player.h - 24)
  ctx2d.fillStyle = '#065f46'
  ctx2d.fillRect(player.x + 10, player.y + player.h - 14, player.w - 20, 10)
}

function drawObstacles(ctx2d: CanvasRenderingContext2D): void {
  for (const o of obstacles) {
    ctx2d.fillStyle = o.color
    ctx2d.fillRect(o.x, o.y, o.w, o.h)
    ctx2d.fillStyle = '#0f172a'
    ctx2d.fillRect(o.x + 4, o.y + 4, Math.max(0, o.w - 8), Math.max(0, o.h - 20))
  }
}

function render(): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, viewWidth, viewHeight)

  const gTop = ctx.createLinearGradient(0, 0, 0, viewHeight)
  gTop.addColorStop(0, '#0b1025')
  gTop.addColorStop(1, '#0b0d1a')
  ctx.fillStyle = gTop
  ctx.fillRect(0, 0, viewWidth, viewHeight)

  drawGround(ctx)
  drawObstacles(ctx)
  drawPlayer(ctx)

  if (state === 'menu') {
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '600 22px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial'
    ctx.textAlign = 'center'
    ctx.fillText('Infinite Runner', viewWidth / 2, viewHeight / 2 - 32)
    ctx.font = '500 16px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial'
    ctx.fillText('Press Space/Enter or Tap to Start', viewWidth / 2, viewHeight / 2 + 4)
    ctx.fillText('Jump: Space/Click • Pause: P • Restart: R', viewWidth / 2, viewHeight / 2 + 26)
  }

  if (state === 'gameover') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)'
    ctx.fillRect(0, 0, viewWidth, viewHeight)
    ctx.fillStyle = '#fde68a'
    ctx.font = '700 24px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial'
    ctx.textAlign = 'center'
    ctx.fillText('Game Over', viewWidth / 2, viewHeight / 2 - 18)
    ctx.fillStyle = '#fef3c7'
    ctx.font = '600 16px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica Neue, Arial'
    ctx.fillText(`Score: ${Math.floor(score)} — High: ${Math.floor(highScore)}`, viewWidth / 2, viewHeight / 2 + 6)
    ctx.fillText('Press R to Restart', viewWidth / 2, viewHeight / 2 + 28)
  }
}

function frame(ts: number): void {
  if (!lastTime) lastTime = ts
  const dt = Math.min(0.05, (ts - lastTime) / 1000)
  lastTime = ts
  if (state !== 'paused') update(dt)
  render()
  requestAnimationFrame(frame)
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault()
    jump()
  } else if (e.code === 'Enter') {
    e.preventDefault()
    if (state === 'menu') startGame()
  } else if (e.code === 'KeyP') {
    e.preventDefault()
    if (state === 'playing' || state === 'paused') togglePause()
  } else if (e.code === 'KeyR') {
    e.preventDefault()
    restartGame()
  }
})

canvas.addEventListener('pointerdown', () => {
  if (state === 'menu') startGame()
  else if (state === 'gameover') restartGame()
  else jump()
})

window.addEventListener('resize', () => {
  resize()
})

resize()
updateOverlay()
requestAnimationFrame(frame)


