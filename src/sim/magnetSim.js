// 砂鉄＋磁石の簡易粒子シミュレーション（Kids-game #11）。
// 砂鉄の粒は磁石へ引き寄せられ、近づくほど強く、磁石のすぐ近くでは止まる。

export function createIronParticles(count, width, height, random = Math.random) {
  return Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    vx: 0,
    vy: 0,
  }))
}

/**
 * 1ステップ分、粒を磁石へ引き寄せる。元の配列は変更せず新しい配列を返す。
 * magnet が null（磁石が置かれていない）なら減速だけして止まる。
 */
export function stepMagnet(particles, magnet, width, height) {
  return particles.map((particle) => {
    let { x, y, vx, vy } = particle
    if (magnet) {
      const dx = magnet.x - x
      const dy = magnet.y - y
      const distance = Math.hypot(dx, dy)
      if (distance > 4) {
        const force = Math.min(1.2, 30 / (distance + 20))
        vx += (dx / distance) * force
        vy += (dy / distance) * force
      }
    }
    vx *= 0.86
    vy *= 0.86
    x = Math.min(Math.max(x + vx, 0), width - 1)
    y = Math.min(Math.max(y + vy, 0), height - 1)
    return { x, y, vx, vy }
  })
}

export function countInRectParticles(particles, rect) {
  return particles.filter(
    (particle) =>
      particle.x >= rect.x &&
      particle.x < rect.x + rect.width &&
      particle.y >= rect.y &&
      particle.y < rect.y + rect.height,
  ).length
}
