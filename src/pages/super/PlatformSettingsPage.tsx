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
    title: 'Shared Ride Preferences (Up to 7 Pax)',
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
          <h2 className="panel-title">Global Feature Flags &amp; Safety</h2>
          <p className="panel-subtitle">Real-time runtime toggles for Customer &amp; Captain apps</p>
        </div>
        <Sliders size={16} color="#a16207" />
      </div>

      <div className="mobile-list">
        {FLAG_META.map((item) => {
          const enabled = featureFlags[item.key];
          return (
            <div
              key={item.key}
              className="mobile-item-card"
              style={{
                borderColor: item.danger && enabled ? '#fecaca' : undefined,
                background: item.danger && enabled ? '#fef2f2' : undefined,
              }}
            >
              <div className="mobile-item-top">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  {item.danger && (
                    <AlertTriangle size={16} color="#dc2626" style={{ marginTop: 2, flexShrink: 0 }} />
                  )}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {item.description}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="toggle-switch"
                  onClick={() => handleToggle(item)}
                >
                  <span className={`switch-track ${enabled ? 'on' : ''}`}>
                    <span className="switch-thumb" />
                  </span>
                  <span style={{ fontSize: 12 }}>{enabled ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
