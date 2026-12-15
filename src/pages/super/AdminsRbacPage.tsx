import { useState } from 'react';
import { Ban, ShieldCheck, UserPlus } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import type { PortalRole } from '../../types/admin';

const PERMISSION_OPTIONS = [
  'Live Rides',
  'Captain KYC',
  'Customer Wallets',
  'SOS Escalation',
  'Pass Config',
  'Payout Release',
];

export function AdminsRbacPage() {
  const { adminUsers, auditLogs, createAdminUser, toggleAdminUserStatus } = useAdmin();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PortalRole>('ADMIN');
  const [zone, setZone] = useState('Bengaluru South');
  const [permissions, setPermissions] = useState<string[]>(['Live Rides', 'Captain KYC']);

  const togglePermission = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    createAdminUser({
      name: name.trim(),
      email: email.trim(),
      role,
      zone: zone.trim() || 'Pan-India',
      permissions,
    });
    setName('');
    setEmail('');
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Admin &amp; Super Admin Directory</h2>
            <p className="panel-subtitle">Role-based access across city ops teams</p>
          </div>
          <ShieldCheck size={18} color="#a16207" />
        </div>

        <div className="mobile-list">
          {adminUsers.map((admin) => (
            <div key={admin.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{admin.name}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{admin.email}</div>
                  <div style={{ fontSize: 11, color: '#9ca3af' }}>
                    {admin.zone} · {admin.lastActive}
                  </div>
                </div>
                <span className={`badge ${admin.status === 'Active' ? 'badge-green' : 'badge-red'}`}>
                  {admin.status}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                <span className={`badge ${admin.role === 'SUPER_ADMIN' ? 'badge-yellow' : 'badge-blue'}`}>
                  {admin.role === 'SUPER_ADMIN' ? 'Super Admin' : 'City Admin'}
                </span>
                {admin.permissions.map((perm) => (
                  <span key={perm} className="badge badge-gray">
                    {perm}
                  </span>
                ))}
              </div>

              <div>
                <button
                  type="button"
                  className={`btn btn-sm ${admin.status === 'Active' ? 'btn-outline' : 'btn-success'}`}
                  onClick={() => toggleAdminUserStatus(admin.id)}
                >
                  <Ban size={13} /> {admin.status === 'Active' ? 'Suspend' : 'Restore'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div>
          <h2 className="panel-title">Provision New Operator</h2>
          <p className="panel-subtitle">Grant scoped Admin or Super Admin access</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="rbac-name">
              Full Name
            </label>
            <input
              id="rbac-name"
              type="text"
              className="text-input"
              placeholder="e.g. Kavya Nair"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="rbac-email">
              Work Email
            </label>
            <input
              id="rbac-email"
              type="email"
              className="text-input"
              placeholder="kavya@ultrarapido.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mobile-two-col">
            <div className="input-group">
              <label className="input-label" htmlFor="rbac-role">
                Role Tier
              </label>
              <select
                id="rbac-role"
                className="select-input"
                value={role}
                onChange={(e) => setRole(e.target.value as PortalRole)}
              >
                <option value="ADMIN">Admin (City Ops)</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="rbac-zone">
                City / Zone
              </label>
              <input
                id="rbac-zone"
                type="text"
                className="text-input"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <span className="input-label">Permission Scopes</span>
            <div className="filter-bar">
              {PERMISSION_OPTIONS.map((perm) => (
                <button
                  key={perm}
                  type="button"
                  className={`chip ${permissions.includes(perm) ? 'active' : ''}`}
                  onClick={() => togglePermission(perm)}
                >
                  {perm}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            <UserPlus size={15} /> Provision Admin Account
          </button>
        </form>
      </div>

      <div className="panel-card">
        <div>
          <h2 className="panel-title">System Audit Logs</h2>
          <p className="panel-subtitle">Security ledger of KYC, wallet, pass &amp; payout changes</p>
        </div>

        <div className="mobile-list">
          {auditLogs.map((log) => (
            <div key={log.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <strong style={{ fontSize: 12 }}>{log.actorName}</strong>
                <span className={`badge ${log.actorRole === 'SUPER_ADMIN' ? 'badge-yellow' : 'badge-blue'}`}>
                  {log.actorRole}
                </span>
              </div>
              <div style={{ fontSize: 12 }}>{log.action}</div>
              <div className="mobile-item-meta">
                {log.target} · {log.timestamp}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
