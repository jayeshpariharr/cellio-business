import React from 'react';
import { ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PageHeader, Card, Button, Badge } from '../components/UI';
import { ENTITLEMENT_PLANS, VERIFICATION_TIERS } from '../constants/config';

export function Entitlements() {
  const { state, updateState, toast } = useBusiness();
  const ver = VERIFICATION_TIERS[state.verificationTier] || VERIFICATION_TIERS.unverified;

  const setTier = (tierId) => {
    updateState((prev) => ({ ...prev, verificationTier: tierId }));
    toast(`Verification tier updated to ${VERIFICATION_TIERS[tierId].label} (demo).`, 'info');
  };

  return (
    <div>
      <PageHeader
        title="Plans, Entitlements & Verification"
        subtitle="Commercial entitlements, business capabilities & staff roles are strictly independent. No forced subscriptions."
        badge={<Badge tone="amber">Pilot Pricing — Proposed Only</Badge>}
      />

      {/* Verification Gate Banner */}
      <Card className="mb-5" title="KYB Verification Tier (Gates Public Publishing & C2B Bidding)" subtitle="Separate from your subscription plan and staff roles.">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <ShieldCheck className={`h-6 w-6 ${ver.tone === 'green' ? 'text-[#16865B]' : ver.tone === 'blue' ? 'text-[#1458DD]' : 'text-[#B7791F]'}`} />
            <div>
              <div className="font-bold text-[#172033]">Current Status: <Badge tone={ver.tone}>{ver.label}</Badge></div>
              <div className="text-[#64748B] mt-0.5">
                Public Marketplace Publishing: <strong>{ver.canPublishPublic ? 'Allowed' : 'Locked until verified'}</strong> · C2B Bidding: <strong>{ver.canBidC2B ? 'Allowed' : 'Locked until verified'}</strong>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.values(VERIFICATION_TIERS).map((vt) => (
              <Button key={vt.id} size="xs" variant={state.verificationTier === vt.id ? 'primary' : 'secondary'} onClick={() => setTier(vt.id)}>
                Simulate: {vt.label.split(' ')[0]}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Entitlement Plans */}
      <div className="grid md:grid-cols-2 gap-4">
        {ENTITLEMENT_PLANS.map((plan) => {
          const active = state.entitlements?.activePlan === plan.id || plan.id === 'core_os';
          return (
            <Card key={plan.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#172033]">{plan.name}</h3>
                  <div className="text-sm font-extrabold text-[#1458DD] mt-0.5">{plan.priceLabel}</div>
                </div>
                <Badge tone={active ? 'green' : 'slate'}>{active ? 'Active' : plan.badge}</Badge>
              </div>
              <p className="text-xs text-[#64748B] mt-2">{plan.desc}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-[#475569]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16865B] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              {plan.id !== 'core_os' && (
                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex justify-end">
                  <Button
                    size="xs"
                    variant={active ? 'secondary' : 'soft'}
                    icon={Sparkles}
                    onClick={() => {
                      updateState((p) => ({ ...p, entitlements: { ...p.entitlements, activePlan: plan.id } }));
                      toast(`${plan.name} marked selected (no real charge — prototype only).`, 'info');
                    }}
                  >
                    {active ? 'Selected (Demo)' : 'Preview Entitlement'}
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
