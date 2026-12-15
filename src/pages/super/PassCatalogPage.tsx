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
    <div style={{ display: 'grid', gap: 12 }}>
      {!dashboardApiService.isBackendConfigured && (
        <div className="backend-banner">
          Pass balances and usage records are displayed from local state. Connect{' '}
          <code>/api/admin/passes/route</code>, <code>/api/admin/passes/distance</code>, and{' '}
          <code>/api/admin/passes/usage</code> for live backend pass sync.
        </div>
      )}

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Ultra Pass Management</h2>
            <p className="panel-subtitle">
              Catalog rules, Route Passes, Distance Pass km &amp; usage
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6b7280' }}>
            <Ticket size={14} />
            <span>{passPlans.filter((p) => p.active).length} active</span>
          </div>
        </div>

        <div className="filter-bar">
          <button
            type="button"
            className={`chip ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            Plans ({passPlans.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'route' ? 'active' : ''}`}
            onClick={() => setActiveTab('route')}
          >
            <Route size={11} style={{ marginRight: 3 }} />
            Route Passes ({routePasses.length})
          </button>
          <button
            type="button"
            className={`chip ${activeTab === 'distance' ? 'active' : ''}`}
            onClick={() => setActiveTab('distance')}
          >
            <MapPin size={11} style={{ marginRight: 3 }} />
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

            <div className="mobile-list">
              {filteredPlans.map((plan) => {
                const draftPrice = editingPrice[plan.id] ?? plan.price;
                return (
                  <div key={plan.id} className="mobile-item-card">
                    <div className="mobile-item-top">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {plan.duration} · {plan.vehicleType}
                        </div>
                        <div style={{ fontSize: 11, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Users size={11} /> {plan.ridePreference} (Max {plan.maxPassengers} pax)
                        </div>
                      </div>
                      <span
                        className={`badge ${
                          plan.passType === 'Route Pass' ? 'badge-blue' : 'badge-yellow'
                        }`}
                      >
                        {plan.passType}
                      </span>
                    </div>

                    <div className="mobile-kv-row">
                      <span>{plan.kmLimit ? `${plan.kmLimit} KM Quota` : 'Fixed Route Corridor'}</span>
                      <span>{plan.ridesLimit} rides</span>
                    </div>

                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                      <Fuel size={12} color="#6b7280" />
                      {plan.fuelTypes.map((fuel) => (
                        <span key={fuel} className="badge badge-gray">
                          {fuel}
                        </span>
                      ))}
                    </div>

                    <div className="mobile-kv-row" style={{ gap: 10 }}>
                      <div className="actions-row" style={{ flex: 1 }}>
                        <input
                          type="number"
                          className="text-input"
                          style={{ width: 82, height: 34, padding: '0 8px' }}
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
                          <Save size={12} /> Save
                        </button>
                      </div>
                      <button
                        type="button"
                        className="toggle-switch"
                        onClick={() => updatePassPlan(plan.id, { active: !plan.active })}
                      >
                        <span className={`switch-track ${plan.active ? 'on' : ''}`}>
                          <span className="switch-thumb" />
                        </span>
                        <span style={{ fontSize: 12 }}>{plan.active ? 'Live' : 'Paused'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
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

            <div className="mobile-list">
              {filteredRoutePasses.map((rp) => (
                <div key={rp.id} className="mobile-item-card">
                  <div className="mobile-item-top">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {rp.id} · {rp.customerName}
                      </div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{rp.customerPhone}</div>
                    </div>
                    <span className={`badge ${rp.status === 'Active' ? 'badge-green' : 'badge-gray'}`}>
                      {rp.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>
                    {rp.planName} · ₹{rp.price}
                  </div>
                  <div className="mobile-item-meta">
                    Corridor: {rp.routeCorridor} · {rp.validFrom} → {rp.validUntil}
                  </div>
                  <div className="mobile-kv-row">
                    <span>
                      Used: {rp.usedRides}/{rp.totalRides} rides
                    </span>
                    <span>{rp.scheduledRides} scheduled</span>
                  </div>
                </div>
              ))}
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

            <div className="mobile-list">
              {filteredDistancePasses.map((dp) => {
                const pct = Math.min(100, Math.round((dp.usedKm / Math.max(dp.totalKm, 1)) * 100));
                return (
                  <div key={dp.id} className="mobile-item-card">
                    <div className="mobile-item-top">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>
                          {dp.id} · {dp.customerName}
                        </div>
                        <div style={{ fontSize: 11, color: '#6b7280' }}>{dp.customerPhone}</div>
                      </div>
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
                    </div>

                    <div style={{ fontSize: 12, fontWeight: 600 }}>
                      {dp.planName} · ₹{dp.price}
                    </div>

                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                        {dp.totalKm} km total · {dp.usedKm} km used ·{' '}
                        <span style={{ color: dp.remainingKm > 0 ? '#166534' : '#dc2626' }}>
                          {dp.remainingKm} km left
                        </span>
                      </div>
                      <div className="progress-bar-track">
                        <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>

                    <div className="mobile-item-meta">
                      Valid: {dp.validFrom} → {dp.validUntil}
                    </div>
                  </div>
                );
              })}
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
              <p className="panel-subtitle">Customer pass redemptions</p>
            </div>
          </div>

          <div className="mobile-list">
            {passUsageHistory
              .filter((u) =>
                activeTab === 'route'
                  ? u.passType === 'Route Pass'
                  : u.passType === 'Distance Pass'
              )
              .map((u) => (
                <div key={u.id} className="mobile-item-card">
                  <div className="mobile-item-top">
                    <strong style={{ fontSize: 12 }}>
                      {u.passId} · {u.rideId}
                    </strong>
                    <span style={{ fontSize: 11, color: '#6b7280' }}>{u.timestamp}</span>
                  </div>
                  <div style={{ fontSize: 12 }}>{u.customerName}</div>
                  <div className="mobile-item-meta">
                    {u.routeSummary} · {u.kmUsed !== null ? `${u.kmUsed} km` : '1 pass ride'}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
