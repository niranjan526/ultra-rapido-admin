import { useState } from 'react';
import { Gauge, Tag, Plus, Save } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import type { RateCardConfig } from '../../types/admin';

export function PricingEnginePage() {
  const { rateCards, updateRateCard, promos, togglePromo, addPromo } = useAdmin();

  const [draftRates, setDraftRates] = useState<Record<string, RateCardConfig>>({});
  const [promoCode, setPromoCode] = useState('');
  const [discountAmt, setDiscountAmt] = useState(40);
  const [minFare, setMinFare] = useState(120);

  const getRate = (card: RateCardConfig) => draftRates[card.vehicleType] ?? card;

  const setField = (
    vehicleType: RateCardConfig['vehicleType'],
    field: keyof Omit<RateCardConfig, 'vehicleType'>,
    value: number
  ) => {
    const base = draftRates[vehicleType] ?? rateCards.find((r) => r.vehicleType === vehicleType)!;
    setDraftRates((prev) => ({
      ...prev,
      [vehicleType]: { ...base, [field]: value },
    }));
  };

  const saveCard = (vehicleType: RateCardConfig['vehicleType']) => {
    const draft = draftRates[vehicleType];
    if (draft) {
      updateRateCard(vehicleType, {
        baseFare: draft.baseFare,
        perKmRate: draft.perKmRate,
        surgeMultiplier: draft.surgeMultiplier,
        passDiscountPct: draft.passDiscountPct,
      });
    }
  };

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    addPromo(promoCode.trim(), Number(discountAmt), Number(minFare));
    setPromoCode('');
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Vehicle Rate Cards &amp; Peak Surge Engine</h2>
            <p className="panel-subtitle">
              Configure base fare, per-KM tariffs, surge multipliers, and Pass holder discounts across all 6
              vehicle tiers.
            </p>
          </div>
          <Gauge size={18} color="#a16207" />
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehicle Class</th>
                <th>Base Fare (₹)</th>
                <th>Per KM (₹)</th>
                <th>Surge Multiplier</th>
                <th>Pass Discount (%)</th>
                <th>Apply</th>
              </tr>
            </thead>
            <tbody>
              {rateCards.map((card) => {
                const current = getRate(card);
                return (
                  <tr key={card.vehicleType}>
                    <td style={{ fontWeight: 700 }}>{card.vehicleType}</td>
                    <td>
                      <input
                        type="number"
                        className="text-input"
                        style={{ width: 90, padding: '6px 8px' }}
                        value={current.baseFare}
                        onChange={(e) => setField(card.vehicleType, 'baseFare', Number(e.target.value))}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="text-input"
                        style={{ width: 90, padding: '6px 8px' }}
                        value={current.perKmRate}
                        onChange={(e) => setField(card.vehicleType, 'perKmRate', Number(e.target.value))}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.05"
                        min="1"
                        max="3"
                        className="text-input"
                        style={{ width: 90, padding: '6px 8px' }}
                        value={current.surgeMultiplier}
                        onChange={(e) =>
                          setField(card.vehicleType, 'surgeMultiplier', Number(e.target.value))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="80"
                        className="text-input"
                        style={{ width: 90, padding: '6px 8px' }}
                        value={current.passDiscountPct}
                        onChange={(e) =>
                          setField(card.vehicleType, 'passDiscountPct', Number(e.target.value))
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => saveCard(card.vehicleType)}
                      >
                        <Save size={13} /> Update
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Promo Codes &amp; Campaigns</h2>
              <p className="panel-subtitle">Toggle FREERIDE or launch new customer discounts</p>
            </div>
            <Tag size={18} color="#a16207" />
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Min Fare</th>
                  <th>Redemptions</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((promo) => (
                  <tr key={promo.id}>
                    <td style={{ fontWeight: 700 }}>{promo.code}</td>
                    <td>₹{promo.discountAmount}</td>
                    <td>₹{promo.minFare}</td>
                    <td>{promo.usesCount}</td>
                    <td>
                      <button
                        type="button"
                        className="toggle-switch"
                        onClick={() => togglePromo(promo.id)}
                      >
                        <span className={`switch-track ${promo.active ? 'on' : ''}`}>
                          <span className="switch-thumb" />
                        </span>
                        <span>{promo.active ? 'Active' : 'Off'}</span>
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
              <h2 className="panel-title">Create New Promo Code</h2>
              <p className="panel-subtitle">Instantly push coupon codes to Customer app checkout</p>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleCreatePromo}>
            <div className="input-group">
              <label className="input-label" htmlFor="promo-code-input">
                Coupon Code
              </label>
              <input
                id="promo-code-input"
                type="text"
                className="text-input"
                placeholder="e.g. WEEKEND50"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="input-group">
                <label className="input-label" htmlFor="promo-discount-input">
                  Discount (₹)
                </label>
                <input
                  id="promo-discount-input"
                  type="number"
                  className="text-input"
                  value={discountAmt}
                  min={5}
                  onChange={(e) => setDiscountAmt(Number(e.target.value))}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label" htmlFor="promo-minfare-input">
                  Min Fare (₹)
                </label>
                <input
                  id="promo-minfare-input"
                  type="number"
                  className="text-input"
                  value={minFare}
                  min={0}
                  onChange={(e) => setMinFare(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-dark" style={{ marginTop: 4 }}>
              <Plus size={16} /> Publish Promo Code
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
