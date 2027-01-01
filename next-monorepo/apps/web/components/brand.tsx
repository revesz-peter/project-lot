"use client"

import { useCopy } from "./language"
import { useEffect, useId, useRef } from "react"
import { useMotionPreference } from "./use-motion-preference"

export function Logo() {
  return <span className="brand">ingatlan1</span>
}

export function Orb({
  size = 52,
  loading = false,
}: {
  size?: number
  loading?: boolean
}) {
  const gradient = useId()
  return (
    <svg
      className={loading ? "orb spinning" : "orb"}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="-33 -33 66 66"
      fill="none"
      stroke={`url(#${gradient})`}
      strokeWidth={size > 48 ? 1.15 : 1.55}
    >
      <defs>
        <linearGradient id={gradient} x2="100%" y2="100%">
          <stop stopColor="var(--prism-blue)" />
          <stop offset=".5" stopColor="var(--prism-violet)" />
          <stop offset="1" stopColor="var(--prism-pink)" />
        </linearGradient>
      </defs>
      <g>
        {Array.from({ length: 18 }, (_, i) => (
          <g key={i} transform={"rotate(" + i * 10 + ")"}>
            <ellipse
              cx="0"
              cy="0"
              rx={14 + 3 * Math.sin((i * Math.PI) / 9)}
              ry="29"
            />
          </g>
        ))}
      </g>
    </svg>
  )
}

const tau = 2 * Math.PI
const size = 160
const scale = 19
const radius = 0.72

// Wrap rings of dots around a trefoil. Each ring sits in the plane
// perpendicular to the tangent of the curve.
function knot() {
  const rings = []
  for (let i = 0; i < 184; i++) {
    const t = (i * tau) / 184
    const x = Math.sin(t) + 2 * Math.sin(2 * t)
    const y = Math.cos(t) - 2 * Math.cos(2 * t)
    const z = -Math.sin(3 * t)
    const dx = Math.cos(t) + 4 * Math.cos(2 * t)
    const dy = -Math.sin(t) + 4 * Math.sin(2 * t)
    const dz = -3 * Math.cos(3 * t)
    const length = Math.hypot(dx, dy, dz)
    const horizontal = Math.hypot(dx, dy)
    const ux = -dy / horizontal,
      uy = dx / horizontal
    const dots = []
    for (let j = 0; j < 24; j++) {
      const angle = (j * tau) / 24
      const u = Math.cos(angle),
        v = Math.sin(angle) / length
      dots.push({
        x: ux * u - uy * dz * v,
        y: uy * u + ux * dz * v,
        z: horizontal * v,
      })
    }
    rings.push({ x, y, z, dots })
  }
  return rings
}

function renderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!
  context.fillStyle = getComputedStyle(canvas).color
  context.setTransform(3, 0, 0, 3, 0, 0)
  const rings = knot()
  const depth = new Float32Array(size * size)
  const r = radius * scale
  return (pitch: number, yaw: number, roll: number) => {
    const cx = Math.cos(pitch),
      sx = Math.sin(pitch)
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw)
    const cz = Math.cos(roll),
      sz = Math.sin(roll)
    function rotate({ x, y, z }: { x: number; y: number; z: number }) {
      const a = cy * x + sy * z,
        b = cy * z - sy * x
      const c = cx * y - sx * b
      return { x: cz * a - sz * c, y: sz * a + cz * c, z: sx * y + cx * b }
    }
    context.clearRect(0, 0, size, size)
    // Project the tube as overlapping spheres so distant dots disappear
    // behind the nearer strand even when the user turns it on its side.
    depth.fill(-Infinity)
    const centers = rings.map((ring) => {
      const p = rotate(ring)
      const x = size / 2 + p.x * scale,
        y = size / 2 + p.y * scale,
        z = p.z * scale
      for (let j = Math.ceil(y - r); j <= y + r; j++) {
        const w2 = r * r - (j - y) ** 2
        const w = Math.sqrt(w2)
        for (let i = Math.ceil(x - w); i <= x + w; i++) {
          const index = j * size + i
          depth[index] = Math.max(
            depth[index]!,
            z + Math.sqrt(w2 - (i - x) ** 2)
          )
        }
      }
      return { x, y, z }
    })
    rings.forEach((ring, i) => {
      const center = centers[i]!
      for (const dot of ring.dots) {
        const normal = rotate(dot)
        if (normal.z < 0.07) continue
        const x = center.x + normal.x * r,
          y = center.y + normal.y * r,
          z = center.z + normal.z * r
        if (depth[Math.round(y) * size + Math.round(x)]! > z + 2.7) continue
        const light = Math.min(1, Math.max(0, 0.5 + z / 95))
        context.globalAlpha = 0.36 + light * 0.64
        context.beginPath()
        context.arc(
          x,
          y,
          (0.68 + 0.65 * light) * (0.6 + 0.4 * normal.z),
          0,
          tau
        )
        context.fill()
      }
    })
  }
}

export function DotEmblem() {
  const tr = useCopy()

  const canvas = useRef<HTMLCanvasElement>(null)
  const reduce = useMotionPreference(true)
  const tilt = useRef({ x: 0, y: 0, turn: 0 })
  const start = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const element = canvas.current!
    const paint = renderer(element)
    let id = 0,
      time = 0,
      last = 0,
      x = 0,
      y = 0,
      turn = 0
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      time += dt
      const ease = 1 - Math.exp(-dt * 8)
      x += (tilt.current.x - x) * ease
      y += (tilt.current.y - y) * ease
      turn += (tilt.current.turn - turn) * (1 - Math.exp(-dt * 4))
      paint(
        0.24 * Math.sin(time * 0.8) + y,
        0.32 * Math.cos(time * 0.65) + x + turn,
        time * 0.19 - 0.18
      )
      id = requestAnimationFrame(frame)
    }
    paint(0, 0.2, -0.18)
    if (reduce) return
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(id)
      if (entry?.isIntersecting) id = requestAnimationFrame(frame)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
    }
  }, [reduce])

  function reset() {
    start.current = null
    tilt.current.x = tilt.current.y = 0
  }
  return (
    <button
      type="button"
      aria-label={tr("Embléma forgatása")}
      className="dot-emblem"
      disabled={reduce}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const origin = start.current
        const speed = (origin ? 5 : 0.95) / rect.width
        tilt.current.x =
          (e.clientX - (origin?.x ?? rect.left + rect.width / 2)) * speed
        tilt.current.y =
          -(e.clientY - (origin?.y ?? rect.top + rect.height / 2)) * speed
      }}
      onPointerLeave={() => {
        if (!start.current) reset()
      }}
      onPointerUp={(e) => {
        const origin = start.current
        if (
          origin &&
          Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 6
        )
          tilt.current.turn += tau
        reset()
      }}
      onPointerCancel={reset}
      onClick={(e) => {
        if (e.detail === 0) tilt.current.turn += tau
      }}
    >
      <canvas
        aria-hidden="true"
        ref={canvas}
        width={size * 3}
        height={size * 3}
      />
    </button>
  )
}
