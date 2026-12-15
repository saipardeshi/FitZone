import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'
import { num } from '../../lib/format'

/**
 * Counts up/down to `value` whenever it changes.
 * `format` turns the in-between number into text (default: whole number, Indian grouping).
 */
export function AnimatedNumber({ value, format = num, duration = 0.9, className }) {
  const reduceMotion = useReducedMotion()
  const motionValue = useMotionValue(0)
  const formatRef = useRef(format)
  const text = useTransform(motionValue, (v) => formatRef.current(v))

  useEffect(() => {
    formatRef.current = format
  })

  useEffect(() => {
    const target = Number(value) || 0
    if (reduceMotion) {
      motionValue.set(target)
      return undefined
    }
    const controls = animate(motionValue, target, { duration, ease: [0.16, 1, 0.3, 1] })
    return () => controls.stop()
  }, [value, duration, reduceMotion, motionValue])

  return <motion.span className={className}>{text}</motion.span>
}
