import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Bell,
  CarFront,
  Crown,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Ticket,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { useNotifications } from '../context/NotificationContext';
import { NotificationBell } from './NotificationBell';
import { NotificationToasts } from './NotificationToasts';
import { ConfirmDialog } from './ConfirmDialog';
import '../styles/dashboard.css';

const ADMIN_NAV = [
  { to: '/dashboard', label: 'Operations Overview', icon: LayoutDashboard },
  { to: '/rides', label: 'Live Rides & Dispatch', icon: CarFront },
  { to: '/captains', label: 'Captains & KYC', icon: UserCheck },
  { to: '/customers', label: 'Customers & Wallets', icon: Users },
  { to: '/safety', label: 'Safety, SOS & Support', icon: ShieldAlert },
  { to: '/notifications', label: 'Notifications', icon: Bell, showUnreadBadge: true },
];

const SUPER_ADMIN_NAV = [
  { to: '/super/overview', label: 'Executive Analytics', icon: Activity },
  { to: '/super/passes', label: 'Pass Catalog & Rules', icon: Ticket },
  { to: '/super/pricing', label: 'Fare & Surge Engine', icon: SlidersHorizontal },
  { to: '/super/finance', label: 'Finance & Payouts', icon: DollarSign },
  { to: '/super/admins', label: 'Admin RBAC & Audit', icon: Crown },
  { to: '/super/settings', label: 'Platform Settings', icon: Settings },
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Operations Overview',
  '/rides': 'Live Rides & Dispatch',
  '/captains': 'Captains & KYC',
  '/customers': 'Customers & Wallets',
  '/safety': 'Safety, SOS & Support',
  '/notifications': 'Notifications',
  '/super/overview': 'Executive Analytics',
  '/super/passes': 'Pass Management',
  '/super/pricing': 'Fare & Surge Engine',
  '/super/finance': 'Finance & Payouts',
  '/super/admins': 'Admin RBAC & Audit',
  '/super/settings': 'Platform Settings',
};

export function PortalLayout() {
  const { session, switchRole, logout } = useAdmin();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signOutSheetOpen, setSignOutSheetOpen] = useState(false);

  if (!session) return null;

  const isSuperAdmin = session.role === 'SUPER_ADMIN';
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Ultra Rapido';

  const handleSwitchRole = () => {
    const nextRole = isSuperAdmin ? 'ADMIN' : 'SUPER_ADMIN';
    switchRole(nextRole);
    if (nextRole === 'ADMIN' && location.pathname.startsWith('/super')) {
      navigate('/dashboard');
    }
    setSidebarOpen(false);
  };

  return (
    <div className="portal-shell">
      {sidebarOpen && (
        <div
          className="drawer-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Portal navigation drawer">
        <div className="sidebar-brand">
          <img
            src="/ultra-logo.png"
            alt="Ultra Rapido"
            className="sidebar-logo"
          />
          <div style={{ flex: 1 }}>
            <div className="sidebar-brand-title">ULTRA RAPIDO</div>
            <div className="sidebar-brand-sub">
              {isSuperAdmin ? 'SUPER ADMIN' : 'ADMIN OPS'}
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            <div className="nav-section-label">Admin Operations</div>
            <div className="nav-list">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.showUnreadBadge && unreadCount > 0 && (
                      <span className="nav-badge-count">{unreadCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>

          {isSuperAdmin && (
            <div>
              <div className="nav-section-label">Super Admin Governance</div>
              <div className="nav-list">
                {SUPER_ADMIN_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `nav-item ${isActive ? 'active' : ''}`
                      }
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="session-card">
            <div className="avatar-circle">
              {session.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{session.name}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                {session.zone}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ width: '100%' }}
            onClick={handleSwitchRole}
          >
            <ArrowLeftRight size={14} />
            Switch to {isSuperAdmin ? 'Admin' : 'Super Admin'}
          </button>

          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ width: '100%' }}
            onClick={() => {
              setSidebarOpen(false);
              setSignOutSheetOpen(true);
            }}
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="topbar-right">
            <NotificationBell />

            <button
              type="button"
              className={`role-pill ${
                isSuperAdmin ? 'role-pill-super' : 'role-pill-admin'
              }`}
              onClick={handleSwitchRole}
              title="Tap to switch portal role"
            >
              {isSuperAdmin ? <Crown size={12} /> : <UserCheck size={12} />}
              {isSuperAdmin ? 'SUPER' : 'ADMIN'}
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>

        <nav className="mobile-bottom-nav" aria-label="Bottom navigation">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/rides"
            className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
          >
            <CarFront size={18} />
            <span>Rides</span>
          </NavLink>
          <NavLink
            to="/captains"
            className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
          >
            <UserCheck size={18} />
            <span>Riders</span>
          </NavLink>
          <NavLink
            to="/notifications"
            className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
          >
            <Bell size={18} />
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="bottom-nav-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
            )}
          </NavLink>
          <button
            type="button"
            className="bottom-nav-item"
            onClick={() => setSidebarOpen(true)}
            aria-label="More menu"
          >
            <Menu size={18} />
            <span>More</span>
          </button>
        </nav>
      </div>

      <NotificationToasts />
      <ConfirmDialog />

      {signOutSheetOpen && (
        <div
          className="bottom-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-sheet-title"
          onClick={() => setSignOutSheetOpen(false)}
        >
          <div className="bottom-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bottom-sheet-handle" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="avatar-circle">
                {session.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div>
                <h3 id="signout-sheet-title" style={{ fontSize: 16, fontWeight: 700 }}>
                  Sign Out of Portal?
                </h3>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  {session.name} · {session.email}
                </div>
              </div>
            </div>

            <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.5 }}>
              You will be signed out of the {isSuperAdmin ? 'Super Admin' : 'Admin Operations'}{' '}
              session and returned to the sign-in screen.
            </p>

            <div style={{ display: 'grid', gap: 8 }}>
              <button
                type="button"
                className="btn btn-danger btn-lg"
                onClick={() => {
                  setSignOutSheetOpen(false);
                  logout();
                  navigate('/login');
                }}
              >
                <LogOut size={16} />
                Confirm Sign Out
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={() => setSignOutSheetOpen(false)}
              >
                Stay Signed In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
