import { useState } from 'react';
import { Gauge, Plus, Save, Tag } from 'lucide-react';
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
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Rate Cards &amp; Surge Engine</h2>
            <p className="panel-subtitle">Base fare, per-KM, surge &amp; pass discounts</p>
          </div>
          <Gauge size={18} color="#a16207" />
        </div>

        <div className="mobile-list">
          {rateCards.map((card) => {
            const current = getRate(card);
            return (
              <div key={card.vehicleType} className="mobile-item-card">
                <div className="mobile-item-top">
                  <strong style={{ fontSize: 14 }}>{card.vehicleType}</strong>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => saveCard(card.vehicleType)}
                  >
                    <Save size={12} /> Update
                  </button>
                </div>

                <div className="mobile-two-col">
                  <div className="input-group">
                    <label className="input-label">Base Fare (₹)</label>
                    <input
                      type="number"
                      className="text-input"
                      style={{ height: 36 }}
                      value={current.baseFare}
                      onChange={(e) => setField(card.vehicleType, 'baseFare', Number(e.target.value))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Per KM (₹)</label>
                    <input
                      type="number"
                      className="text-input"
                      style={{ height: 36 }}
                      value={current.perKmRate}
                      onChange={(e) => setField(card.vehicleType, 'perKmRate', Number(e.target.value))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Surge (x)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="1"
                      max="3"
                      className="text-input"
                      style={{ height: 36 }}
                      value={current.surgeMultiplier}
                      onChange={(e) =>
                        setField(card.vehicleType, 'surgeMultiplier', Number(e.target.value))
                      }
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Pass Disc (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="80"
                      className="text-input"
                      style={{ height: 36 }}
                      value={current.passDiscountPct}
                      onChange={(e) =>
                        setField(card.vehicleType, 'passDiscountPct', Number(e.target.value))
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Promo Codes &amp; Campaigns</h2>
            <p className="panel-subtitle">Toggle or launch customer discounts</p>
          </div>
          <Tag size={16} color="#a16207" />
        </div>

        <div className="mobile-list">
          {promos.map((promo) => (
            <div key={promo.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <strong style={{ fontSize: 14 }}>{promo.code}</strong>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    ₹{promo.discountAmount} off · Min ₹{promo.minFare} · {promo.usesCount} uses
                  </div>
                </div>
                <button
                  type="button"
                  className="toggle-switch"
                  onClick={() => togglePromo(promo.id)}
                >
                  <span className={`switch-track ${promo.active ? 'on' : ''}`}>
                    <span className="switch-thumb" />
                  </span>
                  <span style={{ fontSize: 12 }}>{promo.active ? 'Active' : 'Off'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div>
          <h2 className="panel-title">Create New Promo Code</h2>
          <p className="panel-subtitle">Push coupon codes to Customer checkout</p>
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

          <div className="mobile-two-col">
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

          <button type="submit" className="btn btn-dark">
            <Plus size={15} /> Publish Promo Code
          </button>
        </form>
      </div>
    </div>
  );
}
