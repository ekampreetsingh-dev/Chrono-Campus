import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

/**
 * Unbreakable 60fps GSAP route entrance — renders the active route immediately
 * without `AnimatePresence mode="wait"` stalling `<Outlet />`, and animates
 * the page wrapper + cards/text on GPU-composited `transform` only.
 */
export default function PageTransition({ children }) {
  const { pathname } = useLocation()
  const ref = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    let scroller = ref.current?.parentElement || null
    while (scroller && scroller !== document.body) {
      if (scroller.classList.contains('app-main')) {
        scroller.scrollTop = 0
        break
      }
      scroller = scroller.parentElement
    }
    if (!scroller || scroller === document.body || !progressRef.current) return undefined

    const setScale = gsap.quickSetter(progressRef.current, 'scaleX')
    setScale(0)
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const max = scroller.scrollHeight - scroller.clientHeight
        setScale(max > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0)
      })
    }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [pathname])

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const textTargets = root.querySelectorAll('.eyebrow, .lede, .page-heading p, .section-heading p')
      const blockTargets = root.querySelectorAll('.card, .stat, .bento-cell, .alert, .day-row, .tbl tbody tr')

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(root, {
          y: 8,
          duration: 0.28,
          ease: 'power3.out',
          clearProps: 'transform',
        })
        if (textTargets.length) {
          gsap.from(textTargets, {
            y: 12,
            duration: 0.45,
            stagger: { amount: 0.18, from: 'start' },
            ease: 'power3.out',
            clearProps: 'transform',
          })
        }
        if (blockTargets.length) {
          gsap.from(blockTargets, {
            y: 16,
            scale: 0.98,
            duration: 0.5,
            stagger: { amount: 0.22, from: 'start' },
            ease: 'power3.out',
            clearProps: 'transform',
          })
        }
      })
    },
    { scope: ref, dependencies: [pathname] },
  )

  return (
    <div ref={ref} key={pathname} data-page-transition="" className="min-w-0">
      <div ref={progressRef} className="scroll-progress" aria-hidden />
      {children}
    </div>
  )
}
