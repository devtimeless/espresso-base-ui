"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A box whose height eases to fit what's in it, as what's in it grows or shrinks.
 * With `fill`, it stops easing and fills the space it's given instead (a flex column's rest).
 */
function SmoothHeight({
  fill = false,
  className,
  children,
}: {
  fill?: boolean
  className?: string
  children: React.ReactNode
}) {
  const inner = React.useRef<HTMLDivElement>(null)
  const [height, setHeight] = React.useState<number>()

  React.useLayoutEffect(() => {
    const el = inner.current
    if (fill || !el) return setHeight(undefined)
    const measure = () => setHeight(el.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [fill])

  return (
    <div
      data-slot="smooth-height"
      className={cn(
        "flex flex-col",
        fill
          ? "min-h-0 flex-1"
          : "shrink-0 overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none",
        className
      )}
      style={fill ? undefined : { height }}
    >
      <div ref={inner} className={cn("flex flex-col", fill && "min-h-0 flex-1")}>
        {children}
      </div>
    </div>
  )
}

export { SmoothHeight }
