/**
 * Menus and popovers open and close with motion: each grows from a pill the size of the button that
 * opened it, in its own corner nearest that button, on a spring, what's in it coming in as it grows;
 * closing, it's drawn quickly back into that corner, fading as it goes. Its corners stay as round as
 * they should at every size.
 *
 * Nothing in the components changes: they look and behave as Espresso made them. This watches the page
 * for one of their popups opening (a dropdown menu's or its submenu's, a popover's: the emoji picker
 * and the editor's toolbar are among them) and moves it. Its button is the one whose `aria-controls`
 * names it; one opened without a button to be seen (by a right-click) isn't moved, and keeps
 * Espresso's own fade.
 *
 * Start it once, as the app starts: `morphPopups()`.
 *
 * Everything that moves is a transform or an opacity, so the browser runs it off the main thread and
 * it stays smooth. With reduced motion, nothing moves.
 */

const SELECTOR =
  "[data-slot=dropdown-menu-content], [data-slot=dropdown-menu-sub-content], [data-slot=popover-content], [data-slot=emoji-picker-content]"

/** Opening: lively, with the slightest overshoot. */
const OPEN = { response: 0.38, damping: 0.82 }
/** Closing, in ms: quick, with no spring's slow tail. */
const SHUT = 240

/** A damped spring from 0 to 1: where it is at each moment (in seconds), and how long it takes to settle. */
function spring({ response, damping }: { response: number; damping: number }) {
  const w0 = (2 * Math.PI) / response
  const wd = w0 * Math.sqrt(1 - damping * damping)
  const at = (t: number) =>
    1 -
    Math.exp(-damping * w0 * t) *
      (Math.cos(wd * t) + ((damping * w0) / wd) * Math.sin(wd * t))
  // Settled: within a thousandth of where it ends.
  return { at, duration: (-Math.log(0.001) / (damping * w0)) * 1000 }
}

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
/** On the page and on the screen (a button scrolled far out of sight is nothing to grow from). */
const shown = (el: Element) => {
  const r = el.getBoundingClientRect()
  return (
    el.isConnected &&
    r.width > 0 &&
    r.bottom > 0 &&
    r.right > 0 &&
    r.top < innerHeight &&
    r.left < innerWidth
  )
}

/** The button each open popup grew from, to go back into. */
const openedFrom = new WeakMap<HTMLElement, HTMLElement>()

function buttonOf(popup: HTMLElement) {
  const button = popup.id
    ? document.querySelector<HTMLElement>(
        `[aria-controls="${CSS.escape(popup.id)}"]`
      )
    : null
  return button && shown(button) ? button : undefined
}

/**
 * The way from the button (0) to the popup (1), as keyframes, one per step of `curve`. Each step's
 * corners are worked out for its own size, so they look as round as they should at every size (as
 * the button's, then the popup's), not stretched or flattened by the scaling between the two.
 */
function path(
  popup: HTMLElement,
  button: HTMLElement,
  curve: (u: number) => number
) {
  const p = popup.getBoundingClientRect()
  const t = button.getBoundingClientRect()
  const radius = parseFloat(getComputedStyle(popup).borderTopLeftRadius) || 12
  // A pill the button's size in the popup's own corner nearest the button: it grows from there, in
  // its own place, rather than flying out of the button.
  // Round, as tall as the button: so a wide one (a menu's "Columns ›" row, a "Text" picker) gives a
  // small pill too, not one wider than the popup it becomes.
  const pill = Math.min(t.width, t.height)
  const small = Math.min(1, Math.max(pill / p.width, pill / p.height))
  const half = { x: (p.width * small) / 2, y: (p.height * small) / 2 }
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(Math.max(v, lo), hi)
  const x =
    clamp(t.left + t.width / 2, p.left + half.x, p.right - half.x) -
    (p.left + p.width / 2)
  const y =
    clamp(t.top + t.height / 2, p.top + half.y, p.bottom - half.y) -
    (p.top + p.height / 2)
  const round = pill / 2
  return Array.from({ length: 33 }, (_, i) => {
    const f = curve(i / 32)
    const scale = small + (1 - small) * f
    const corner = round + (radius - round) * Math.min(Math.max(f, 0), 1)
    return {
      offset: i / 32,
      transform: `translate(${x * (1 - f)}px, ${y * (1 - f)}px) scale(${scale})`,
      borderRadius: `${corner / scale}px`,
      transformOrigin: "50% 50%",
    }
  })
}

function opened(popup: HTMLElement) {
  // Once each time it opens (it may be seen arriving more than once, as what holds it is put in place).
  if (openedFrom.has(popup)) return
  const button = buttonOf(popup)
  if (!button || reduced()) return
  openedFrom.set(popup, button)
  // Unseen until it's been placed (its first frame may not have its place yet).
  popup.style.opacity = "0"
  requestAnimationFrame(() => {
    popup.style.opacity = ""
    if (!shown(popup)) return
    // Whatever was moving it before goes: Espresso's own entrance (a small zoom and fade, in CSS), or
    // the close it was in the middle of when it was opened again. This one is in their place, and the
    // popup's size is measured without them.
    for (const el of [popup, ...Array.from(popup.children)])
      for (const a of el.getAnimations()) a.cancel()
    const { at, duration } = spring(OPEN)
    popup.animate(
      path(popup, button, (u) => (u === 1 ? 1 : at((u * duration) / 1000))),
      { duration, easing: "linear" }
    )
    // What's in it comes in as it grows.
    for (const child of Array.from(popup.children))
      child.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: duration * 0.45,
        delay: duration * 0.08,
        easing: "ease-out",
        fill: "backwards",
      })
  })
}

function closing(popup: HTMLElement) {
  const button = openedFrom.get(popup)
  openedFrom.delete(popup)
  if (!button || !shown(button) || !shown(popup) || reduced()) return
  // Quick and clean: the opening backwards, faster, gathering speed into its corner. What's in it goes
  // with it, all of it fading as it goes, so no empty shape is ever left hanging. (Base UI waits for
  // these before taking the popup away.)
  for (const a of popup.getAnimations()) a.cancel()
  popup.animate(
    path(popup, button, (u) => 1 - u * u),
    { duration: SHUT, easing: "linear", fill: "forwards" }
  )
  popup.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: SHUT * 0.7,
    delay: SHUT * 0.3,
    easing: "ease-in",
    fill: "forwards",
  })
}

export function morphPopups() {
  const popups = (node: Element) =>
    [
      ...(node.matches(SELECTOR) ? [node] : []),
      ...node.querySelectorAll(SELECTOR),
    ] as HTMLElement[]
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        for (const node of mutation.addedNodes)
          if (node instanceof Element)
            for (const popup of popups(node)) opened(popup)
        continue
      }
      const popup = mutation.target as HTMLElement
      if (!popup.matches(SELECTOR)) continue
      // Closing (Base UI marks it so, then waits for its animations before taking it away).
      if (popup.hasAttribute("data-ending-style")) closing(popup)
      // Opened again while it was still closing: Base UI keeps the same popup, so it opens from here.
      else if (
        mutation.attributeName === "data-open" &&
        popup.hasAttribute("data-open")
      )
        opened(popup)
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-ending-style", "data-open"],
  })
}
