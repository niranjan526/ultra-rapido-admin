import { useState } from 'react';
import { UserPlus, ShieldCheck, Ban } from 'lucide-react';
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
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Admin &amp; Super Admin Directory</h2>
              <p className="panel-subtitle">Manage role-based access across city operations teams</p>
            </div>
            <ShieldCheck size={18} color="#a16207" />
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role &amp; Zone</th>
                  <th>Permissions</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((admin) => (
                  <tr key={admin.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{admin.name}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{admin.email}</div>
                      <div style={{ fontSize: 11, color: '#9ca3af' }}>{admin.lastActive}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          admin.role === 'SUPER_ADMIN' ? 'badge-yellow' : 'badge-blue'
                        }`}
                      >
                        {admin.role === 'SUPER_ADMIN' ? 'Super Admin' : 'City Admin'}
                      </span>
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{admin.zone}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {admin.permissions.map((perm) => (
                          <span key={perm} className="badge badge-gray">
                            {perm}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          admin.status === 'Active' ? 'badge-green' : 'badge-red'
                        }`}
                      >
                        {admin.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          admin.status === 'Active' ? 'btn-outline' : 'btn-success'
                        }`}
                        onClick={() => toggleAdminUserStatus(admin.id)}
                      >
                        <Ban size={13} /> {admin.status === 'Active' ? 'Suspend' : 'Restore'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Provision New Operator</h2>
              <p className="panel-subtitle">Grant scoped Admin or Super Admin access</p>
            </div>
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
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
              <div className="filter-bar" style={{ marginBottom: 0 }}>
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

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
              <UserPlus size={16} /> Provision Admin Account
            </button>
          </form>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">System Audit Logs</h2>
            <p className="panel-subtitle">Complete security ledger of KYC, wallet, pass, and payout changes</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Actor</th>
                <th>Role</th>
                <th>Action</th>
                <th>Target</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontFamily: 'monospace' }}>{log.id}</td>
                  <td style={{ fontWeight: 600 }}>{log.actorName}</td>
                  <td>
                    <span
                      className={`badge ${
                        log.actorRole === 'SUPER_ADMIN' ? 'badge-yellow' : 'badge-blue'
                      }`}
                    >
                      {log.actorRole}
                    </span>
                  </td>
                  <td>{log.action}</td>
                  <td>{log.target}</td>
                  <td style={{ color: '#6b7280' }}>{log.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
