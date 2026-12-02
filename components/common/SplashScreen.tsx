"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { GLOBE_READY_EVENT, SITE_NAME, SPLASH_DONE_EVENT } from "@/lib/constants"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"
const FALLBACK_READY_MS = 3000
const MIN_VISIBLE_MS = 2600
const EXIT_START_MS = 200
const EXIT_DONE_MS = 760
const BASE_PROGRESS_DURATION_MS = 3600
const COMPLETE_PROGRESS_DURATION_MS = 1100
const HOLD_PROGRESS = 94
const PROGRESS_SEGMENTS = 16
const FAR_FOREST_SCROLL = { x: [0, -160] }
const FAR_FOREST_TRANSITION = { duration: 8.2, repeat: Infinity, ease: "linear" as const }
const NEAR_FOREST_SCROLL = { x: [0, -160] }
const NEAR_FOREST_TRANSITION = { duration: 5, repeat: Infinity, ease: "linear" as const }
const BIRD_GLIDE = { y: [0, -1, 0, 1, 0] }
const BIRD_GLIDE_TRANSITION = { duration: 2.1, repeat: Infinity, ease: "easeInOut" as const }
const FOREST_TREE_POSITIONS = Array.from({ length: 8 }, (_, index) => index * 40)

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

function getServerReducedMotionSnapshot() {
  return false
}

const LOADING_STAGES = [
  { at: 6, label: "Waking the field guide" },
  { at: 36, label: "Mapping local habitats" },
  { at: 68, label: "Loading wildlife" },
  { at: 100, label: "Ready to explore" },
]

export default function SplashScreen() {
  const shouldReduceMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  )
  const [isReady, setIsReady] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [progress, setProgress] = useState(0)
  const readyTimerRef = useRef<number | null>(null)
  const startTimeRef = useRef(0)
  const progressRef = useRef(0)

  const stageIndex = useMemo(
    () => LOADING_STAGES.reduce((current, stage, index) => (progress >= stage.at ? index : current), 0),
    [progress],
  )
  const filledSegmentCount = Math.floor((progress / 100) * PROGRESS_SEGMENTS)
  const statusLabel = LOADING_STAGES[stageIndex].label

  useEffect(() => {
    startTimeRef.current = performance.now()

    const handleReady = () => {
      if (readyTimerRef.current !== null) return

      const elapsed = performance.now() - startTimeRef.current
      const remaining = Math.max(MIN_VISIBLE_MS - elapsed, 0)
      readyTimerRef.current = window.setTimeout(() => setIsReady(true), remaining)
    }

    window.addEventListener(GLOBE_READY_EVENT, handleReady)
    const fallbackTimer = window.setTimeout(handleReady, FALLBACK_READY_MS)
    document.body.style.overflow = "hidden"

    return () => {
      window.removeEventListener(GLOBE_READY_EVENT, handleReady)
      window.clearTimeout(fallbackTimer)
      if (readyTimerRef.current !== null) {
        window.clearTimeout(readyTimerRef.current)
        readyTimerRef.current = null
      }
      document.body.style.overflow = ""
    }
  }, [])

  useEffect(() => {
    progressRef.current = progress
  }, [progress])

  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const from = progressRef.current
    const target = isReady ? 100 : HOLD_PROGRESS
    const duration = isReady ? COMPLETE_PROGRESS_DURATION_MS : BASE_PROGRESS_DURATION_MS

    const tick = (now: number) => {
      const elapsed = Math.min((now - start) / duration, 1)
      const eased = elapsed < 0.5 ? 2 * elapsed * elapsed : -1 + (4 - 2 * elapsed) * elapsed
      const next = Math.round(from + (target - from) * eased)
      progressRef.current = next
      setProgress(next)

      if (elapsed < 1) {
        raf = window.requestAnimationFrame(tick)
      } else if (target >= 100) {
        setIsComplete(true)
      }
    }

    raf = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(raf)
    }
  }, [isReady])

  useEffect(() => {
    if (!isComplete) return

    const exitTimer = window.setTimeout(() => {
      if (typeof window !== "undefined") {
        ;(window as Window & { __tgaSplashDone?: boolean }).__tgaSplashDone = true
        window.dispatchEvent(new Event(SPLASH_DONE_EVENT))
      }
      setIsExiting(true)
    }, EXIT_START_MS)
    const hideTimer = window.setTimeout(() => setIsHidden(true), EXIT_DONE_MS)
    document.body.style.overflow = ""

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(hideTimer)
    }
  }, [isComplete])

  if (isHidden) return null

  return (
    <motion.div
      className={`fixed inset-0 z-[80] isolate overflow-hidden bg-background ${isExiting ? "pointer-events-none" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy={!isReady}
      aria-label={`Loading ${SITE_NAME}`}
      initial={false}
      animate={
        isExiting
          ? shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scaleY: 0.015 }
          : { opacity: 1, scaleY: 1 }
      }
      transition={{
        duration: shouldReduceMotion ? 0.2 : 0.52,
        ease: [0.72, 0, 0.84, 0],
      }}
      style={{
        transformOrigin: "center center",
        backgroundImage:
          "radial-gradient(ellipse at center, color-mix(in srgb, var(--primary) 12%, transparent), transparent 58%)",
      }}
    >
      <main className="relative flex min-h-dvh items-center justify-center px-6">
        <div className="flex w-full max-w-xs flex-col items-center text-center">
          <div
            aria-hidden="true"
            className={`w-full ${shouldReduceMotion || isReady ? "" : "arcade-jitter"}`}
          >
            <motion.div
              className="arcade-screen w-full overflow-hidden border-2 border-primary bg-arcade-screen shadow-[6px_6px_0_var(--arcade-screen)]"
              initial={shouldReduceMotion ? false : { scaleY: 0.04, opacity: 0.9 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.52, ease: [0.72, 0, 0.84, 0] }}
              style={{ transformOrigin: "center center" }}
            >
              <svg
                className="arcade-scene block h-auto w-full"
                viewBox="0 0 160 80"
                role="presentation"
                shapeRendering="crispEdges"
                style={{ imageRendering: "pixelated" }}
              >
                <defs>
                  <pattern id="tga-crt-lines" width="160" height="6" patternUnits="userSpaceOnUse">
                    <rect width="160" height="1" fill="var(--primary-foreground)" opacity="0.035" />
                  </pattern>
                </defs>

                  <rect width="160" height="80" fill="var(--arcade-screen)" />

                  <g fill="var(--chart-2)">
                    <rect x="12" y="12" width="2" height="2" />
                    <rect x="40" y="22" width="2" height="2" />
                    <rect x="76" y="10" width="2" height="2" />
                    <rect x="144" y="17" width="2" height="2" />
                    <rect x="130" y="12" width="8" height="8" />
                  </g>

                  <motion.g
                    className="arcade-parallax"
                    animate={shouldReduceMotion ? undefined : FAR_FOREST_SCROLL}
                    transition={FAR_FOREST_TRANSITION}
                  >
                    {FOREST_TREE_POSITIONS.map((x, index) => {
                      const height = [20, 24, 28, 22][index % 4]
                      const top = 61 - height

                      return (
                        <g key={x} transform={`translate(${x} 0)`}>
                          <g fill="var(--chart-4)" opacity="0.38">
                            <rect x="5" y={top} width="6" height="4" />
                            <rect x="3" y={top + 4} width="10" height="4" />
                            <rect x="1" y={top + 8} width="14" height="4" />
                            <rect y={top + 12} width="16" height="4" />
                          </g>
                          <rect
                            x="6"
                            y={top + 16}
                            width="4"
                            height={height - 16}
                            fill="var(--arcade-bark)"
                          />
                        </g>
                      )
                    })}
                  </motion.g>

                  <motion.g
                    className="arcade-parallax"
                    animate={shouldReduceMotion ? undefined : NEAR_FOREST_SCROLL}
                    transition={NEAR_FOREST_TRANSITION}
                  >
                    {FOREST_TREE_POSITIONS.map((x, index) => {
                      const height = [27, 31, 35, 29][index % 4]
                      const top = 62 - height

                      return (
                        <g key={x} transform={`translate(${x} 0)`}>
                          <g fill="var(--chart-4)" opacity="0.7">
                            <rect x="7" y={top} width="6" height="4" />
                            <rect x="4" y={top + 4} width="12" height="4" />
                            <rect x="2" y={top + 8} width="16" height="4" />
                            <rect y={top + 12} width="20" height="5" />
                          </g>
                          <rect
                            x="8"
                            y={top + 17}
                            width="4"
                            height={height - 17}
                            fill="var(--arcade-bark)"
                          />
                        </g>
                      )
                    })}
                  </motion.g>

                  <rect y="61" width="160" height="19" fill="var(--primary)" opacity="0.45" />

                  <motion.g
                    className="arcade-bird"
                    animate={shouldReduceMotion ? undefined : BIRD_GLIDE}
                    transition={BIRD_GLIDE_TRANSITION}
                  >
                    <g
                      className={shouldReduceMotion ? undefined : "bird-wing-flap"}
                      fill="var(--arcade-bird-wing)"
                    >
                      <rect x="68" y="32" width="10" height="3" />
                      <rect x="64" y="28" width="11" height="4" />
                      <rect x="60" y="24" width="10" height="4" />
                      <rect x="57" y="20" width="8" height="4" />
                    </g>
                    <g fill="var(--arcade-bird)">
                      <rect x="65" y="34" width="18" height="7" />
                      <rect x="78" y="30" width="8" height="9" />
                    </g>
                    <g fill="var(--arcade-bird)">
                      <rect x="59" y="34" width="6" height="3" />
                      <rect x="55" y="31" width="5" height="3" />
                      <rect x="55" y="37" width="5" height="3" />
                    </g>
                    <rect x="72" y="38" width="7" height="3" fill="var(--chart-5)" />
                    <rect x="85" y="33" width="6" height="3" fill="var(--chart-5)" />
                    <rect x="83" y="32" width="1" height="2" fill="var(--arcade-screen)" />
                  </motion.g>

                <rect width="160" height="80" fill="url(#tga-crt-lines)" />
              </svg>
            </motion.div>
          </div>

          <div className="mt-10 w-full">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={stageIndex}
                className="truncate font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-foreground sm:text-xs"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                exit={shouldReduceMotion ? undefined : { y: -4 }}
                transition={{ duration: shouldReduceMotion ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="text-primary">STAGE {String(stageIndex + 1).padStart(2, "0")}</span>
                <span className="mx-2 text-primary/50" aria-hidden="true">·</span>
                {statusLabel}
              </motion.p>
            </AnimatePresence>

            <div
              className="mt-6 border-2 border-primary bg-card p-1.5 shadow-[5px_5px_0_var(--primary)]"
              role="progressbar"
              aria-label="Loading the TGA website"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-valuetext={statusLabel}
            >
              <div aria-hidden="true" className="flex h-3 gap-[3px]">
                {Array.from({ length: PROGRESS_SEGMENTS }, (_, index) => {
                  const isFilled = index < filledSegmentCount
                  const isFinalSegment = index === PROGRESS_SEGMENTS - 1

                  return (
                    <span
                      key={index}
                      className={`min-w-0 flex-1 transition-colors duration-200 ease-out ${
                        isFilled ? (isFinalSegment ? "bg-chart-2" : "bg-primary") : "bg-primary/10"
                      }`}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </motion.div>
  )
}
