import { useEffect, useRef } from 'react'

interface AnalogClockProps { progress: number }
const CENTER = 100
const PROGRESS_RADIUS = 94
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS

const TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = index * 6
  const major = index % 5 === 0
  const inner = major ? 78 : 83
  const outer = 88
  const radians = ((angle - 90) * Math.PI) / 180
  return {
    index,
    major,
    x1: CENTER + inner * Math.cos(radians),
    y1: CENTER + inner * Math.sin(radians),
    x2: CENTER + outer * Math.cos(radians),
    y2: CENTER + outer * Math.sin(radians),
  }
})

const NUMERALS = [
  { value: '12', angle: 0 },
  { value: '3', angle: 90 },
  { value: '6', angle: 180 },
  { value: '9', angle: 270 },
]

export function AnalogClock({ progress }: AnalogClockProps) {
  const secondRef = useRef<SVGLineElement>(null)
  const minuteRef = useRef<SVGLineElement>(null)
  const hourRef = useRef<SVGLineElement>(null)

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timeout = 0

    const update = () => {
      const now = new Date()
      const seconds = now.getSeconds()
      const minutes = now.getMinutes() + seconds / 60
      const hours = (now.getHours() % 12) + minutes / 60
      secondRef.current?.setAttribute('transform', 'rotate(' + seconds * 6 + ' ' + CENTER + ' ' + CENTER + ')')
      minuteRef.current?.setAttribute('transform', 'rotate(' + minutes * 6 + ' ' + CENTER + ' ' + CENTER + ')')
      hourRef.current?.setAttribute('transform', 'rotate(' + hours * 30 + ' ' + CENTER + ' ' + CENTER + ')')
      const interval = motionPreference.matches ? 1000 : 50
      timeout = window.setTimeout(update, interval - (Date.now() % interval))
    }

    const onMotionPreferenceChange = () => {
      window.clearTimeout(timeout)
      update()
    }

    update()
    motionPreference.addEventListener('change', onMotionPreferenceChange)
    return () => {
      window.clearTimeout(timeout)
      motionPreference.removeEventListener('change', onMotionPreferenceChange)
    }
  }, [])

  const safeProgress = Math.max(0, Math.min(1, progress))
  const dashOffset = PROGRESS_CIRCUMFERENCE * (1 - safeProgress)

  return (

    <div className="flex flex-col items-center">
      <div className="aspect-square w-[clamp(190px,38vw,252px)] max-[680px]:w-[min(70vw,252px)]" role="img" aria-label="ساعة بعقارب توضح الوقت">
        <svg viewBox="0 0 200 200" className="block size-full overflow-visible" aria-hidden="true">
          <circle cx={CENTER} cy={CENTER} r={PROGRESS_RADIUS} className="fill-none stroke-border [stroke-width:3]" />
          <circle
            cx={CENTER}
            cy={CENTER}
            r={PROGRESS_RADIUS}
            className="fill-none stroke-brand [stroke-width:3] [stroke-linecap:round] [transition:stroke-dashoffset_.7s_linear,stroke_.3s_ease]"
            strokeDasharray={PROGRESS_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform={'rotate(-90 ' + CENTER + ' ' + CENTER + ')'}
          />
          <circle cx={CENTER} cy={CENTER} r="72" className="fill-surface-2" />
          <circle cx={CENTER} cy={CENTER} r="72" className="fill-none stroke-border [stroke-width:1]" />
          {TICKS.map((tick) => (
            <line
              key={tick.index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              className={tick.major
                ? 'stroke-text-secondary [stroke-width:1.8] [stroke-linecap:round] opacity-60'
                : 'stroke-text-muted [stroke-width:1] [stroke-linecap:round] opacity-[.32]'}
            />
          ))}
          {NUMERALS.map((numeral) => {
            const radians = ((numeral.angle - 90) * Math.PI) / 180
            const radius = 64
            return (
              <text
                key={numeral.value}
                x={CENTER + radius * Math.cos(radians)}
                y={CENTER + radius * Math.sin(radians)}
                className="fill-text-secondary [font-family:var(--font-family)] [font-size:10.5px] font-bold [font-variant-numeric:tabular-nums]"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {numeral.value}
              </text>
            )
          })}
          <line ref={hourRef} x1={CENTER} y1={CENTER} x2={CENTER} y2={CENTER - 33} className="stroke-text [stroke-width:5] [stroke-linecap:round]" />
          <line ref={minuteRef} x1={CENTER} y1={CENTER} x2={CENTER} y2={CENTER - 49} className="stroke-text [stroke-width:3] [stroke-linecap:round]" />
          <line ref={secondRef} x1={CENTER} y1={CENTER + 14} x2={CENTER} y2={CENTER - 55} className="stroke-brand [stroke-width:1.5] [stroke-linecap:round] will-change-transform" />
          <circle cx={CENTER} cy={CENTER} r="4.5" className="fill-brand" />
          <circle cx={CENTER} cy={CENTER} r="1.8" className="fill-surface" />
        </svg>
      </div>
    </div>

  )
}
