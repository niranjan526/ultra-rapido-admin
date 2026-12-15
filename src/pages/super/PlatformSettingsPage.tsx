import { AlertTriangle, Sliders } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import type { PlatformFeatureFlags } from '../../types/admin';

const FLAG_META: Array<{
  key: keyof PlatformFeatureFlags;
  title: string;
  description: string;
  danger?: boolean;
}> = [
  {
    key: 'distancePassEnabled',
    title: 'Distance Pass (25 – 100+ KM)',
    description: 'Enable distance-based monthly/weekly pass purchase across Customer app.',
  },
  {
    key: 'sharedRidePassEnabled',
    title: 'Shared Ride Preferences (Up to 7 Passengers)',
    description: 'Allow Multi-passenger Maxi Cab & Travels Van shared booking in Ultra Pass.',
  },
  {
    key: 'instantUpiPayouts',
    title: 'Instant Captain UPI Payouts',
    description: 'Allow Captains on ₹29 Driver Pass to withdraw earnings immediately via UPI.',
  },
  {
    key: 'helmetMandatoryCheck',
    title: 'Mandatory Captain Selfie & Helmet Gate',
    description: 'Require live helmet & ID verification selfie before Captain goes Online.',
  },
  {
    key: 'sosAutoEscalation',
    title: 'SOS Auto-Escalation to Super Admin',
    description: 'Automatically escalate unresolved Critical SOS alerts after 3 minutes.',
  },
  {
    key: 'maintenanceMode',
    title: 'Platform Maintenance Mode',
    description: 'Temporarily pause new ride bookings while keeping active PIN trips running.',
    danger: true,
  },
];

export function PlatformSettingsPage() {
  const { featureFlags, toggleFeatureFlag } = useAdmin();
  const { confirmAction } = useNotifications();

  const handleToggle = (item: (typeof FLAG_META)[number]) => {
    if (item.key === 'maintenanceMode' && !featureFlags.maintenanceMode) {
      confirmAction({
        title: 'Enable Platform Maintenance Mode?',
        message:
          'This pauses all new ride bookings across Customer apps while keeping active trips running.',
        confirmLabel: 'Enable Maintenance Mode',
        tone: 'danger',
        onConfirm: () => toggleFeatureFlag(item.key),
      });
      return;
    }
    toggleFeatureFlag(item.key);
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Global Feature Flags &amp; Safety Controls</h2>
          <p className="panel-subtitle">
            Real-time runtime toggles propagated to Customer and Captain mobile clients.
          </p>
        </div>
        <Sliders size={18} color="#a16207" />
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {FLAG_META.map((item) => {
          const enabled = featureFlags[item.key];
          return (
            <div
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: '16px 18px',
                borderRadius: 14,
                border: item.danger && enabled ? '1px solid #fecaca' : '1px solid #eceef2',
                background: item.danger && enabled ? '#fef2f2' : '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                {item.danger && <AlertTriangle size={18} color="#dc2626" style={{ marginTop: 2 }} />}
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{item.title}</div>
                  <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{item.description}</div>
                </div>
              </div>

              <button
                type="button"
                className="toggle-switch"
                onClick={() => handleToggle(item)}
              >
                <span className={`switch-track ${enabled ? 'on' : ''}`}>
                  <span className="switch-thumb" />
                </span>
                <span style={{ minWidth: 56, textAlign: 'left' }}>
                  {enabled ? 'Enabled' : 'Disabled'}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
