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
  '/captains': 'Captains & KYC Verification',
  '/customers': 'Customers & Ultra Wallets',
  '/safety': 'Safety Center, SOS & Reports',
  '/notifications': 'Admin Notifications Center',
  '/super/overview': 'Super Admin — Executive Analytics',
  '/super/passes': 'Super Admin — Pass Management & Preferences',
  '/super/pricing': 'Super Admin — Fare & Surge Engine',
  '/super/finance': 'Super Admin — Finance, Payments & Payouts',
  '/super/admins': 'Super Admin — Admin RBAC & Audit Logs',
  '/super/settings': 'Super Admin — Platform Governance',
};

export function PortalLayout() {
  const { session, switchRole, logout } = useAdmin();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!session) return null;

  const isSuperAdmin = session.role === 'SUPER_ADMIN';
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Ultra Rapido Portal';

  const handleSwitchRole = () => {
    const nextRole = isSuperAdmin ? 'ADMIN' : 'SUPER_ADMIN';
    switchRole(nextRole);
    if (nextRole === 'ADMIN' && location.pathname.startsWith('/super')) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="portal-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img
            src="/ultra-logo.png"
            alt="Ultra Rapido"
            className="sidebar-logo"
          />
          <div style={{ flex: 1 }}>
            <div className="sidebar-brand-title">ULTRA RAPIDO</div>
            <div className="sidebar-brand-sub">
              {isSuperAdmin ? 'SUPER ADMIN CONSOLE' : 'ADMIN OPERATIONS'}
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
            onClick={() => {
              logout();
              navigate('/login');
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

            <span
              className={`role-pill ${
                isSuperAdmin ? 'role-pill-super' : 'role-pill-admin'
              }`}
            >
              {isSuperAdmin ? <Crown size={14} /> : <UserCheck size={14} />}
              {isSuperAdmin ? 'SUPER ADMIN' : 'ADMIN'}
            </span>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSwitchRole}
            >
              <ArrowLeftRight size={14} />
              Switch to {isSuperAdmin ? 'Admin' : 'Super Admin'}
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <NotificationToasts />
      <ConfirmDialog />
    </div>
  );
}
