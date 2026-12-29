import { useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, ChevronDown, LogOut, Monitor, Moon, Settings as SettingsIcon, Sun, User } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useNotifications } from './NotificationPanel'
import HeaderSearch from './HeaderSearch'
import { Button, Dropdown, MenuItem } from '../ui/primitives'
import { firstName } from '../../lib/names'

export default function PortalTopbar({
  role = 'student',
  activeSession = null,
  pendingCount = null,
  searchHint = 'Search anything in ChronoCampus',
}) {
  const { profile, themePref, chooseTheme, signOut } = useApp()
  const { unread } = useNotifications(role)
  const navigate = useNavigate()
  const count = typeof pendingCount === 'number' ? pendingCount : unread
  const fallbackName = role === 'admin' ? 'Admin' : role === 'teacher' ? 'Teacher' : 'Student'

  return (
    <div className="admin-dashboard-topbar">
      <HeaderSearch hint={searchHint} className="admin-dashboard-search" />
      <div className="admin-dashboard-top-actions">
        <Button
          variant="ghost"
          icon={CalendarDays}
          className="admin-session-button"
          onClick={() => navigate(role === 'admin' ? '/admin/sessions' : `/${role}/timetable`)}
          title={role === 'admin' ? 'Manage academic sessions' : 'Open timetable'}
        >
          <span>
            <small>Academic Session</small>
            <strong>{activeSession?.name || '2026–27'}</strong>
          </span>
          <ChevronDown size={14} aria-hidden />
        </Button>

        <span className="admin-top-divider" aria-hidden />

        <Button
          variant="ghost"
          className="admin-icon-button"
          aria-label={`${count} pending notifications`}
          onClick={() => navigate(`/${role}/notifications`)}
        >
          <Bell size={19} aria-hidden />
          {count ? <span className="admin-notification-count">{count}</span> : null}
        </Button>

        <Dropdown
          align="end"
          width="w-60"
          label="Account menu"
          trigger={({ open, toggle }) => (
            <button
              type="button"
              className="admin-user-button"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label="Account menu"
              onClick={toggle}
            >
              <User size={15} className="text-[color:var(--color-brand-strong)] shrink-0" aria-hidden />
              <span className="text-xs font-semibold t1 truncate max-w-[120px]">
                {firstName(profile?.full_name) || fallbackName}
              </span>
              <ChevronDown size={14} className="t3 shrink-0" aria-hidden />
            </button>
          )}
        >
          {({ close }) => (
            <>
              <p className="field-label px-1 pt-0.5 pb-1.5">{profile?.email || profile?.full_name || fallbackName}</p>
              <MenuItem
                icon={role === 'admin' ? SettingsIcon : User}
                onClick={() => {
                  close()
                  navigate(role === 'admin' ? '/admin/settings' : `/${role}/profile`)
                }}
              >
                {role === 'admin' ? 'School settings' : 'My profile'}
              </MenuItem>
              <MenuItem icon={Sun} active={themePref === 'light'} onClick={() => { close(); chooseTheme('light') }}>
                Light appearance
              </MenuItem>
              <MenuItem icon={Monitor} active={themePref === 'system'} onClick={() => { close(); chooseTheme('system') }}>
                Follow device appearance
              </MenuItem>
              <MenuItem icon={Moon} active={themePref === 'dark'} onClick={() => { close(); chooseTheme('dark') }}>
                Dark appearance
              </MenuItem>
              <MenuItem icon={LogOut} danger onClick={() => { close(); signOut() }}>
                Sign out
              </MenuItem>
            </>
          )}
        </Dropdown>
      </div>
    </div>
  )
}
