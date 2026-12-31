"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { Player, ScoreTableRow } from "../types/game"

// Same look as the "Season progress" charts on sundaybrosclub.com: smooth 3px lines without dots, hairline
// horizontal grid, Geist Mono ticks. The first three colors are the club's own; the other three were picked so
// that neighbours stay apart, also for color-blind players. A color belongs to a player, not to a place in the ranking.
const LINE_COLORS = ["#FF4D6D", "#4C8DFF", "#3DF5A0", "#FFC247", "#C7A6FF", "#FF8A3D"]
const GRID = "#22252C"
const ZERO_LINE = "#3A3E47"
const CURSOR = "#2E323B"
const TICK = "#9A9DA6"
const SURFACE = "#121419"
const MARGIN = { top: 14, right: 14, bottom: 24, left: 42 }

// Some accounts have a permanent color (the first three). At a table with any of them the others get the remaining
// colors, so that e.g. red always means the same person; without them colors simply go by seat.
function assignColors(players: Player[]): string[] {
  const taken = new Set<number>()
  const slots = players.map(({ chartColor }) => {
    if (chartColor === undefined || !LINE_COLORS[chartColor] || taken.has(chartColor)) return null
    taken.add(chartColor)
    return chartColor
  })
  const free = (taken.size ? [3, 4, 5, 0, 1, 2] : [0, 1, 2, 3, 4, 5]).filter((i) => !taken.has(i))
  return slots.map((slot) => LINE_COLORS[slot ?? free.shift() ?? 0])
}

interface ScoreChartProps {
  players: Player[] // in seat order
  rounds: ScoreTableRow[] // finished rounds only
  totalRounds: number
  currentPlayerName: string | null
  roundText: string
  emptyText: string
  ariaLabel: string
  className?: string
}

type Point = [number, number]

// Smooth line that never overshoots the data (monotone cubic, like the "monotone" curve on the club site)
function monotonePath(pts: Point[]): string {
  const n = pts.length
  if (n < 2) return ""
  const slope = pts.slice(1).map(([x, y], i) => (y - pts[i][1]) / (x - pts[i][0]))
  const tangent = pts.map((_, i) => {
    if (i === 0) return slope[0]
    if (i === n - 1) return slope[n - 2]
    const [a, b] = [slope[i - 1], slope[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const [[x0, y0], [x1, y1]] = [pts[i], pts[i + 1]]
    const h = (x1 - x0) / 3
    d += `C${x0 + h},${y0 + tangent[i] * h} ${x1 - h},${y1 - tangent[i + 1] * h} ${x1},${y1}`
  }
  return d
}

function niceStep(range: number, count: number): number {
  const raw = Math.max(range / count, 1)
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const factor = [1, 2, 5, 10].find((f) => f * pow >= raw) ?? 10
  return factor * pow
}

export default function ScoreChart({
  players, rounds, totalRounds, currentPlayerName, roundText, emptyText, ariaLabel, className = "",
}: ScoreChartProps) {
  const plotRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [active, setActive] = useState<number | null>(null) // round under the pointer
  const [focused, setFocused] = useState<string | null>(null) // player hovered in the legend
  const last = rounds.length
  const isEmpty = last === 0

  useEffect(() => {
    const el = plotRef.current
    if (!el) return
    // clientWidth is in the layout's own pixels, whatever zoom the game layout has
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isEmpty])

  // On touch the tooltip stays after the finger is lifted; a tap elsewhere closes it
  useEffect(() => {
    if (active === null) return
    const close = (e: PointerEvent) => { if (!plotRef.current?.contains(e.target as Node)) setActive(null) }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [active])

  // Everyone starts from 0 before the first round
  const series = useMemo(
    () => {
      const colors = assignColors(players)
      return players.map((player, i) => {
        const values = [0]
        rounds.forEach((r) => values.push(r.scores[player.name]?.cumulativePoints ?? values[values.length - 1]))
        return { name: player.name, color: colors[i], values }
      })
    },
    [players, rounds],
  )

  if (isEmpty) {
    return <p className={`m-0 flex items-center justify-center text-center px-6 text-sm text-bp-dim ${className}`}>{emptyText}</p>
  }

  const all = series.flatMap((s) => s.values)
  const [minValue, maxValue] = [Math.min(...all), Math.max(...all)]
  const yStep = niceStep(maxValue - minValue, 5)
  const yMin = Math.floor(minValue / yStep) * yStep
  const yMax = Math.max(yMin + yStep, Math.ceil(maxValue / yStep) * yStep)
  const yTicks = Array.from({ length: Math.round((yMax - yMin) / yStep) + 1 }, (_, i) => yMin + i * yStep)
  // The axis grows with the game, so the first rounds aren't squeezed into a corner
  const xMax = Math.max(last, Math.min(totalRounds, 10))
  const xStep = Math.ceil(xMax / 10)
  const xTicks = Array.from({ length: Math.floor(xMax / xStep) + 1 }, (_, i) => i * xStep)

  const plotW = Math.max(0, size.w - MARGIN.left - MARGIN.right)
  const plotH = Math.max(0, size.h - MARGIN.top - MARGIN.bottom)
  const x = (round: number) => MARGIN.left + (round / xMax) * plotW
  const y = (value: number) => MARGIN.top + (1 - (value - yMin) / (yMax - yMin)) * plotH
  const shown = active === null ? null : Math.min(active, last)

  const byScore = (round: number) => [...series].sort((a, b) => b.values[round] - a.values[round])
  // Your line is drawn last, on top of the others
  const drawOrder = [...series].sort((a, b) => Number(a.name === currentPlayerName) - Number(b.name === currentPlayerName))

  const pickRound = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !plotW) return
    const px = ((e.clientX - rect.left) / rect.width) * size.w
    setActive(Math.min(last, Math.max(0, Math.round(((px - MARGIN.left) / plotW) * xMax))))
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setActive(null)
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    setActive((v) => Math.min(last, Math.max(0, (v ?? last) + (v === null ? 0 : step))))
  }

  return (
    <div className={`flex flex-col min-h-0 ${className}`}>
      <div
        ref={plotRef}
        role="img"
        tabIndex={0}
        aria-label={ariaLabel}
        className="relative flex-1 min-h-0 outline-none focus-visible:ring-1 ring-inset ring-bp-muted"
        style={{ touchAction: "pan-y" }}
        onPointerMove={pickRound}
        onPointerDown={pickRound}
        onPointerLeave={(e) => { if (e.pointerType !== "touch") setActive(null) }}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
      >
        {plotW > 0 && plotH > 0 && (
          <svg width={size.w} height={size.h} className="absolute inset-0 block" aria-hidden="true">
            {yTicks.map((v) => (
              <g key={v}>
                <line x1={MARGIN.left} x2={size.w - MARGIN.right} y1={y(v)} y2={y(v)} stroke={v === 0 && yMin < 0 ? ZERO_LINE : GRID} strokeWidth={1} />
                <text x={MARGIN.left - 8} y={y(v)} dy="0.35em" textAnchor="end" fill={TICK} fontSize={11} className="font-mono tabular-nums">{v}</text>
              </g>
            ))}
            {xTicks.map((r) => (
              <text key={r} x={x(r)} y={size.h - 7} textAnchor="middle" fill={TICK} fontSize={11} className="font-mono tabular-nums">{r}</text>
            ))}
            {shown !== null && <line x1={x(shown)} x2={x(shown)} y1={MARGIN.top} y2={MARGIN.top + plotH} stroke={CURSOR} strokeWidth={1.5} />}
            {drawOrder.map((s) => (
              <g key={s.name} opacity={focused && focused !== s.name ? 0.2 : 1} className="transition-opacity">
                <path d={monotonePath(s.values.map((v, r) => [x(r), y(v)] as Point))} fill="none" stroke={s.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={x(shown ?? last)} cy={y(s.values[shown ?? last])} r={4.5} fill={s.color} stroke={SURFACE} strokeWidth={2} />
              </g>
            ))}
          </svg>
        )}

        {shown !== null && (
          <div
            className="absolute z-10 pointer-events-none rounded-xl border border-bp-strong bg-bp-surface2 px-3 py-2 font-mono text-[13px] leading-5 shadow-lg max-w-[190px]"
            // On the side of the cursor that has more room
            style={x(shown) > size.w / 2 ? { top: 8, right: size.w - x(shown) + 12 } : { top: 8, left: x(shown) + 12 }}
          >
            <div className="text-[11px] text-bp-muted uppercase tracking-[0.06em]">{roundText} {shown}</div>
            {byScore(shown).map((s) => (
              <div key={s.name} className="flex items-center gap-2">
                <span className="w-3 h-[3px] rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-bp-text font-medium tabular-nums">{s.values[shown]}</span>
                <span className="text-bp-muted truncate font-sans">{s.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legend: current standings */}
      <ul className="m-0 px-3.5 py-3 list-none grid grid-cols-2 gap-x-5 gap-y-1.5 border-t border-bp-border">
        {byScore(last).map((s) => (
          <li
            key={s.name}
            className="flex items-center gap-2 min-w-0 text-[13px]"
            onPointerEnter={(e) => { if (e.pointerType !== "touch") setFocused(s.name) }}
            onPointerLeave={() => setFocused(null)}
          >
            <span className="w-4 h-[3px] rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
            <span className={`truncate min-w-0 flex-1 ${s.name === currentPlayerName ? "text-bp-text font-semibold" : "text-bp-text2"}`} title={s.name}>{s.name}</span>
            <span className="font-mono tabular-nums text-bp-text">{s.values[last]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
