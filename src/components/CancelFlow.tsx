// 'use client';

// import Image from 'next/image';
// import { useEffect, useMemo, useState } from 'react';

// type Variant = 'A' | 'B';

// type InitPayload = {
//   cancellationId: string;
//   variant: Variant;
//   priceCents: number;
//   offerPriceCents: number;
// };

// type Step =
//   | 'gate'
//   | 'offer'                // no-branch step 1 (B only)
//   | 'no-usage'             // no-branch step 2
//   | 'no-reason'            // no-branch step 3
//   | 'no-end'               // no-branch end
//   | 'yes-survey'           // yes-branch step 1
//   | 'yes-freeText'         // yes-branch step 2
//   | 'yes-visa'             // yes-branch step 3
//   | 'yes-end'              // yes-branch end
//   | 'accepted-downsell';   // success screen if user accepts offer

// function money(cents: number) {
//   return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
// }

// export default function CancelFlow() {
//   const [init, setInit] = useState<InitPayload | null>(null);
//   const [step, setStep] = useState<Step>('gate');
//   const [loading, setLoading] = useState(true);

//   // fetch/init
//   useEffect(() => {
//     (async () => {
//       const res = await fetch('/api/cancel/initialize', { method: 'POST' });
//       const data = await res.json();
//       setInit(data);
//       setLoading(false);
//     })();
//   }, []);

//   const header = (
//     <div className="flex items-center justify-between px-4 py-3">
//       <button onClick={() => history.back()} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
//       <div className="text-xs font-medium text-gray-500">
//         {step === 'no-end' || step === 'yes-end' ? 'Subscription Cancelled' : 'Subscription Cancellation'}
//       </div>
//       <div className="flex items-center gap-1" aria-label="progress">
//         {/* simple pill progress - we tweak which are green by step */}
//         <span className={`h-1.5 w-6 rounded-full ${['gate','offer'].includes(step) ? 'bg-green-500' : 'bg-green-500'}`} />
//         <span className={`h-1.5 w-6 rounded-full ${['no-usage','yes-survey','yes-freeText'].includes(step) ? 'bg-green-500' : 'bg-gray-200'}`} />
//         <span className={`h-1.5 w-6 rounded-full ${['no-reason','yes-visa','no-end','yes-end','accepted-downsell'].includes(step) ? 'bg-green-500' : 'bg-gray-200'}`} />
//       </div>
//     </div>
//   );

//   if (loading || !init) {
//     return (
//       <div className="mx-auto w-full max-w-[960px] rounded-2xl border bg-white p-6 shadow-sm">Loading…</div>
//     );
//   }

//   // --------- Screens ----------
//   if (step === 'gate') {
//     return (
//       <Card>
//         {header}
//         <Divider />
//         <BodyTwoCol>
//           <div>
//             <h1 className="text-[28px] leading-8 font-semibold text-gray-900">Hey mate,<br/>Quick one before you go.</h1>
//             <p className="mt-2 text-[22px] leading-7 font-semibold italic text-gray-900">Have you found a job yet?</p>
//             <p className="mt-2 text-sm text-gray-600">Whatever your answer, we just want to help you take the next step. With visa support, or by hearing how we can do better.</p>
//             <div className="mt-6 space-y-3">
//               <Ghost onClick={() => setStep('yes-survey')}>Yes, I’ve found a job</Ghost>
//               <Ghost onClick={() => setStep(init.variant === 'B' ? 'offer' : 'no-usage')}>Not yet – I’m still looking</Ghost>
//             </div>
//           </div>
//           <Hero />
//         </BodyTwoCol>
//       </Card>
//     );
//   }

//   if (step === 'offer') {
//     return (
//       <Card>
//         {header}
//         <Divider />
//         <BodyTwoCol>
//           <div>
//             <h2 className="text-[28px] font-semibold leading-8 text-gray-900">
//               We built this to help you land the job, this makes it a little easier.
//             </h2>
//             <p className="mt-2 text-gray-700">We’ve been there and we’re here to help you.</p>

//             <div className="mt-5 rounded-xl border-2 border-[#e9d5ff] bg-[#f5f3ff] p-4">
//               <p className="text-sm">
//                 <span className="underline font-semibold">Here’s $10 off until you find a job.</span>
//               </p>
//               <div className="mt-2 flex items-baseline justify-between gap-2">
//                 <div className="text-sm">
//                   <div className="font-semibold">{money(init.offerPriceCents)} <span className="text-xs text-gray-500">/month</span></div>
//                   <div className="text-xs line-through text-gray-500">{money(init.priceCents)}</div>
//                 </div>
//                 <button
//                   className="inline-flex w-44 items-center justify-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
//                   onClick={async () => {
//                     await fetch('/api/cancel/accept-downsell', {
//                       method: 'POST',
//                       headers: { 'Content-Type': 'application/json' },
//                       body: JSON.stringify({ cancellationId: init.cancellationId }),
//                     });
//                     setStep('accepted-downsell');
//                   }}
//                 >
//                   Get $10 off
//                 </button>
//               </div>
//               <p className="mt-2 text-[11px] text-gray-500">You won’t be charged until your next billing date.</p>
//             </div>

//             <button
//               className="mt-3 w-full rounded-lg border px-4 py-3 text-left text-[15px] font-medium text-gray-900 hover:bg-gray-50"
//               onClick={() => setStep('no-usage')}
//             >
//               No thanks
//             </button>
//           </div>
//           <Hero />
//         </BodyTwoCol>
//       </Card>
//     );
//   }

//   if (step === 'accepted-downsell') {
//     return (
//       <Card compact>
//         <div className="px-4 py-3 flex items-center justify-between">
//           <div className="text-xs font-medium text-gray-500">Subscription</div>
//           <button className="text-gray-400" onClick={() => history.back()}>✕</button>
//         </div>
//         <Divider />
//         <BodyTwoCol>
//           <div>
//             <h2 className="text-[28px] font-semibold leading-8">Great choice, mate!</h2>
//             <p className="mt-1 text-gray-700">You’re still on the path to your dream role. Let’s make it happen together!</p>
//             <button className="mt-6 w-full rounded-lg bg-[#8b5cf6] px-4 py-3 text-white">Land your dream role</button>
//           </div>
//           <Hero />
//         </BodyTwoCol>
//       </Card>
//     );
//   }

//   // TODO NEXT: implement 'no-usage', 'no-reason', 'no-end', and yes-branch screens
//   return (
//     <Card><div className="p-6">TODO: next steps screens…</div></Card>
//   );
// }

// /* ---------- small UI helpers ---------- */
// function Card({ children, compact }: { children: React.ReactNode; compact?: boolean }) {
//   return (
//     <div className={`mx-auto w-full max-w-[960px] rounded-[20px] border border-blue-200 bg-white shadow-sm ${compact ? '' : ''}`}>
//       {children}
//     </div>
//   );
// }
// function Divider() { return <div className="h-px bg-gray-100" />; }
// function BodyTwoCol({ children }: { children: React.ReactNode }) {
//   return <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">{children}</div>;
// }
// function Ghost({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
//   return (
//     <button onClick={onClick} className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left text-[15px] font-medium hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#8952fc]">
//       {children}
//     </button>
//   );
// }
// function Hero() {
//   return (
//     <div className="md:pl-2">
//       <div className="overflow-hidden rounded-xl border border-gray-200">
//         <Image src="/images/empire-state.jpg" alt="City skyline" width={1200} height={900} priority className="h-full w-full object-cover" />
//       </div>
//     </div>
//   );
// }
