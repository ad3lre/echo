import { useState } from 'react';
import { toast } from '../../toast';
import { ECHO_PLUS_COMING_SOON, type EchoPlanId } from '../types';
import { Segmented, type PatchProps } from './shared';

const PLANS: Array<{
  id: EchoPlanId;
  name: string;
  tagline: string;
  price: string;
  features: string[];
}> = [
  {
    id: 'free',
    name: 'Echo',
    tagline: 'Everything you need to connect.',
    price: 'Free',
    features: [
      '30 MB uploads (up to 500 MB verified)',
      '1080p @ 60 FPS streaming',
      '96 kHz voice quality',
      '200 server limit',
      '8 default themes',
    ],
  },
  {
    id: 'plus',
    name: 'Echo+',
    tagline: 'Level up your experience.',
    price: '$9.99/mo',
    features: [
      '2 GB uploads (50 GB daily)',
      '2K @ 60 FPS streaming',
      '196 kHz voice quality',
      'Custom profile effects',
      '24 premium themes',
    ],
  },
  {
    id: 'black',
    name: 'Echo Black',
    tagline: 'The ultimate Echo experience.',
    price: '$19.99/mo',
    features: [
      '8 GB uploads (100 GB daily)',
      '4K @ 60 FPS streaming',
      'True custom theming',
      '250-person groups',
      'Priority support',
    ],
  },
];

export function EchoPlusSection({ draft, onPatch }: PatchProps) {
  const [checkoutPlan, setCheckoutPlan] = useState<EchoPlanId | null>(null);

  const finishFakeCheckout = (planId: EchoPlanId) => {
    const plan = PLANS.find((row) => row.id === planId);
    onPatch({
      echoPlusInterest: true,
      plan: planId === 'free' ? draft.plan : planId,
    });
    setCheckoutPlan(null);
    toast(
      planId === 'free'
        ? 'Staying on Free — interest cleared'
        : `You’re on the ${plan?.name ?? 'Echo+'} interest list`,
      'success',
      {
        title: 'Checkout complete (demo)',
      },
    );
  };

  return (
    <div className="cs-stack us-pay-stack">
      <section className="us-card">
        <p className="us-card-title">Echo+ interest</p>
        <p className="cs-hint">
          Billing isn’t live yet. Pick a plan to register interest or run a soft
          checkout success toast — no charges in this shell.
        </p>
        {draft.echoPlusInterest ? (
          <div className="us-pay-interest ss-gap-top">
            <span className="us-status-pill is-ok">On the list</span>
            <button
              type="button"
              className="us-text-btn"
              onClick={() => {
                onPatch({ echoPlusInterest: false });
                toast('Interest removed', 'info');
              }}
            >
              Remove interest
            </button>
          </div>
        ) : (
          <p className="ss-note ss-gap-top">
            Notify me keeps a local interest flag. Soft checkout pretends the
            flow succeeded.
          </p>
        )}
      </section>

      <div>
        <p className="cs-field-label">Billing cycle</p>
        <Segmented
          label="Billing cycle"
          value={draft.billingCycle}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: 'Yearly' },
          ]}
          onChange={(billingCycle) => onPatch({ billingCycle })}
        />
      </div>

      <div className="us-plan-grid">
        {PLANS.map((plan) => {
          const current = draft.plan === plan.id;
          const interested =
            draft.echoPlusInterest &&
            (draft.plan === plan.id || plan.id !== 'free');
          return (
            <article
              key={plan.id}
              className={`us-plan-card ${current ? 'is-current' : ''} ${interested && !current ? 'is-interested' : ''}`}
            >
              <h4>{plan.name}</h4>
              <p className="us-plan-tagline">{plan.tagline}</p>
              <p className="us-plan-price">
                {plan.id === 'free'
                  ? plan.price
                  : draft.billingCycle === 'yearly'
                    ? plan.id === 'plus'
                      ? '$99/yr'
                      : '$199/yr'
                    : plan.price}
              </p>
              <ul>
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="us-plan-actions">
                <button
                  type="button"
                  className={`cs-btn ${current ? 'cs-btn-ghost' : 'cs-btn-primary'}`}
                  disabled={current && !ECHO_PLUS_COMING_SOON}
                  onClick={() => {
                    if (ECHO_PLUS_COMING_SOON) {
                      if (plan.id === 'free') {
                        onPatch({ echoPlusInterest: false });
                        toast('Staying on Free', 'info');
                        return;
                      }
                      onPatch({
                        echoPlusInterest: true,
                      });
                      toast(`We’ll notify you about ${plan.name}`, 'success', {
                        title: 'Interest saved',
                      });
                      return;
                    }
                    onPatch({
                      plan: plan.id,
                      echoPlusInterest: plan.id !== 'free',
                    });
                  }}
                >
                  {current
                    ? 'Current plan'
                    : ECHO_PLUS_COMING_SOON
                      ? plan.id === 'free'
                        ? 'Stay on Free'
                        : interested
                          ? 'Interested'
                          : 'Notify me'
                      : plan.id === 'free'
                        ? 'Downgrade'
                        : 'Upgrade'}
                </button>
                {ECHO_PLUS_COMING_SOON && plan.id !== 'free' ? (
                  <button
                    type="button"
                    className="cs-btn cs-btn-ghost ss-btn-sm"
                    onClick={() => setCheckoutPlan(plan.id)}
                  >
                    Soft checkout
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {checkoutPlan ? (
        <div className="us-oauth-root" role="presentation">
          <div
            className="us-oauth-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Soft checkout"
          >
            <p className="us-oauth-title">
              Soft checkout ·{' '}
              {PLANS.find((row) => row.id === checkoutPlan)?.name}
            </p>
            <p className="us-oauth-body">
              Demo success only — no payment method is collected. Confirm to
              toast a fake checkout complete and mark interest.
            </p>
            <div className="us-oauth-actions">
              <button
                type="button"
                className="cs-btn cs-btn-ghost ss-btn-sm"
                onClick={() => setCheckoutPlan(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cs-btn cs-btn-primary ss-btn-sm"
                onClick={() => finishFakeCheckout(checkoutPlan)}
              >
                Complete demo checkout
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SubscriptionsSection({ draft }: PatchProps) {
  const name =
    draft.plan === 'free'
      ? 'Echo (Free)'
      : draft.plan === 'plus'
        ? 'Echo+ Monthly'
        : 'Echo Black Monthly';

  const timeline =
    draft.plan === 'free'
      ? [
          { label: 'Current plan', value: name },
          {
            label: 'Interest',
            value: draft.echoPlusInterest
              ? 'Registered under Echo+'
              : 'None — open Echo+ to notify',
          },
          { label: 'Upgrade', value: 'Echo+ or Echo Black under Echo+' },
        ]
      : [
          { label: 'Current plan', value: name },
          { label: 'Renewal', value: 'Apr 1, 2026' },
          { label: 'Included seats', value: '1 active seat' },
          {
            label: 'Perks unlocked',
            value:
              draft.plan === 'plus'
                ? 'Echo+ badge, premium themes, 2 GB uploads'
                : 'Echo Black badge, true custom mode, 8 GB uploads',
          },
        ];

  const invoices =
    draft.plan === 'free'
      ? []
      : [
          {
            id: 'INV-2407',
            date: 'Mar 1, 2026',
            amount: draft.plan === 'plus' ? '$9.99' : '$19.99',
          },
          {
            id: 'INV-2386',
            date: 'Feb 1, 2026',
            amount: draft.plan === 'plus' ? '$9.99' : '$19.99',
          },
        ];

  return (
    <div className="cs-stack">
      <div className="ss-form-card">
        <p className="ss-form-title">{name}</p>
        <p className="cs-hint">
          {draft.plan === 'free'
            ? draft.echoPlusInterest
              ? 'No paid seat yet — you’re on the Echo+ interest list.'
              : 'No active paid subscription. Soft interest lives under Echo+.'
            : 'Demo subscription timeline — not billed.'}
        </p>
      </div>

      <div>
        <p className="cs-field-label">Timeline</p>
        <ul className="ss-list ss-gap-top">
          {timeline.map((row) => (
            <li key={row.label} className="ss-list-row">
              <div className="ss-grow">
                <span className="ss-member-name">{row.label}</span>
                <span className="ss-member-sub">{row.value}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="cs-field-label">Invoices</p>
        {invoices.length === 0 ? (
          <p className="cs-hint">No invoices yet.</p>
        ) : (
          <ul className="ss-list ss-gap-top">
            {invoices.map((inv) => (
              <li key={inv.id} className="ss-list-row">
                <div className="ss-grow">
                  <span className="ss-member-name">{inv.id}</span>
                  <span className="ss-member-sub">{inv.date}</span>
                </div>
                <span className="cs-type-chip">{inv.amount} · Paid</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
