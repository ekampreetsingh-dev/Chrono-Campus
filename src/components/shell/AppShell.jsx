import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  Home,
  LogOut,
  Monitor,
  Moon,
  Sun,
  MoreHorizontal,
  MoveRight,
  Download,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { ADMIN_CATEGORIES, ADMIN_SHARED, categoryForPath, NAV, findCrumb } from '../../config/navigation'
import { db } from '../../lib/supabase'
import Brand from '../Brand'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import CommandPalette from './CommandPalette'
import { SHEET_DISMISS, SHEET_DRAG, SHEET_UP, DURATION, EASE_SOFT, POPUP_MENU, SCRIM, SPRING_SNAPPY, SPRING_SWING, t as tween } from '../../lib/motion'
import { useNotifications } from './NotificationPanel'
import { useInstallPrompt } from '../../lib/pwa'
import { Avatar, Button, Dropdown, IconButton, MenuItem, Tooltip } from '../ui/primitives'
import { AmbientGlow } from '../ui/motion'

const RAIL_KEY = 'chronocampus.rail'
const ADMIN_CATEGORY_KEY = 'chronocampus.category.admin'
const ShellCtx = createContext(null)
export const useShell = () => useContext(ShellCtx) || {}

const isApple = () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '')

/* ------------------------------------------------------------------ sidebar */

function NavList({ items, collapsed, role, onNavigate, badgeFor, scope = 'rail' }) {
  /* One indicator for the whole list. It is a single absolutely-positioned pill
     that Framer moves between items with `layoutId`, so choosing a destination
     slides the highlight instead of fading one out and another in — and it moves
     with a transform, which costs no layout. The rail and the phone drawer get
     their own indicator: two lists are on screen at once on a phone, and a pill
     travelling between them would cross the drawer's edge. */
  const indicatorId = `nav-active-${role}-${scope}`
  return (
    <nav aria-label={`${role} navigation`} className={`flex-1 min-h-0 overflow-y-auto scroll px-3 pt-1 pb-3 ${role === 'admin' ? 'admin-rail-nav' : ''}`}>
      {items.map((group) => (
        <div key={group.group} className={`mb-4 last:mb-1.5 ${role === 'admin' ? 'admin-nav-group' : ''}`}>
          {collapsed ? (
            <div className="h-px bg-[color:var(--color-line)] mx-1 mb-3" aria-hidden />
          ) : group.hideLabel ? null : (
            /* An administrator's rail has already named its category in the
               switcher directly above, so the list under it does not repeat the
               name: a label and a control saying the same thing two lines apart
               is noise rather than structure. */
            <p className="nav-group-label">{group.group}</p>
          )}
          <ul className="space-y-1 list-none m-0 p-0">
            {group.items.map((it) => {
              const link = (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''} ${collapsed ? 'justify-center px-0 w-full' : ''}`}
                  /* In the drawer a tap has to close it even when it lands on the
                     page already open, which is the one case a route change cannot
                     cover. On the desktop rail there is nothing to close. */
                  onClick={onNavigate}
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        /* In the drawer the pill is a plain element. A phone drawer
                           closes the moment a destination is chosen, so a slide
                           would never be seen — and an element animating its layout
                           inside a subtree that is itself animating out is a
                           second animation for the reader to wait for and nothing
                           for them to look at. The rail, which never leaves, keeps
                           the shared pill. */
                        scope === 'drawer' ? (
                          <span className="nav-active" aria-hidden />
                        ) : (
                          <motion.span layoutId={indicatorId} className="nav-active" transition={SPRING_SWING} aria-hidden />
                        )
                      ) : null}
                      <it.icon size={18} aria-hidden />
                      {collapsed ? null : <span className="truncate">{it.label}</span>}
                      {collapsed ? null : it.badge || (badgeFor && it.to.endsWith('/notifications')) ? (
                        <span className="badge ml-auto">{it.badge || badgeFor.notifications}</span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              )
              return (
                <li key={it.to}>
                  {collapsed ? (
                    <Tooltip content={it.label} side="right" className="flex w-full">
                      {link}
                    </Tooltip>
                  ) : (
                    link
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function Sidebar({ role, collapsed, onToggle, onNavigate, mobile }) {
  const { profile, settings, demoOn, signOut, theme, themePref, chooseTheme } = useApp()
  const go = useNavigate()
  const location = useLocation()
  const all = NAV[role] || []
  const routeCategory = role === 'admin' ? categoryForPath(location.pathname) : null
  const [adminCategoryId, setAdminCategoryId] = useState(() => {
    if (routeCategory) return routeCategory.id
    try {
      const saved = localStorage.getItem(ADMIN_CATEGORY_KEY)
      return ADMIN_CATEGORIES.some((category) => category.id === saved) ? saved : ADMIN_CATEGORIES[0].id
    } catch {
      return ADMIN_CATEGORIES[0].id
    }
  })
  useEffect(() => {
    if (role !== 'admin' || !routeCategory) return
    setAdminCategoryId(routeCategory.id)
    try { localStorage.setItem(ADMIN_CATEGORY_KEY, routeCategory.id) } catch { /* preference is optional */ }
  }, [role, routeCategory?.id])
  const adminCategory = ADMIN_CATEGORIES.find((category) => category.id === adminCategoryId) || ADMIN_CATEGORIES[0]
  const items = role === 'admin'
    ? [{ group: adminCategory.label, items: adminCategory.items }, { group: 'ChronoConnect', items: ADMIN_SHARED }]
    : all
  const iconOnly = collapsed && !mobile
  /* The rail is the only place notifications live now, so it owns the count. */
  const { unread } = useNotifications(role)
  /* The install prompt is held here, in the rail's account menu, because the rail
     is the one surface every role and every width shares. */
  const { canInstall, install, iosHint } = useInstallPrompt()
  /* An administrator has no profile page of their own — the directory is the
     record, and the menu offers nothing it cannot open. */
  const hasProfile = all.some((g) => (g.items || []).some((it) => it.to === `/${role}/profile`))

  return (
    <aside
      className={
        mobile
          ? /* Inside a sheet the sidebar is transparent: the sheet is the
               material, and a second opaque panel inside it would be a panel
               floating on a panel. */
            'flex flex-col h-full w-full min-h-0'
          : /* The collapse transition is `.nav-rail`'s own, in the stylesheet,
               so its duration comes from the same scale as everything else. */
            `nav-rail shrink-0 flex flex-col border-r border-[color:var(--color-line)] ${
              collapsed ? 'w-[74px] is-collapsed' : 'w-[254px]'
            }`
      }
      aria-label="Primary"
    >
      <div className={`flex items-center gap-2 px-3 h-[62px] shrink-0 overflow-hidden border-b border-[color:var(--color-line-soft)] ${collapsed && !mobile ? 'justify-center' : 'justify-between'}`}>
        {/* The mark is a link, so it points at this role's own home: a drawer or a
            rail that sent you to `/` sent you somewhere you then had to be
            redirected back from, and a student's navigation should hold nothing
            outside their own routes. */}
        <Brand to={`/${role}`} compact={collapsed && !mobile} showWord={!collapsed || mobile} />
        {mobile ? (
          <IconButton label="Close menu" icon={X} onClick={onNavigate} />
        ) : collapsed ? null : (
          <IconButton
            label="Collapse sidebar"
            icon={PanelLeftClose}
            size="sm"
            onClick={onToggle}
          />
        )}
      </div>

      {/* Collapsed, the 74px column cannot hold the mark and the button side by
          side — and hiding the button left no way back to the expanded rail. */}
      {collapsed && !mobile ? (
        <div className="flex justify-center py-2 shrink-0 border-b border-[color:var(--color-line-soft)]">
          <Tooltip content="Expand sidebar" side="right">
            <IconButton label="Expand sidebar" icon={PanelLeftOpen} size="sm" onClick={onToggle} />
          </Tooltip>
        </div>
      ) : null}

      {role === 'admin' && !(collapsed && !mobile) ? (
        <div className="admin-category-bar" role="group" aria-label="Administrator navigation categories">
          {ADMIN_CATEGORIES.map((category) => {
            const selected = adminCategory.id === category.id
            return (
              <button
                key={category.id}
                type="button"
                className={`admin-category-segment ${selected ? 'is-active' : ''}`}
                aria-label={category.label}
                aria-pressed={selected}
                title={category.label}
                onClick={() => {
                  setAdminCategoryId(category.id)
                  try { localStorage.setItem(ADMIN_CATEGORY_KEY, category.id) } catch { /* preference is optional */ }
                }}
              >
                <span>{category.id === 'operations' ? 'Academic' : category.id === 'configuration' ? 'Config' : category.label}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <NavList
        items={items}
        collapsed={collapsed && !mobile}
        role={role}
        onNavigate={mobile ? onNavigate : undefined}
        badgeFor={unread ? { notifications: unread } : undefined}
        scope={mobile ? 'drawer' : collapsed ? 'rail-collapsed' : 'rail'}
      />

      {collapsed && !mobile && role === 'admin' ? null : (
        <div className={`shrink-0 border-t border-[color:var(--color-line-soft)] p-3 space-y-2 ${role === 'admin' ? 'admin-sidebar-footer' : ''}`}>
        {/* The appearance switch stays at the bottom of the glass rail, as in
            the reference. System preference remains available from the account
            menu, while the visible switch directly flips light and dark. */}
        {collapsed && !mobile ? null : (
          <button
            type="button"
            role="switch"
            aria-label="Dark mode"
            aria-checked={theme === 'dark'}
            className="theme-mode-switch"
            onClick={() => chooseTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            <span className={`theme-mode-track ${theme === 'dark' ? 'is-dark' : ''}`} aria-hidden>
              <span />
            </span>
          </button>
        )}
        {demoOn && !(collapsed && !mobile) ? (
          <span className="demo-flag w-full justify-center" data-tone="warning" title="This build runs on seeded local demo data.">
            <span className="dot" aria-hidden /> Demo data
          </span>
        ) : null}
        {role === 'admin' && !mobile ? null : <div className={`flex items-center gap-2.5 min-w-0 ${collapsed && !mobile ? 'justify-center' : ''}`}>
          {/* The account block opens a menu rather than being a dead label with a
              sign-out bolted beside it: it is the one place the shell can say who
              is signed in and offer the two destinations that belong to them and
              not to the navigation. Sign out stays a control of its own on the
              rail — in a build people hand to each other, burying the way out
              two clicks down is a cost, not a refinement. */}
          <Dropdown
            align="start"
            width="w-60"
            label="Account menu"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                className="account-btn"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Account menu"
                onClick={toggle}
              >
                <Avatar name={profile?.full_name || 'Guest'} size="sm" tone="brand" />
                {collapsed && !mobile ? null : (
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-xs font-bold t1 truncate">{profile?.full_name || 'Not signed in'}</span>
                    <span className="block text-2xs t3 capitalize truncate">{profile?.role || 'guest'}</span>
                  </span>
                )}
              </button>
            )}
          >
            {({ close }) => (
              <>
                <p className="field-label px-1 pt-0.5 pb-1.5">{profile?.email || 'Signed in'}</p>
                <MenuItem
                  icon={Bell}
                  onClick={() => {
                    close()
                    go(`/${role}/notifications`)
                    onNavigate?.()
                  }}
                >
                  Notifications{unread ? ` · ${unread} unread` : ''}
                </MenuItem>
                <MenuItem
                  icon={Monitor}
                  active={themePref === 'system'}
                  onClick={() => {
                    close()
                    chooseTheme('system')
                  }}
                >
                  Follow device appearance
                </MenuItem>
                {hasProfile ? (
                  <MenuItem
                    icon={User}
                    onClick={() => {
                      close()
                      go(`/${role}/profile`)
                      onNavigate?.()
                    }}
                  >
                    Your profile
                  </MenuItem>
                ) : null}
                {/* Chromium offers this app from the address bar, the three-dot
                    menu and a right-click on the page; this is the fourth door,
                    the one the app holds open itself. It exists only while the
                    browser is offering an install — a button that cannot work is
                    worse than none. */}
                {canInstall ? (
                  <MenuItem
                    icon={Download}
                    onClick={() => {
                      close()
                      install()
                    }}
                  >
                    Install app
                  </MenuItem>
                ) : null}
                {iosHint ? (
                  <p className="field-label px-1 pt-1.5">On this device: Share, then Add to Home Screen.</p>
                ) : null}
              </>
            )}
          </Dropdown>
          {collapsed && !mobile ? null : (
            <IconButton label="Sign out" icon={LogOut} size="sm" onClick={signOut} />
          )}
        </div>}
      </div>
      )}
    </aside>
  )
}

/* ------------------------------------------------------------------ mobile nav */

/** "My Timetable" → "Timetable": the first word alone is meaningless in a tab bar. */
const shortLabel = (label) => String(label).replace(/^(My|Master)\s+/i, '').split(' ')[0] || label

/** Locks the document behind an open drawer. The frame already cannot scroll,
    so this is the belt to its braces: it also stops a rubber-band on a phone from
    dragging the page behind the dialog. */
function useScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [active])
}

/**
 * Mobile: a fixed bottom bar carries the three primary destinations, and More
 * slides the sidebar itself out as a drawer. There is deliberately no hamburger
 * here — two controls that both open "the menu" is the thing this replaces — and
 * deliberately no second copy of the navigation: the drawer the shell owns *is*
 * the sidebar, so the grouping, the scroll, the lock and the close-on-selection
 * all live in one place.
 */
function MobileNav({ role }) {
  const { openMenu, menuOpen } = useShell()
  const { unread } = useNotifications(role)
  const location = useLocation()
  const navRef = useRef(null)
  const indicatorRef = useRef(null)
  const itemRefs = useRef([])
  const initializedRef = useRef(false)

  const items = useMemo(
    () => [
      { to: `/${role}`, label: 'Overview', icon: Home, end: true },
      { to: `/${role}/timetable`, label: 'Board', icon: CalendarDays },
      { to: `/${role}/notifications`, label: 'Alerts', icon: Bell, badge: unread },
      { to: `/${role}/groups`, label: 'Groups', icon: Users },
    ],
    [role, unread],
  )

  const activeIdx = useMemo(() => {
    if (menuOpen) return 4
    const p = location.pathname
    const found = items.findIndex((it) => (it.end ? p === it.to : p === it.to || p.startsWith(`${it.to}/`)))
    return found >= 0 ? found : 0
  }, [items, location.pathname, menuOpen])

  const placeIndicator = useCallback((idx, instant = false) => {
    const indicator = indicatorRef.current
    const el = itemRefs.current[idx]
    if (!indicator || !el || el.offsetWidth === 0) return

    const nextLeft = el.offsetLeft
    const nextWidth = el.offsetWidth

    if (instant || !initializedRef.current) {
      initializedRef.current = true
      gsap.set(indicator, { x: nextLeft, width: nextWidth, autoAlpha: 1, scaleX: 1, scaleY: 1 })
      return
    }

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { overwrite: 'auto' } })
      tl.to(
        indicator,
        {
          x: nextLeft,
          width: nextWidth,
          duration: 0.48,
          ease: 'elastic.out(1, 0.72)',
        },
        0,
      )
        .to(
          indicator,
          {
            scaleX: 1.24,
            scaleY: 0.8,
            duration: 0.13,
            ease: 'power2.out',
          },
          0,
        )
        .to(
          indicator,
          {
            scaleX: 1,
            scaleY: 1,
            duration: 0.36,
            ease: 'elastic.out(1.2, 0.48)',
          },
          0.13,
        )
    })
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.to(indicator, { x: nextLeft, width: nextWidth, autoAlpha: 1, duration: 0.15, ease: 'power2.out', overwrite: 'auto' })
    })
  }, [])

  useGSAP(
    () => {
      placeIndicator(activeIdx, !initializedRef.current)
    },
    { scope: navRef, dependencies: [activeIdx, placeIndicator] },
  )

  useEffect(() => {
    const nav = navRef.current
    if (!nav || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => placeIndicator(activeIdx, true))
    ro.observe(nav)
    return () => ro.disconnect()
  }, [activeIdx, placeIndicator])

  return (
    <nav
      ref={navRef}
      aria-label="Primary mobile"
      className="bottombar lg:hidden"
    >
      <span
        ref={indicatorRef}
        className="bottombar-liquid-indicator will-change-transform"
        style={{ opacity: 0 }}
        aria-hidden
      />

      {items.map((it, idx) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          ref={(node) => {
            itemRefs.current[idx] = node
          }}
          className={({ isActive }) => `bottombar-item ${isActive && !menuOpen ? 'is-active' : ''}`}
        >
          <span className="relative z-10 inline-flex">
            <it.icon size={18} aria-hidden />
            {it.badge ? <span className="bottombar-badge">{it.badge > 9 ? '9+' : it.badge}</span> : null}
          </span>
          <span className="bottombar-label relative z-10">{it.label}</span>
        </NavLink>
      ))}

      {/* More opens the Neon Glass Context Menu sheet */}
      <button
        type="button"
        ref={(node) => {
          itemRefs.current[4] = node
        }}
        onClick={openMenu}
        aria-haspopup="dialog"
        aria-expanded={Boolean(menuOpen)}
        className={`bottombar-item ${menuOpen ? 'is-active' : ''}`}
      >
        <MoreHorizontal size={18} className="relative z-10" aria-hidden />
        <span className="bottombar-label relative z-10">More</span>
      </button>
    </nav>
  )
}

function MoreContextMenu({ role, onClose }) {
  const { theme, chooseTheme, signOut } = useApp()
  const location = useLocation()
  const navigate = useNavigate()
  const { unread } = useNotifications(role)
  const groups = NAV[role] || []
  const menuRef = useRef(null)

  useGSAP(
    () => {
      if (!menuRef.current) return
      const rows = menuRef.current.querySelectorAll('.more-glass-item')
      if (!rows.length) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(rows, {
          y: 10,
          duration: 0.26,
          stagger: { amount: 0.14, from: 'start' },
          ease: 'power3.out',
          clearProps: 'transform',
        })
      })
    },
    { scope: menuRef },
  )

  return (
    <div ref={menuRef} className="more-glass-menu">
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5">
        <span className="eyebrow">Menu</span>
        <button type="button" className="t3 hover:t1 p-1" onClick={onClose} aria-label="Close menu">
          <X size={15} />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scroll px-3 pb-3 space-y-3">
        {groups.map((g) => (
          <div key={g.group}>
            <p className="nav-group-label px-2 mb-1">{g.group}</p>
            <ul className="list-none m-0 p-0 space-y-0.5">
              {g.items.map((it) => {
                const active = it.end ? location.pathname === it.to : location.pathname === it.to || location.pathname.startsWith(`${it.to}/`)
                return (
                  <li key={it.to}>
                    <button
                      type="button"
                      className={`more-glass-item ${active ? 'is-active' : ''}`}
                      onClick={() => {
                        navigate(it.to)
                        onClose()
                      }}
                    >
                      <it.icon size={16} aria-hidden />
                      <span className="flex-1 truncate">{it.label}</span>
                      {it.to.endsWith('/notifications') && unread ? (
                        <span className="badge">{unread}</span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}

        <div className="pt-3 mt-2 border-t border-[color:var(--color-line-soft)] space-y-1.5">
          <p className="nav-group-label px-2.5 mb-1.5">Settings</p>
          <button
            type="button"
            role="switch"
            aria-checked={theme === 'dark'}
            className="more-glass-item justify-between"
            onClick={() => chooseTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
              <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
            </span>
            <span className={`theme-mode-track ${theme === 'dark' ? 'is-dark' : ''}`} aria-hidden>
              <span />
            </span>
          </button>
          <button
            type="button"
            className="more-glass-item"
            onClick={() => {
              onClose()
              signOut()
            }}
          >
            <LogOut size={16} aria-hidden />
            <span className="flex-1">Sign out</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ shell */

/** What the rail does when nobody has chosen: a tablet keeps it collapsed to a
    74px rail so the content keeps its width, and from `lg` it opens out. */
const bandDefault = () => (typeof window === 'undefined' ? false : window.innerWidth < 1024)

/** The remembered choice, or null when the app is still free to pick. */
function storedRail() {
  try {
    const v = localStorage.getItem(RAIL_KEY)
    return v === '1' || v === '0' ? v === '1' : null
  } catch {
    return null
  }
}

export default function AppShell({ role, children, actions }) {
  const [collapsed, setCollapsed] = useState(() => storedRail() ?? bandDefault())
  const [mobileMenu, setMobileMenu] = useState(false)
  const [palette, setPalette] = useState(false)
  const location = useLocation()
  const shellRef = useRef(null)
  const sheetRef = useRef(null)
  /* The sheet's drag is driven from its handle rather than listened for on the
     panel, so the controls handed to Framer and the one that starts them are
     declared together. */
  const sheetDrag = useDragControls()

  const toggleRail = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(RAIL_KEY, c ? '0' : '1')
      } catch {
        /* storage disabled */
      }
      return !c
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  /* Crossing a band re-applies that band's default — but only while the choice is
     still the app's. The preference is read inside the handler, not when the
     listener is attached, so a rail somebody collapses mid-session survives the
     next resize instead of being reset underneath them. */
  useEffect(() => {
    const onResize = () => {
      if (storedRail() === null) setCollapsed(bandDefault())
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    setMobileMenu(false)
    shellRef.current?.scrollTo?.({ top: 0 })
  }, [location.pathname])

  // the drawer behaves like a dialog: Escape closes it, the page locks behind it
  useEffect(() => {
    if (!mobileMenu) return undefined
    const onKey = (e) => e.key === 'Escape' && setMobileMenu(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileMenu])

  /* Focus goes into the sheet and comes back to whatever opened it, so the
     control that summoned it is where a keyboard lands when it closes. */
  useEffect(() => {
    if (!mobileMenu) return undefined
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    sheetRef.current?.focus?.()
    return () => returnTo?.focus?.()
  }, [mobileMenu])

  useScrollLock(mobileMenu)

  const value = useMemo(
    () => ({
      openPalette: () => setPalette(true),
      openMenu: () => setMobileMenu(true),
      closeMenu: () => setMobileMenu(false),
      menuOpen: mobileMenu,
    }),
    [mobileMenu],
  )

  return (
    <ShellCtx.Provider value={value}>
      {/* The frame is exactly one viewport tall at every width and never scrolls
          itself, so the sidebar cannot move with the page and there is only ever
          one scrollbar — <main>'s. A min-height here instead grew the shell with
          the content and took the rail off screen on any page longer than the
          window. */}
      <div className="app-frame relative z-10">
        <div className="shell flex h-full overflow-hidden">
          {/* Desktop: stationary sidebar */}
          <div className="hidden lg:flex h-full min-h-0">
            <Sidebar role={role} collapsed={collapsed} onToggle={toggleRail} />
          </div>

          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            <main
              ref={shellRef}
              className="app-main scroll flex-1 min-w-0 min-h-0 px-4 sm:px-5 lg:px-6 pt-4 pb-[calc(var(--nav-bar-h)+28px)] lg:pb-6 overflow-y-auto overflow-x-hidden"
            >
              {/* One pool of brand light, for a pointer that can hover and a
                  reader who has not asked for less motion. It sits here — inside
                  the scroller, outside the page — for two reasons. The shell
                  paints an opaque canvas, so a light mounted beside the frame
                  would be behind it and never seen; and it has to be a sibling of
                  the page rather than a child of it, so it survives navigation and
                  is never remounted, and so it is never inside the transformed
                  wrapper a fixed position would otherwise be measured against. */}
              <AmbientGlow />

              {/* Page-level actions (the reference draws them top-right of the
                  header). Rendered in the flow so the shell stays topbar-free. */}
              {actions ? <div className="flex flex-wrap justify-end gap-2 mb-3">{actions}</div> : null}
              {children ?? <Outlet />}
            </main>
          </div>
        </div>
      </div>

      {/* Below `md` the same sidebar rises as a sheet over a frosted scrim,
          opened from the bar's More. It is the sidebar, not a second copy of it —
          and it sits outside the frame on purpose: the frame is a z-10 stacking
          context, so a dialog rendered inside it would paint *under* the fixed
          bottom bar (z-45) that summoned it. */}
      <AnimatePresence>
        {mobileMenu ? (
          <motion.div key="nav-sheet" className="fixed inset-0 z-[60] lg:hidden flex flex-col justify-end">
            <motion.div className="scrim" onClick={() => setMobileMenu(false)} aria-hidden {...SCRIM} />
            <motion.div
              ref={sheetRef}
              className="relative z-[61] pb-[calc(var(--nav-bar-h)+12px)]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="nav-sheet-title"
              tabIndex={-1}
              {...POPUP_MENU}
            >
              <h2 id="nav-sheet-title" className="sr-only">
                All sections
              </h2>
              <MoreContextMenu role={role} onClose={() => setMobileMenu(false)} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <MobileNav role={role} />

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </ShellCtx.Provider>
  )
}
