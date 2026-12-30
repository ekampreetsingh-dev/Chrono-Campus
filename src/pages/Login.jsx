/* ui-type: 10-bento-grid (structural) */
/* ui-type: 05-swiss-grid (typographic & layout discipline) */
/* ui-type: 12-layered-dark (dark theme) */
/* ui-type: 14-glassmorphism (selective floating chrome & overlays) */
import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  CalendarCheck2,
  GraduationCap,
  Monitor,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react'
import { db, isSupabaseConfigured } from '../lib/supabase'
import { useApp } from '../context/AppContext'
import Brand from '../components/Brand'
import { Button, Chip, Field, Input, Segmented, Spinner } from '../components/ui/primitives'
import { KineticText, Stagger, StaggerItem, useTilt3D } from '../components/ui/motion'
import { BENTO_CELL, BENTO_STAGGER, KINETIC_LINE } from '../lib/motion'
import { DAYS, currentPeriodIndex, periodsFor } from '../lib/bellSchedule'
import { roomShort, subjectShort, subjectTone } from '../lib/subjects'

const PREVIEW_CLASS = '11-A Science'

const DEMO_EMAILS = {
  admin: 'principal@chronocampus.edu.in',
  teacher: 'neelam.kaur@chronocampus.edu.in',
  student: 'gurpreet.sandhu@student.chronocampus.edu.in',
}

const PROMISES = [
  'Three approved directories decide who gets in — never a self-selected role.',
  'Teacher and room clashes are blocked while you build the week.',
  'Staff unavailable for a period are matched with colleagues free at that bell.',
  'Class codes are stored hashed, expire, and can be rotated in one click.',
]

const ROLE_CARDS = [
  {
    role: 'admin',
    tone: 'brand',
    icon: ShieldCheck,
    eyebrow: 'Principal & Admins',
    title: 'Master board & cover desk',
    body: 'Build a clash-free weekly timetable, match free colleagues for absences, and audit staff workload.',
    cta: 'Open Principal desk',
  },
  {
    role: 'teacher',
    tone: 'sage',
    icon: BookOpenText,
    eyebrow: 'Teachers',
    title: 'My week, free bells & notes',
    body: 'Track your daily periods, see substitution assignments in real time, and publish per-period homework.',
    cta: 'Open Teacher portal',
  },
  {
    role: 'student',
    tone: 'violet',
    icon: GraduationCap,
    eyebrow: 'Students',
    title: 'Live class clock & homework',
    body: 'Follow what is running right now, see the next bell for your section, and check class code access.',
    cta: 'Open Student portal',
  },
]

const GoogleMark = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C15.5 15.1 19.4 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.3C40.9 35.4 44 30.2 44 24c0-1.3-.1-2.7-.4-3.9z" />
  </svg>
)

/** A quiet slice of the real week — the product's own artifact is the hero. */
function BoardPreview() {
  const [slots, setSlots] = useState([])
  const { now } = useApp()

  useEffect(() => {
    let alive = true
    db.listSlots({ class_section: PREVIEW_CLASS })
      .then((s) => alive && setSlots(s))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const map = useMemo(() => new Map(slots.map((s) => [`${s.day}|${Number(s.period)}`, s])), [slots])
  const periods = periodsFor(PREVIEW_CLASS)
  const livePeriod = currentPeriodIndex(now, periods)
  const liveDay = DAYS[Math.min((now.getDay() + 6) % 7, DAYS.length - 1)]
  const days = DAYS.slice(0, 5)

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="eyebrow">{PREVIEW_CLASS} · weekly board</span>
        <span className="num text-2xs t3">
          {periods.length} periods × {days.length} days
        </span>
      </div>
      <div className="overflow-x-auto scroll -mx-1 px-1">
        <div className="grid gap-1.5 min-w-[420px]" style={{ gridTemplateColumns: `42px repeat(${days.length}, minmax(0,1fr))` }}>
        <div aria-hidden />
        {days.map((d) => (
          <div
            key={d}
            data-tone={d === liveDay ? 'brand' : 'neutral'}
            className={`num text-2xs font-bold text-center py-1 rounded-xs border ${
              d === liveDay ? 'bg-[color:var(--tone-soft)] text-[color:var(--tone-ink)] border-[color:var(--tone)]' : 't3 border-[color:var(--color-line-soft)] bg-[color:var(--well)]'
            }`}
          >
            {d.slice(0, 3)}
          </div>
        ))}
        {periods.map((row) => (
          <div key={row.n} className="contents">
            <div className={`num text-2xs text-right pr-2 self-center tabular-nums ${livePeriod === row.n ? 'text-[color:var(--color-brand-ink)] font-bold' : 't3'}`}>
              {row.start}
            </div>
            {days.map((day) => {
              const slot = map.get(`${day}|${row.n}`)
              const live = livePeriod === row.n && liveDay === day
              return (
                <div
                  key={day}
                  data-tone={slot ? subjectTone(slot.subject) : 'neutral'}
                  className={`h-[40px] rounded-xs border px-2 py-1 flex flex-col justify-center overflow-hidden min-w-0 ${
                    live
                      ? 'bg-[color:var(--tone-soft)] border-[color:var(--tone)] text-[color:var(--tone-ink)]'
                      : slot
                        ? 'bg-[color:var(--tone-soft)] border-[color:var(--tone-line)]'
                        : 'border-dashed border-[color:var(--color-line-strong)] bg-[color:var(--cell-empty)]'
                  }`}
                  title={slot ? `${slot.subject} · ${slot.teacher_name}` : `${day} ${row.label} — free`}
                >
                  <span className={`text-2xs font-bold truncate ${slot && !live ? 't1' : ''}`}>{slot ? subjectShort(slot.subject) : ''}</span>
                  <span className="num text-2xs t2 truncate">{slot ? roomShort(slot.room) : ''}</span>
                </div>
              )
            })}
          </div>
        ))}
        </div>
      </div>
    </div>
  )
}

export default function Login() {
  const { booting, profile, access, denial, refreshSession, pushToast, demoOn, themePref, chooseTheme } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!booting && access === 'granted' && profile?.role) navigate(`/${profile.role}`, { replace: true })
  }, [booting, access, profile?.role, navigate])

  if (booting) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Brand showWord={false} />
          <Spinner label="Opening the campus…" size={18} />
        </div>
      </div>
    )
  }

  if (access === 'granted' && profile?.role) return <Navigate to={`/${profile.role}`} replace />

  const afterAuth = async (notice) => {
    const s = await refreshSession()
    if (s.access === 'granted') {
      navigate(`/${s.profile.role}`, { replace: true })
      return true
    }
    setError(s.message || denial?.message || 'We could not authorize this account.')
    if (notice) pushToast(notice)
    return false
  }

  const google = async () => {
    setBusy(true)
    setError(null)
    try {
      const r = await db.signInWithGoogle()
      if (r.demo) {
        await afterAuth({
          tone: 'warning',
          title: 'Demo environment session',
          message: 'Google OAuth needs a Supabase project. You were signed into the sample school as the principal.',
        })
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const demoSignIn = async (role) => {
    setBusy(true)
    setError(null)
    try {
      await db.signInWithEmail(DEMO_EMAILS[role], 'demo')
      await afterAuth()
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const r = tab === 'signin' ? await db.signInWithEmail(email, password) : await db.signUpWithEmail(email, password, fullName)
      if (r.error) {
        setError(/invalid login credentials/i.test(r.error.message) ? 'That email and password do not match a school account.' : r.error.message)
        return
      }
      if (tab === 'signup' && !demoOn) {
        setError('Check your school email to finish verifying this address, then sign in.')
        setTab('signin')
        return
      }
      await afterAuth()
    } catch (e) {
      setError(e.message || 'Could not reach the server.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh px-3 py-4 sm:px-6 sm:py-6 flex flex-col justify-center">
      <div className="w-full max-w-[1260px] mx-auto flex flex-col gap-3">
        {/* Top bar: Brand + Campus mode + Theme switcher */}
        <motion.header
          className="bento-cell flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          initial={KINETIC_LINE.initial}
          animate={KINETIC_LINE.animate}
          transition={KINETIC_LINE.transition}
        >
          <Brand />
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={demoOn ? 'warning' : 'success'} dot>
              {demoOn ? 'Demo school · 54-bell week' : 'Live campus'}
            </Chip>
            <div className="theme-pill-group" role="group" aria-label="Appearance">
              {[
                { id: 'light', icon: Sun, label: 'Light theme' },
                { id: 'system', icon: Monitor, label: 'System theme' },
                { id: 'dark', icon: Moon, label: 'Dark theme' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  aria-label={opt.label}
                  aria-pressed={themePref === opt.id}
                  onClick={() => chooseTheme(opt.id)}
                  className={`theme-pill-btn ${themePref === opt.id ? 'is-active' : ''}`}
                >
                  <opt.icon size={13} aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </motion.header>

        {/* Main Bento Grid: Hero Board + Sign-In + Role Doors for Everyone */}
        <motion.main
          className="bento-grid"
          variants={BENTO_STAGGER}
          initial="initial"
          animate="animate"
        >
          {/* Hero cell (2x2 on xl) */}
          <motion.section variants={BENTO_CELL} className="bento-cell bento-hero flex flex-col justify-between gap-5 p-5 sm:p-6">
            <div>
              <p className="eyebrow mb-2">ChronoCampus · All-in-one school workspace</p>
              <h1 className="display text-2xl sm:text-3xl xl:text-[38px] font-extrabold leading-[1.06] max-w-[20ch]">
                <KineticText text="One campus schedule." />{' '}
                <KineticText text="Every bell, every role." className="serif-accent text-[1.12em]" style={{ color: 'var(--text-accent)' }} />
              </h1>
              <motion.p
                className="lede mt-3 max-w-[52ch] text-sm"
                initial={KINETIC_LINE.initial}
                animate={KINETIC_LINE.animate}
                transition={KINETIC_LINE.transition}
              >
                Built for the principal’s desk, the staff room, and every classroom — clash-free timetables, live cover
                matching, homework notes, and class communities in one place.
              </motion.p>
            </div>

            <div className="card p-3.5 sm:p-4">
              <BoardPreview />
            </div>

            <Stagger as="ul" className="grid sm:grid-cols-2 gap-x-5 gap-y-2 text-xs t2 m-0 p-0 list-none">
              {PROMISES.map((t) => (
                <StaggerItem as="li" key={t} className="flex items-start gap-2 leading-snug">
                  <ShieldCheck size={14} className="text-[color:var(--color-brand-strong)] shrink-0 mt-0.5" aria-hidden />
                  {t}
                </StaggerItem>
              ))}
            </Stagger>
          </motion.section>

          {/* Sign-In cell (2x2 on xl) */}
          <motion.section variants={BENTO_CELL} className="bento-cell bento-hero login-shell flex flex-col justify-center p-5 sm:p-6">
            <div className="w-full max-w-[400px] mx-auto">
              <p className="eyebrow mb-1.5">Sign in to your portal</p>
              <h2 className="display text-xl font-extrabold leading-tight">
                <KineticText text="Enter ChronoCampus" />
              </h2>
              <p className="text-sm t2 leading-relaxed mt-1.5">
                Your school directory decides your portal automatically — principal, admin, teacher, or student.
              </p>

              <Button block size="lg" className="mt-5" onClick={google} disabled={busy}>
                <GoogleMark />
                Continue with Google
              </Button>

              {demoOn ? (
                <p className="flex items-center gap-2 mt-2.5 text-xs t3">
                  <Sparkles size={13} className="text-[color:var(--color-accent-ink)]" aria-hidden />
                  Demo school active — pick any role below or sign in with a sample address.
                </p>
              ) : null}

              {isSupabaseConfigured ? (
                <>
                  <Or />
                  <Segmented
                    className="w-full mb-4"
                    label="Authentication mode"
                    value={tab}
                    onChange={setTab}
                    items={[
                      { id: 'signin', label: 'Sign in' },
                      { id: 'signup', label: 'First time' },
                    ]}
                  />

                  <form onSubmit={submit} className="flex flex-col gap-3">
                    {tab === 'signup' ? (
                      <Field label="Full name" required htmlFor="login-name">
                        <Input
                          id="login-name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="As it appears on the school record"
                          required
                          autoComplete="name"
                        />
                      </Field>
                    ) : null}

                    <Field label="School email" required htmlFor="login-email">
                      <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@school.edu.in"
                        required
                        autoComplete="email"
                      />
                    </Field>

                    <Field label="Password" required htmlFor="login-password">
                      <Input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                      />
                    </Field>

                    <ErrorNote error={error} />

                    <Button type="submit" variant="primary" block size="lg" disabled={!email || !password} loading={busy} iconRight={ArrowRight}>
                      {tab === 'signin' ? 'Enter ChronoCampus' : 'Create account'}
                    </Button>
                  </form>

                  {tab === 'signup' ? (
                    <p className="text-xs t3 mt-3 leading-relaxed">
                      Creating an account does not grant access until an administrator adds your address to the staff or
                      student directory.
                    </p>
                  ) : null}
                </>
              ) : (
                <>
                  <Or />
                  <form onSubmit={submit} className="flex flex-col gap-3">
                    <Field label="School email" required htmlFor="login-email" hint="In the demo school any directory address signs you in.">
                      <Input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@chronocampus.edu.in"
                        required
                        autoComplete="email"
                      />
                    </Field>
                    <Field label="Password" htmlFor="login-password" hint="Not checked in the demo environment.">
                      <Input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                    </Field>
                    <ErrorNote error={error} />
                    <Button type="submit" variant="primary" block disabled={!email} loading={busy} iconRight={ArrowRight}>
                      Enter ChronoCampus
                    </Button>
                  </form>

                  <div className="card-flat px-4 py-3.5 mt-4">
                    <p className="flex items-center gap-2 text-xs font-bold mb-1.5" data-tone="warning" style={{ color: 'var(--tone-ink)' }}>
                      <span className="dot" data-tone="warning" aria-hidden /> Demo environment · sample school
                    </p>
                    <p className="text-xs t2 leading-relaxed">
                      Add <code className="num t1">VITE_SUPABASE_URL</code> and{' '}
                      <code className="num t1">VITE_SUPABASE_ANON_KEY</code> to <code className="num t1">.env</code>{' '}
                      and restart to work against your live database.
                    </p>
                  </div>
                </>
              )}

              {access === 'denied' || access === 'conflict' ? <ErrorNote error={denial?.message} className="mt-4" /> : null}

              <div className="flex flex-wrap items-center gap-1.5 mt-5">
                <Chip tone="neutral">Google OAuth</Chip>
                <Chip tone="neutral">Directory authorization</Chip>
                <Chip tone="neutral">Row level security</Chip>
              </div>
            </div>
          </motion.section>

          {/* Role Bento Cards — visible on every screen size so everyone sees their door */}
          {ROLE_CARDS.map((card) => (
            <RoleBentoCard key={card.role} card={card} demoOn={demoOn} busy={busy} onDemo={demoSignIn} />
          ))}

          {/* Parents & Guardians + ChronoConnect cell */}
          <ParentBentoCard demoOn={demoOn} busy={busy} onDemo={demoSignIn} />
        </motion.main>
      </div>
    </div>
  )
}

function RoleBentoCard({ card, demoOn, busy, onDemo }) {
  const ref = useRef(null)
  useTilt3D(ref, 3.5)
  return (
    <motion.article ref={ref} variants={BENTO_CELL} className="bento-cell flex flex-col justify-between gap-3" data-tone={card.tone}>
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="eyebrow" style={{ color: 'var(--tone-ink)' }}>{card.eyebrow}</span>
          <span className="avatar avatar-sm" data-tone={card.tone} aria-hidden>
            <card.icon size={15} />
          </span>
        </div>
        <h3 className="text-base font-bold t1 leading-snug">{card.title}</h3>
        <p className="text-xs t2 leading-relaxed mt-1.5">{card.body}</p>
      </div>
      {!isSupabaseConfigured || demoOn ? (
        <Button size="md" variant="ghost" className="w-full min-h-[44px]" onClick={() => onDemo(card.role)} disabled={busy} iconRight={ArrowRight}>
          {card.cta}
        </Button>
      ) : (
        <p className="num text-2xs t3">Verified via school directory</p>
      )}
    </motion.article>
  )
}

function ParentBentoCard({ demoOn, busy, onDemo }) {
  const ref = useRef(null)
  useTilt3D(ref, 3.5)
  return (
    <motion.article ref={ref} variants={BENTO_CELL} className="bento-cell flex flex-col justify-between gap-3" data-tone="sky">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="eyebrow" style={{ color: 'var(--tone-ink)' }}>Parents & Guardians</span>
          <span className="avatar avatar-sm" data-tone="sky" aria-hidden>
            <Users size={15} />
          </span>
        </div>
        <h3 className="text-base font-bold t1 leading-snug">Class updates & homework</h3>
        <p className="text-xs t2 leading-relaxed mt-1.5">
          Follow daily schedules, published homework, school holidays, and ChronoConnect class notices alongside your student.
        </p>
      </div>
      {!isSupabaseConfigured || demoOn ? (
        <Button size="md" variant="ghost" className="w-full min-h-[44px]" onClick={() => onDemo('student')} disabled={busy} iconRight={ArrowRight}>
          Preview family view
        </Button>
      ) : (
        <p className="num text-2xs t3">Shared via verified student portal</p>
      )}
    </motion.article>
  )
}

const Or = () => (
  <div className="flex items-center gap-3 my-4">
    <span className="h-px flex-1 bg-[color:var(--color-line)]" />
    <span className="eyebrow">or use school email</span>
    <span className="h-px flex-1 bg-[color:var(--color-line)]" />
  </div>
)

const ErrorNote = ({ error, className }) =>
  error ? (
    <div data-tone="danger" role="alert" className={`alert ${className || ''}`}>
      <AlertCircle size={17} className="shrink-0 mt-0.5" aria-hidden />
      <span className="text-sm">{error}</span>
    </div>
  ) : null
