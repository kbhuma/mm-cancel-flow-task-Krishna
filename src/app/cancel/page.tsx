'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

/* ---------- types ---------- */
type Variant = 'A' | 'B';
type InitPayload = {
  cancellationId: string;
  variant: Variant;
  priceCents: number;       // e.g. 2500
  offerPriceCents: number;  // e.g. 1250
};

type Step =
  | 'gate'
  | 'offer'                // NO branch only (Variant B)
  | 'no-usage'             // NO step 2
  | 'no-reason'            // NO step 3
  | 'no-end'               // NO end
  | 'yes-survey'           // YES: step 1
  | 'yes-freeText'         // YES: step 2
  | 'yes-visa'             // YES: step 3
  | 'yes-end'              // YES: end
  | 'accepted-downsell';   // success screen if user accepts offer

type Bucket = '0' | '1-5' | '6-20' | '20+';
type InterviewsBucket = '0' | '1-2' | '3-5' | '5+';

type ReasonKey =
  | 'too_expensive'
  | 'platform_not_helpful'
  | 'not_enough_jobs'
  | 'decided_not_to_move'
  | 'other';

/* ---------- utils ---------- */
function money(cents: number) {
  return (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  });
}

/* =========================================================
   PAGE (kept as a single component for your current setup)
   ========================================================= */
export default function CancelFlow() {
  const [init, setInit] = useState<InitPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>('gate');

  /** YES branch state */
  const [foundViaMM, setFoundViaMM] = useState<null | boolean>(null);
  const [rolesApplied, setRolesApplied] = useState<Bucket | null>(null);
  const [emailsSent, setEmailsSent] = useState<Bucket | null>(null);
  const [interviews, setInterviews] = useState<InterviewsBucket | null>(null);
  const [freeText, setFreeText] = useState('');
  const minFreeText = 25;
  const [visaProvided, setVisaProvided] = useState<null | boolean>(null);
  const [visaType, setVisaType] = useState('');

  /** NO branch state */
  const [noRolesApplied, setNoRolesApplied] = useState<Bucket | null>(null);
  const [noEmailsSent, setNoEmailsSent] = useState<Bucket | null>(null);
  const [noInterviews, setNoInterviews] = useState<InterviewsBucket | null>(null);

  const [reason, setReason] = useState<ReasonKey | null>(null);
  const [maxPrice, setMaxPrice] = useState<string>('');     // for too_expensive
  const [reasonText, setReasonText] = useState<string>(''); // for platform_not_helpful / other

  // fetch/init
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/cancel/initialize', { method: 'POST' });
        const data = await res.json();
        setInit(data);
      } catch (e) {
        console.error('init failed', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // --- normalized prices to prevent $NaN ---
  const fullPriceCents = Number(init?.priceCents) || 2500;
  const offerPriceCents = Number(init?.offerPriceCents) || Math.round(fullPriceCents / 2);

  /** simple 3-pill progress (lights up by step) */
  const progress = (
    <div className="flex items-center gap-1">
      <span className="h-1.5 w-6 rounded-full bg-green-500" />
      <span
        className={`h-1.5 w-6 rounded-full ${
          ['yes-survey', 'yes-freeText', 'no-usage'].includes(step) ? 'bg-green-500' : 'bg-gray-200'
        }`}
      />
      <span
        className={`h-1.5 w-6 rounded-full ${
          ['yes-visa', 'yes-end', 'accepted-downsell', 'no-reason', 'no-end'].includes(step)
            ? 'bg-green-500'
            : 'bg-gray-200'
        }`}
      />
    </div>
  );

  const header = (
    <div className="flex items-center justify-between px-4 py-3">
      <button onClick={() => history.back()} className="text-sm text-gray-500 hover:text-gray-700">
        Back
      </button>
      <div className="text-xs font-medium text-gray-500">
        {['yes-end', 'no-end'].includes(step) ? 'Subscription Cancelled' : 'Subscription Cancellation'}
      </div>
      {progress}
    </div>
  );

  if (loading || !init) {
    return (
      <Card>
        <div className="px-6 py-16 text-center text-gray-600">Loading…</div>
      </Card>
    );
  }

  /* ---------------- GATE ---------------- */
  if (step === 'gate') {
    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h1 className="text-[28px] leading-8 font-semibold text-gray-900">
              Hey mate,<br />Quick one before you go.
            </h1>
            <p className="mt-2 text-[22px] leading-7 font-semibold italic text-gray-900">
              Have you found a job yet?
            </p>
            <p className="mt-2 text-sm text-gray-600">
              Whatever your answer, we just want to help you take the next step. With visa support, or by
              hearing how we can do better.
            </p>
            <div className="mt-6 space-y-3">
              <Ghost onClick={() => setStep('yes-survey')}>Yes, I’ve found a job</Ghost>
              <Ghost onClick={() => setStep('offer')}>
                Not yet – I’m still looking
              </Ghost>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  /* ---------------- OFFER (NO flow – Variant B only) ---------------- */
  if (step === 'offer') {
    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
              We built this to help you land the job, this makes it a little easier.
            </h2>
            <p className="mt-2 text-gray-700">We’ve been there and we’re here to help you.</p>

            {/* purple offer panel */}
            <div className="mt-5 rounded-xl border-2 border-[#e9d5ff] bg-[#f5f3ff] p-4">
              <p className="text-lg text-gray-900">
                <span className="underline font-semibold">Here’s 50% off until you find a job.</span>
              </p>

              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div className="text-sm">
                  <div className="font-semibold">
                    {money(offerPriceCents)} <span className="text-xs text-black">/month</span>
                  </div>
                  <div className="text-xs line-through text-black">{money(fullPriceCents)}</div>
                </div>

                <button
                  className="inline-flex w-44 items-center justify-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                  onClick={async () => {
                    await fetch('/api/cancel/accept-downsell', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ cancellationId: init.cancellationId }),
                    });
                    setStep('accepted-downsell');
                  }}
                >
                  Get 50% off
                </button>
              </div>

              <p className="mt-2 text-[11px] text-black-500">You won’t be charged until your next billing date.</p>
            </div>

            <button
              className="mt-3 w-full rounded-lg border px-4 py-3 text-left text-[15px] font-medium text-gray-900 hover:bg-gray-50"
              onClick={() => setStep('no-usage')}
            >
              No thanks
            </button>
          </div>

          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  /* ---------------- Accepted downsell ---------------- */
  if (step === 'accepted-downsell') {
    return (
      <Card compact>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="text-xs font-medium text-gray-500">Subscription</div>
          <button className="text-gray-400" onClick={() => history.back()}>✕</button>
        </div>
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8">Great choice, mate!</h2>
            <p className="mt-1 text-gray-700">
              You’re still on the path to your dream role. Let’s make it happen together!
            </p>
            <button className="mt-6 w-full rounded-lg bg-[#8b5cf6] px-4 py-3 text-white">Land your dream role</button>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  /* ======================= YES FLOW ======================= */
  if (step === 'yes-survey') {
    const canContinue = foundViaMM !== null && rolesApplied && emailsSent && interviews;

    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
              Congrats on the new role! 🎉
            </h2>

            <Section label="Did you find this job with MigrateMate?*">
              <div className="grid grid-cols-2 gap-2">
                <Chip selected={foundViaMM === true} onClick={() => setFoundViaMM(true)}>Yes</Chip>
                <Chip selected={foundViaMM === false} onClick={() => setFoundViaMM(false)}>No</Chip>
              </div>
            </Section>

            <Section label="How many roles did you apply for through Migrate Mate?*">
              <ChipRow value={rolesApplied} onChange={setRolesApplied} />
            </Section>

            <Section label="How many companies did you email directly?*">
              <ChipRow value={emailsSent} onChange={setEmailsSent} />
            </Section>

            <Section label="How many different companies did you interview with?*">
              <div className="grid grid-cols-4 gap-2">
                <Chip selected={interviews === '0'} onClick={() => setInterviews('0')}>0</Chip>
                <Chip selected={interviews === '1-2'} onClick={() => setInterviews('1-2')}>1–2</Chip>
                <Chip selected={interviews === '3-5'} onClick={() => setInterviews('3-5')}>3–5</Chip>
                <Chip selected={interviews === '5+'} onClick={() => setInterviews('5+')}>5+</Chip>
              </div>
            </Section>

            <div className="mt-6">
              <Primary disabled={!canContinue} onClick={() => setStep('yes-freeText')}>
                Continue
              </Primary>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  if (step === 'yes-freeText') {
    const tooShort = freeText.trim().length < minFreeText;

    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
              What’s one thing you wish we could’ve helped you with?
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              We’re always looking to improve; your thoughts can help us make Migrate Mate more useful for others.*
            </p>

            <div className="mt-4">
              <textarea
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                rows={6}
                className={`w-full resize-none rounded-lg border p-3 text-[15px] outline-none ${
                  tooShort ? 'border-red-300 focus:ring-2 focus:ring-red-300' : 'border-gray-300 focus:ring-2 focus:ring-blue-300'
                }`}
                placeholder="Share your feedback…"
              />
              <div className={`mt-1 text-xs ${tooShort ? 'text-red-500' : 'text-gray-500'}`}>
                Min {minFreeText} characters ({freeText.trim().length}/{minFreeText})
              </div>
            </div>

            <div className="mt-6">
              <Primary disabled={tooShort} onClick={() => setStep('yes-visa')}>
                Continue
              </Primary>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  if (step === 'yes-visa') {
    const title = foundViaMM
      ? 'We helped you land the job, now let’s help you secure your visa.'
      : 'You landed the job! That’s what we live for.';
    const canComplete = visaProvided !== null && visaType.trim().length > 0;

    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">{title}</h2>
            <p className="mt-2 text-sm text-gray-600">
              {foundViaMM
                ? 'Is your company providing an immigration lawyer to help with your visa?*'
                : 'Even if it wasn’t through MigrateMate, let us help get your visa sorted.'}
            </p>

            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="visaProvided"
                    checked={visaProvided === true}
                    onChange={() => setVisaProvided(true)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm text-gray-900">Yes</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="visaProvided"
                    checked={visaProvided === false}
                    onChange={() => setVisaProvided(false)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm text-gray-900">No</span>
                </label>
              </div>

              <div>
                <label className="block text-sm text-gray-900 mb-1">
                  {visaProvided === false
                    ? 'We can connect you with one of our trusted partners. Which visa would you like to apply for?*'
                    : 'What visa will you be applying for?*'}
                </label>
                <input
                  type="text"
                  value={visaType}
                  onChange={(e) => setVisaType(e.target.value)}
                  placeholder="Enter visa type…"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <Secondary onClick={() => setStep('yes-freeText')}>Back</Secondary>
              <Danger
                disabled={!canComplete}
                onClick={async () => {
                  await fetch('/api/cancel/confirm', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      cancellationId: init.cancellationId,
                      branch: 'YES',
                      foundViaMM,
                      rolesApplied,
                      emailsSent,
                      interviews,
                      feedback: freeText.trim(),
                      visaProvided,
                      visaType: visaType.trim(),
                    }),
                  });
                  setStep('yes-end');
                }}
              >
                Complete cancellation
              </Danger>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  if (step === 'yes-end') {
    const withHelp = visaProvided === true;
    return (
      <Card>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="text-xs font-medium text-gray-500">Subscription Cancelled</div>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
          </div>
        </div>
        <Divider />
        <BodyTwoCol>
          <div>
            {withHelp ? (
              <>
                <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
                  Your cancellation’s all sorted, Mate, No more charges.
                </h2>
                <div className="mt-4 rounded-lg border bg-gray-50 p-4">
                  <div className="text-sm text-gray-800">
                    We’ll be reaching out soon to help with the visa side of things. We’ve got your back—questions,
                    paperwork, or options. Keep an eye on your inbox.
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
                  All done, your cancellation’s been processed.
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                  We’re stoked to hear you’ve landed a job and sorted your visa. Big congrats from the team. 🎉
                </p>
              </>
            )}

            <button
              className="mt-6 w-full rounded-lg bg-[#8b5cf6] px-4 py-3 text-white"
              onClick={() => (window.location.href = '/')}
            >
              Finish
            </button>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  /* ======================= NO FLOW ======================= */

  // Step 2 — usage metrics
  if (step === 'no-usage') {
    const canContinue = noRolesApplied && noEmailsSent && noInterviews;

    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
              Help us understand how you were using Migrate Mate.
            </h2>

            <Section label="How many roles did you apply for through Migrate Mate?*">
              <ChipRow value={noRolesApplied} onChange={setNoRolesApplied} />
            </Section>

            <Section label="How many companies did you email directly?*">
              <ChipRow value={noEmailsSent} onChange={setNoEmailsSent} />
            </Section>

            <Section label="How many different companies did you interview with?*">
              <div className="grid grid-cols-4 gap-2">
                <Chip selected={noInterviews === '0'} onClick={() => setNoInterviews('0')}>0</Chip>
                <Chip selected={noInterviews === '1-2'} onClick={() => setNoInterviews('1-2')}>1–2</Chip>
                <Chip selected={noInterviews === '3-5'} onClick={() => setNoInterviews('3-5')}>3–5</Chip>
                <Chip selected={noInterviews === '5+'} onClick={() => setNoInterviews('5+')}>5+</Chip>
              </div>
            </Section>

            {/* Inline downsell again (like in Figma) */}
            <button
              className="mt-6 w-full rounded-lg bg-green-600 px-4 py-3 text-white hover:bg-green-700"
              onClick={async () => {
                await fetch('/api/cancel/accept-downsell', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cancellationId: init.cancellationId }),
                });
                setStep('accepted-downsell');
              }}
            >
              Get 50% off | {money(offerPriceCents)} <span className="opacity-80 text-sm line-through ml-1">{money(fullPriceCents)}</span>
            </button>

            <div className="mt-3">
              <Danger disabled={!canContinue} onClick={() => setStep('no-reason')}>
                Continue
              </Danger>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  // Step 3 — choose reason (+ conditional follow-ups)
  if (step === 'no-reason') {
    const needsText = reason === 'platform_not_helpful' || reason === 'other';
    const needsPrice = reason === 'too_expensive';

    const priceValid =
      !needsPrice || (needsPrice && /^\$?\d+(\.\d{1,2})?$/.test(maxPrice.trim()) && parseFloat(maxPrice.replace('$','')) > 0);

    const textValid = !needsText || (needsText && reasonText.trim().length >= 25);

    const canComplete = !!reason && priceValid && textValid;

    return (
      <Card>
        {header}
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
              What’s the main reason for cancelling?
            </h2>
            <p className="mt-2 text-sm text-gray-600">Please take a minute to let us know why:</p>

            <div className="mt-4 space-y-3">
              {([
                ['too_expensive', 'Too expensive'],
                ['platform_not_helpful', 'Platform not helpful'],
                ['not_enough_jobs', 'Not enough relevant jobs'],
                ['decided_not_to_move', 'Decided not to move'],
                ['other', 'Other'],
              ] as [ReasonKey, string][]).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reason"
                    className="h-4 w-4"
                    checked={reason === key}
                    onChange={() => {
                      setReason(key);
                      // reset follow-ups when switching
                      setMaxPrice('');
                      setReasonText('');
                    }}
                  />
                  <span className="text-sm text-gray-900">{label}</span>
                </label>
              ))}
            </div>

            {/* Follow-ups */}
            {needsPrice && (
              <div className="mt-4">
                <label className="block text-sm text-gray-900 mb-1">
                  What would be the maximum you’d be willing to pay?*
                </label>
                <input
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="$12.50"
                  className={`w-full rounded-lg border px-3 py-2 text-[15px] text-black placeholder-black focus:outline-none ${
    priceValid ? 'border-gray-300 focus:ring-2 focus:ring-blue-300' : 'border-red-300 focus:ring-2 focus:ring-red-300'
                  }`}
                />
              </div>
            )}

            {needsText && (
              <div className="mt-4">
                <label className="block text-sm text-gray-900 mb-1">
                  {reason === 'platform_not_helpful'
                    ? 'What can we change to make the platform more helpful?*'
                    : 'Please share a bit more (min 25 characters)*'}
                </label>
                <textarea
                  rows={5}
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  className={`w-full resize-none rounded-lg border p-3 text-[15px] outline-none ${
                    textValid ? 'border-gray-300 focus:ring-2 focus:ring-blue-300' : 'border-red-300 focus:ring-2 focus:ring-red-300'
                  }`}
                  placeholder="Type your feedback…"
                />
                <div className={`mt-1 text-xs ${textValid ? 'text-gray-500' : 'text-red-500'}`}>
                  Min 25 characters ({reasonText.trim().length}/25)
                </div>
              </div>
            )}

            {/* Offer button (again) */}
            <button
              className="mt-6 w-full rounded-lg bg-green-600 px-4 py-3 text-white hover:bg-green-700"
              onClick={async () => {
                await fetch('/api/cancel/accept-downsell', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cancellationId: init.cancellationId }),
                });
                setStep('accepted-downsell');
              }}
            >
              Get 50% off | {money(offerPriceCents)} <span className="opacity-80 text-sm line-through ml-1">{money(fullPriceCents)}</span>
            </button>

            <div className="mt-3 flex gap-3">
              <Secondary onClick={() => setStep('no-usage')}>Back</Secondary>
              <Danger
                disabled={!canComplete}
                onClick={async () => {
                  await fetch('/api/cancel/confirm', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      cancellationId: init.cancellationId,
                      branch: 'NO',
                      usage: {
                        rolesApplied: noRolesApplied,
                        emailsSent: noEmailsSent,
                        interviews: noInterviews,
                      },
                      reason,
                      maxPrice: maxPrice.trim(),
                      reasonText: reasonText.trim(),
                    }),
                  });
                  setStep('no-end');
                }}
              >
                Complete cancellation
              </Danger>
            </div>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  // NO end
  if (step === 'no-end') {
    return (
      <Card>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="text-xs font-medium text-gray-500">Subscription Cancelled</div>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
            <span className="h-1.5 w-6 rounded-full bg-green-500" />
          </div>
        </div>
        <Divider />
        <BodyTwoCol>
          <div>
            <h2 className="text-[28px] font-semibold leading-8 text-gray-900">Sorry to see you go, mate.</h2>
            <p className="mt-2 text-[18px] text-gray-900 font-semibold">
              Thanks for being with us, and you’re always welcome back.
            </p>
            <p className="mt-3 text-sm text-gray-600">
              Your subscription is set to end on XX date. You’ll still have full access until then.
              No further charges after that.
            </p>

            <button
              className="mt-6 w-full rounded-lg bg-[#8b5cf6] px-4 py-3 text-white"
              onClick={() => (window.location.href = '/')}
            >
              Back to Jobs
            </button>
          </div>
          <Hero />
        </BodyTwoCol>
      </Card>
    );
  }

  // Fallback
  return (
    <Card>
      <div className="p-6">Something went wrong. Please refresh.</div>
    </Card>
  );
}

/* ---------- small UI helpers ---------- */
function Card({ children, compact }: { children: React.ReactNode; compact?: boolean }) {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className={`w-full max-w-[1000px] rounded-[20px] border border-gray-200 bg-white shadow-sm ${compact ? '' : ''}`}>
        {children}
      </div>
    </div>
  );
}
function Divider() {
  return <div className="h-px bg-gray-100" />;
}
function BodyTwoCol({ children }: { children: React.ReactNode }) {
  return <div className="grid items-stretch gap-6 p-5 sm:p-6 md:grid-cols-2">{children}</div>;
}

/** Ghost button (gate choices) – black by default, blue on hover */
function Ghost({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="
        w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left text-[15px] font-medium
        text-black transition-colors
        hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300
        active:bg-blue-100
        focus:outline-none focus:ring-2 focus:ring-blue-400
      "
    >
      {children}
    </button>
  );
}

/* Buttons */
function Primary({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-lg px-4 py-3 text-white ${
        disabled ? 'bg-gray-300 cursor-not-allowed' : 'bg-[#8b5cf6] hover:bg-[#7b49f3]'
      }`}
    >
      {children}
    </button>
  );
}
function Secondary({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="rounded-lg border px-4 py-3 text-gray-900 hover:bg-gray-50">
      {children}
    </button>
  );
}
function Danger({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-lg px-4 py-3 ${
        disabled
          ? 'bg-red-200 text-white cursor-not-allowed'
          : 'bg-red-600 text-white hover:bg-red-700'
      }`}
    >
      {children}
    </button>
  );
}

/* Form bits */
function Section({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-5">
      <div className="mb-2 text-sm font-medium text-gray-900">{label}</div>
      {hint ? <div className="mb-2 text-xs text-gray-500">{hint}</div> : null}
      {children}
    </div>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-3 py-2 text-sm ${
        selected
          ? 'border-[#8b5cf6] bg-[#f5f3ff] text-[#5b21b6]'
          : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
      }`}
    >
      {children}
    </button>
  );
}

function ChipRow({
  value,
  onChange,
}: {
  value: Bucket | null;
  onChange: (b: Bucket) => void;
}) {
  const opts: Bucket[] = ['0', '1-5', '6-20', '20+'];
  return (
    <div className="grid grid-cols-4 gap-2">
      {opts.map((o) => (
        <Chip key={o} selected={value === o} onClick={() => onChange(o)}>
          {o}
        </Chip>
      ))}
    </div>
  );
}

/* Right-hand tall image (Empire State centered) */
function Hero() {
  return (
    <div className="md:pl-2 h-full">
      <div className="h-full min-h-[560px] overflow-hidden rounded-xl border border-gray-200">
        <Image
          src="/images/empire-state.jpg"
          alt="City skyline"
          width={1600}
          height={1200}
          priority
          className="h-full w-full object-cover object-center"
        />
      </div>
    </div>
  );
}
