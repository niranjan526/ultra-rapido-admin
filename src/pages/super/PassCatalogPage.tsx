import { useState } from 'react';
import { Fuel, MapPin, Route, Save, Ticket, Users } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { dashboardApiService } from '../../services/dashboardApiService';
import type { PassPlanConfig } from '../../types/admin';

type PassTab = 'catalog' | 'route' | 'distance';

export function PassCatalogPage() {
  const { passPlans, routePasses, distancePasses, passUsageHistory, updatePassPlan } = useAdmin();
  const [activeTab, setActiveTab] = useState<PassTab>('catalog');
  const [typeFilter, setTypeFilter] = useState<'All' | PassPlanConfig['passType']>('All');
  const [routeStatusFilter, setRouteStatusFilter] = useState<'All' | 'Active' | 'Expired'>('All');
  const [distanceStatusFilter, setDistanceStatusFilter] = useState<'All' | 'Active' | 'Exhausted' | 'Expired'>('All');
  const [editingPrice, setEditingPrice] = useState<Record<string, number>>({});

  const filteredPlans = passPlans.filter((p) => typeFilter === 'All' || p.passType === typeFilter);
  const filteredRoutePasses = routePasses.filter(
    (p) => routeStatusFilter === 'All' || p.status === routeStatusFilter
  );
  const filteredDistancePasses = distancePasses.filter(
    (p) => distanceStatusFilter === 'All' || p.status === distanceStatusFilter
  );

  const savePrice = (plan: PassPlanConfig) => {
    const nextPrice = editingPrice[plan.id];
    if (typeof nextPrice === 'number' && nextPrice > 0 && nextPrice !== plan.price) {
      updatePassPlan(plan.id, { price: nextPrice });
    }
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {!dashboardApiService.isBackendConfigured && (
        <div className="backend-banner">
          Pass balances and usage records are currently displayed from structured local state. Connect{' '}
          <code>GET /api/admin/passes/route</code>, <code>GET /api/admin/passes/distance</code>, and{' '}
          <code>GET /api/admin/passes/usage</code> via <code>VITE_API_BASE_URL</code> for live backend
          pass synchronization.
        </div>
      )}

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Ultra Pass Management (Route Pass &amp; Distance Pass)</h2>
            <p className="panel-subtitle">
              Manage Pass Catalog rules, purchased Route Passes, Distance Pass km balances, and usage
              history.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6b7280' }}>
            <Ticket size={16} />
            <span>{passPlans.filter((p) => p.active).length} active plans</span>
          </div>
        </div>

        <div className="filter-bar">
          <button
            type="button"
            className={`chip ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            Pass Plans Catalog ({passPlans.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'route' ? 'active' : ''}`}
            onClick={() => setActiveTab('route')}
          >
            <Route size={12} style={{ marginRight: 4 }} />
            Route Passes ({routePasses.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'distance' ? 'active' : ''}`}
            onClick={() => setActiveTab('distance')}
          >
            <MapPin size={12} style={{ marginRight: 4 }} />
            Distance Passes ({distancePasses.length})
          </button>
        </div>

        {activeTab === 'catalog' && (
          <>
            <div className="filter-bar">
              {(['All', 'Route Pass', 'Distance Pass'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`chip ${typeFilter === tab ? 'active' : ''}`}
                  onClick={() => setTypeFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Duration &amp; Type</th>
                    <th>Vehicle &amp; Ride Preference</th>
                    <th>Coverage / KM Limit</th>
                    <th>Fuel Preferences</th>
                    <th>Price (₹)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlans.map((plan) => {
                    const draftPrice = editingPrice[plan.id] ?? plan.price;
                    return (
                      <tr key={plan.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{plan.duration}</div>
                          <span
                            className={`badge ${
                              plan.passType === 'Route Pass' ? 'badge-blue' : 'badge-yellow'
                            }`}
                            style={{ marginTop: 4 }}
                          >
                            {plan.passType}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{plan.vehicleType}</div>
                          <div
                            style={{
                              fontSize: 12,
                              color: '#6b7280',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              marginTop: 2,
                            }}
                          >
                            <Users size={12} /> {plan.ridePreference} (Max {plan.maxPassengers} pax)
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {plan.kmLimit ? `${plan.kmLimit} KM Quota` : 'Fixed Route Corridor'}
                          </div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {plan.ridesLimit} rides included
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Fuel size={13} color="#6b7280" />
                            {plan.fuelTypes.map((fuel) => (
                              <span key={fuel} className="badge badge-gray">
                                {fuel}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div className="actions-row">
                            <input
                              type="number"
                              className="text-input"
                              style={{ width: 92, padding: '6px 8px' }}
                              value={draftPrice}
                              min={1}
                              onChange={(e) =>
                                setEditingPrice((prev) => ({
                                  ...prev,
                                  [plan.id]: Number(e.target.value),
                                }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => savePrice(plan)}
                            >
                              <Save size={13} /> Save
                            </button>
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="toggle-switch"
                            onClick={() => updatePassPlan(plan.id, { active: !plan.active })}
                          >
                            <span className={`switch-track ${plan.active ? 'on' : ''}`}>
                              <span className="switch-thumb" />
                            </span>
                            <span>{plan.active ? 'Live' : 'Paused'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'route' && (
          <>
            <div className="filter-bar">
              {(['All', 'Active', 'Expired'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`chip ${routeStatusFilter === st ? 'active' : ''}`}
                  onClick={() => setRouteStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pass ID &amp; Plan</th>
                    <th>Customer</th>
                    <th>Corridor &amp; Validity</th>
                    <th>Rides &amp; Scheduled</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutePasses.map((rp) => (
                    <tr key={rp.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rp.id}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {rp.planName} · ₹{rp.price}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{rp.customerName}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{rp.customerPhone}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{rp.routeCorridor}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {rp.validFrom} → {rp.validUntil}
                        </div>
                      </td>
                      <td>
                        <div>
                          {rp.usedRides} / {rp.totalRides} rides used
                        </div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {rp.scheduledRides} scheduled ride{rp.scheduledRides === 1 ? '' : 's'}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${rp.status === 'Active' ? 'badge-green' : 'badge-gray'}`}>
                          {rp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'distance' && (
          <>
            <div className="filter-bar">
              {(['All', 'Active', 'Exhausted', 'Expired'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`chip ${distanceStatusFilter === st ? 'active' : ''}`}
                  onClick={() => setDistanceStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pass ID &amp; Plan</th>
                    <th>Customer</th>
                    <th>KM Usage (Purchased / Used / Remaining)</th>
                    <th>Validity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDistancePasses.map((dp) => {
                    const pct = Math.min(100, Math.round((dp.usedKm / Math.max(dp.totalKm, 1)) * 100));
                    return (
                      <tr key={dp.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{dp.id}</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {dp.planName} · ₹{dp.price}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{dp.customerName}</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>{dp.customerPhone}</div>
                        </td>
                        <td style={{ minWidth: 220 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                            {dp.totalKm} km total · {dp.usedKm} km used ·{' '}
                            <span style={{ color: dp.remainingKm > 0 ? '#166534' : '#dc2626' }}>
                              {dp.remainingKm} km left
                            </span>
                          </div>
                          <div className="progress-bar-track">
                            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: 12 }}>
                            {dp.validFrom} → {dp.validUntil}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              dp.status === 'Active'
                                ? 'badge-green'
                                : dp.status === 'Exhausted'
                                ? 'badge-red'
                                : 'badge-gray'
                            }`}
                          >
                            {dp.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {activeTab !== 'catalog' && (
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">
                {activeTab === 'route' ? 'Route Pass Booking History' : 'Distance Pass Usage History'}
              </h3>
              <p className="panel-subtitle">Customer pass redemptions linked to ride bookings</p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pass &amp; Ride</th>
                  <th>Customer</th>
                  <th>Route</th>
                  <th>Usage</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {passUsageHistory
                  .filter((u) =>
                    activeTab === 'route'
                      ? u.passType === 'Route Pass'
                      : u.passType === 'Distance Pass'
                  )
                  .map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 700 }}>
                        {u.passId} · {u.rideId}
                      </td>
                      <td>{u.customerName}</td>
                      <td>{u.routeSummary}</td>
                      <td>{u.kmUsed !== null ? `${u.kmUsed} km` : '1 pass ride'}</td>
                      <td style={{ color: '#6b7280' }}>{u.timestamp}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
