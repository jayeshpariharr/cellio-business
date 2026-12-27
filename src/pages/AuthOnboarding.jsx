import React, { useState, useEffect } from 'react';
import {
  Store, Wrench, Layers, User, ArrowRight, ArrowLeft, CheckCircle2,
  ShieldCheck, Upload, Sparkles, Building2, Check,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { BrandLogo } from '../components/BrandLogo';
import { Button, Badge } from '../components/UI';
import {
  BUSINESS_MODES, BUSINESS_SIZES, ALL_MODULES, ONBOARDING_METHODS, ONBOARDING_DRAFT_KEY,
} from '../constants/config';

const STEPS = [
  { id: 1, title: 'Account' },
  { id: 2, title: 'Business Type' },
  { id: 3, title: 'Size' },
  { id: 4, title: 'Details' },
  { id: 5, title: 'Modules' },
  { id: 6, title: 'Setup Method' },
  { id: 7, title: 'Verify' },
  { id: 8, title: 'Launch' },
];

export function AuthOnboarding() {
  const { switchDemoPreset, completeOnboarding } = useBusiness();
  const [view, setView] = useState('login'); // 'login' | 'onboard'
  const [step, setStep] = useState(1);

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(ONBOARDING_DRAFT_KEY);
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return {
      ownerName: '', email: '', phone: '', mode: 'both', size: 'small_shop', name: '',
      address: '', serviceArea: 'Vapi, Gunjan, Chala', hours: '10:00 AM – 9:00 PM',
      gstStatus: 'Unregistered', categories: ['Smartphones', 'Accessories'],
      repairSpecializations: ['Screen Replacement', 'Battery'], employeeCount: 3, branchCount: 1,
      capabilities: [...BUSINESS_MODES.both.defaultCapabilities],
      enabledModules: [...BUSINESS_MODES.both.defaultModules],
      onboardingMethod: 'fresh', verifyAgreed: true,
    };
  });

  // Auto-save onboarding draft so refreshing never wipes progress!
  useEffect(() => {
    if (view === 'onboard') {
      try { localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(form)); } catch { /* ignore */ }
    }
  }, [form, view]);

  const selectMode = (modeId) => {
    setForm((prev) => ({
      ...prev,
      mode: modeId,
      capabilities: [...BUSINESS_MODES[modeId].defaultCapabilities],
      enabledModules: prev.size === 'solo'
        ? BUSINESS_MODES[modeId].defaultModules.filter((m) => m !== 'staff')
        : [...BUSINESS_MODES[modeId].defaultModules],
    }));
  };

  const selectSize = (sizeId) => {
    setForm((prev) => ({
      ...prev,
      size: sizeId,
      enabledModules:
        sizeId === 'solo'
          ? prev.enabledModules.filter((m) => m !== 'staff')
          : Array.from(new Set([...prev.enabledModules, 'staff'])),
    }));
  };

  const toggleMod = (modId) => {
    setForm((prev) => ({
      ...prev,
      enabledModules: prev.enabledModules.includes(modId)
        ? prev.enabledModules.filter((m) => m !== modId)
        : [...prev.enabledModules, modId],
    }));
  };

  const handleLaunch = () => {
    try { localStorage.removeItem(ONBOARDING_DRAFT_KEY); } catch { /* ignore */ }
    completeOnboarding({
      profile: {
        name: form.name || 'My Cellio Business',
        ownerName: form.ownerName || 'Business Owner',
        phone: form.phone || '',
        email: form.email || '',
        address: form.address || 'Vapi, Gujarat',
        serviceArea: form.serviceArea,
        hours: form.hours,
        gstStatus: form.gstStatus,
        categories: form.categories,
        repairSpecializations: form.repairSpecializations,
        employeeCount: Number(form.employeeCount) || 1,
        branchCount: Number(form.branchCount) || 1,
      },
      mode: form.mode,
      size: form.size,
      capabilities: form.capabilities || BUSINESS_MODES[form.mode].defaultCapabilities,
      enabledModules: form.enabledModules,
      onboardingMethod: form.onboardingMethod,
    });
  };

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-[#F8FAFD] flex flex-col lg:flex-row">
        {/* Left Brand Panel */}
        <div className="lg:w-[44%] bg-[#15243B] text-white p-8 sm:p-12 flex flex-col justify-between">
          <div>
            <BrandLogo variant="dark" />
            <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Daily business operating system for mobile shops &amp; repair workshops.
            </h1>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
              Manage IMEI stock, POS billing, spare parts, repair jobs, warranties, Udhari, staff, cashbook, and optional Cellio marketplace leads — independent and useful from day one.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                'IMEI & quantity inventory',
                'Repair lifecycle & checklists',
                'Role-based staff permissions',
                'English, Hindi & Gujarati',
              ].map((pt) => (
                <div key={pt} className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-3 py-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#FFB800] shrink-0" />
                  <span className="font-medium text-slate-100">{pt}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-10 pt-5 border-t border-white/10 text-[11px] text-slate-400">
            Frontend Prototype — Do not enter real passwords, Aadhaar, PAN, or bank details. All demo logins run locally in your browser.
          </div>
        </div>

        {/* Right Demo Logins & CTA */}
        <div className="flex-1 p-6 sm:p-12 flex items-center justify-center">
          <div className="w-full max-w-xl">
            <div className="flex items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[#172033]">Open Cellio Business</h2>
                <p className="text-sm text-[#64748B] mt-1">Select a demo workspace or start the 8-step setup wizard.</p>
              </div>
              <Badge tone="amber">Demo Mode</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => switchDemoPreset('retail', 'owner')}
                className="card-base p-4 text-left hover:border-[#1458DD] hover:shadow-elevated transition group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF5FF] text-[#1458DD]">
                    <Store className="h-5 w-5" />
                  </span>
                  <Badge tone="blue">Mode A</Badge>
                </div>
                <div className="text-sm font-bold text-[#172033] group-hover:text-[#1458DD]">Mobile &amp; Electronics Shop</div>
                <p className="text-xs text-[#64748B] mt-1">Inventory, IMEI, POS billing, RePick, brand schemes, Udhari, staff &amp; Cellio Ads.</p>
              </button>

              <button
                type="button"
                onClick={() => switchDemoPreset('repair', 'owner')}
                className="card-base p-4 text-left hover:border-[#1458DD] hover:shadow-elevated transition group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3D1] text-[#8A5A00]">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <Badge tone="amber">Mode B</Badge>
                </div>
                <div className="text-sm font-bold text-[#172033] group-hover:text-[#1458DD]">Repair Workshop</div>
                <p className="text-xs text-[#64748B] mt-1">Jobs Kanban, diagnosis, estimates, spare parts, warranties, tools &amp; repair leads.</p>
              </button>

              <button
                type="button"
                onClick={() => switchDemoPreset('both', 'owner')}
                className="card-base p-4 text-left hover:border-[#1458DD] hover:shadow-elevated transition group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#16865B]">
                    <Layers className="h-5 w-5" />
                  </span>
                  <Badge tone="green">Mode C</Badge>
                </div>
                <div className="text-sm font-bold text-[#172033] group-hover:text-[#1458DD]">Retail + Repair Combined</div>
                <p className="text-xs text-[#64748B] mt-1">Unified showroom + workshop sharing customers, finance, staff &amp; branches.</p>
              </button>

              <button
                type="button"
                onClick={() => switchDemoPreset('solo_repair', 'owner')}
                className="card-base p-4 text-left hover:border-[#1458DD] hover:shadow-elevated transition group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#15243B]">
                    <User className="h-5 w-5" />
                  </span>
                  <Badge tone="slate">Solo Tech</Badge>
                </div>
                <div className="text-sm font-bold text-[#172033] group-hover:text-[#1458DD]">Independent Technician</div>
                <p className="text-xs text-[#64748B] mt-1">Simplified home/doorstep view — hides unnecessary payroll &amp; attendance.</p>
              </button>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button size="lg" className="flex-1" icon={Sparkles} onClick={() => { setView('onboard'); setStep(1); }}>
                Start New Business Onboarding (8 Steps)
              </Button>
              <Button size="lg" variant="secondary" onClick={() => switchDemoPreset('both', 'technician')}>
                Test Technician Role View
              </Button>
            </div>

            <div className="mt-5 rounded-xl border border-[#DCE8FF] bg-[#EFF5FF] px-4 py-3 text-xs text-[#103FA3]">
              <strong>Safe Demo Notice:</strong> Customer-facing Cellio marketplace remains completely separate and unmodified. Ads created in Cellio Business preview locally via shared demo storage.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 8-Step Onboarding Wizard
  return (
    <div className="min-h-screen bg-[#F8FAFD] py-6 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo />
          <Button variant="ghost" size="sm" onClick={() => setView('login')}>
            Back to Demo Logins
          </Button>
        </div>

        {/* Step progress bar */}
        <div className="card-base p-4 mb-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B] mb-2">
            <span>Step {step} of 8: <strong className="text-[#172033]">{STEPS[step - 1].title}</strong></span>
            <span>{Math.round((step / 8) * 100)}%</span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`h-2 rounded-full transition ${s.id <= step ? 'bg-[#1458DD]' : 'bg-[#E2E8F0]'}`}
                aria-label={`Step ${s.id}: ${s.title}`}
              />
            ))}
          </div>
        </div>

        <div className="card-base p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">Create demo business account</h2>
              <p className="text-sm text-[#64748B]">Do not enter real sensitive passwords or identity numbers in this frontend prototype.</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-base">Owner / Technician Name</label>
                  <input className="input-base" placeholder="e.g. Rajesh Patel" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">Contact Phone (Demo)</label>
                  <input className="input-base" placeholder="+91 98250 00000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label-base">Email (Optional)</label>
                <input className="input-base" type="email" placeholder="owner@yourshop.example" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">What type of business do you run?</h2>
              <p className="text-sm text-[#64748B]">Business type chooses your default modules. You can enable more later without losing any data.</p>
              <div className="space-y-3">
                {[
                  { id: 'retail', title: 'I sell phones and electronics', sub: BUSINESS_MODES.retail.description, icon: Store },
                  { id: 'repair', title: 'I repair phones and electronics', sub: BUSINESS_MODES.repair.description, icon: Wrench },
                  { id: 'both', title: 'I do both (Retail + Repair)', sub: BUSINESS_MODES.both.description, icon: Layers },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = form.mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => selectMode(opt.id)}
                      className={`w-full flex items-start gap-4 rounded-xl border-2 p-4 text-left transition ${active ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0] hover:border-[#5487ED]'}`}
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-[#1458DD] text-white' : 'bg-slate-100 text-[#475569]'}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-[#172033]">{opt.title}</div>
                        <div className="text-xs text-[#64748B] mt-0.5">{opt.sub}</div>
                      </div>
                      {active && <CheckCircle2 className="h-5 w-5 text-[#1458DD] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">Select your business size</h2>
              <p className="text-sm text-[#64748B]">Solo operators automatically get a cleaner interface without payroll or attendance clutter.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {BUSINESS_SIZES.map((sz) => {
                  const active = form.size === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => selectSize(sz.id)}
                      className={`rounded-xl border-2 p-4 text-left transition ${active ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0] hover:border-[#5487ED]'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#172033]">{sz.label}</span>
                        {active && <Check className="h-4 w-4 text-[#1458DD]" />}
                      </div>
                      <p className="text-xs text-[#64748B] mt-1">{sz.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">Business information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-base">Business / Workshop Name</label>
                  <input className="input-base" placeholder="e.g. Patel Mobile & Fix" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">GST Registration Status</label>
                  <select className="input-base" value={form.gstStatus} onChange={(e) => setForm({ ...form, gstStatus: e.target.value })}>
                    <option>Unregistered</option>
                    <option>Registered (Regular)</option>
                    <option>Composition Scheme</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="label-base">Shop / Workshop Address</label>
                  <input className="input-base" placeholder="Street, area, city, PIN" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">Service Area</label>
                  <input className="input-base" value={form.serviceArea} onChange={(e) => setForm({ ...form, serviceArea: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">Operating Hours</label>
                  <input className="input-base" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">Number of Employees</label>
                  <input className="input-base" type="number" min="1" value={form.employeeCount} onChange={(e) => setForm({ ...form, employeeCount: e.target.value })} />
                </div>
                <div>
                  <label className="label-base">Number of Branches</label>
                  <input className="input-base" type="number" min="1" value={form.branchCount} onChange={(e) => setForm({ ...form, branchCount: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">Choose required modules</h2>
              <p className="text-sm text-[#64748B]">Turn modules on or off anytime later in Settings — your existing records remain safe.</p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {ALL_MODULES.map((m) => {
                  const checked = form.enabledModules.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-pointer transition ${checked ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0] hover:bg-slate-50'}`}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleMod(m.id)} className="h-4 w-4 rounded text-[#1458DD] focus:ring-[#1458DD]" />
                      <span className="text-xs font-semibold text-[#172033] flex-1">{m.label}</span>
                      <span className="text-[10px] uppercase text-[#64748B]">{m.group}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">How would you like to start?</h2>
              <div className="space-y-2.5">
                {ONBOARDING_METHODS.map((om) => {
                  const active = form.onboardingMethod === om.id;
                  return (
                    <button
                      key={om.id}
                      type="button"
                      onClick={() => setForm({ ...form, onboardingMethod: om.id })}
                      className={`w-full flex items-center justify-between rounded-xl border-2 p-3.5 text-left ${active ? 'border-[#1458DD] bg-[#EFF5FF]/60' : 'border-[#E2E8F0]'}`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#172033]">{om.label}</div>
                        <div className="text-xs text-[#64748B]">{om.desc}</div>
                      </div>
                      {active && <CheckCircle2 className="h-5 w-5 text-[#1458DD]" />}
                    </button>
                  );
                })}
              </div>
              {form.onboardingMethod === 'import' && (
                <div className="rounded-xl border border-dashed border-[#5487ED] bg-[#EFF5FF]/40 p-4 text-xs text-[#103FA3] flex items-center gap-3">
                  <Upload className="h-5 w-5 shrink-0" />
                  <span>You can import CSV stock, spare parts, or customer sheets right inside Stock &amp; Settings after launching.</span>
                </div>
              )}
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#172033]">Business verification (Demo placeholder)</h2>
              <div className="rounded-xl border border-[#F6DF98] bg-[#FFF3D1] p-4 text-xs text-[#8A5A00]">
                <strong>Security Notice:</strong> This frontend prototype does <em>not</em> collect actual GST certificates, PAN/Aadhaar, or bank documents. Production verification will use encrypted server-side upload and manual approval.
              </div>
              <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-[#16865B] shrink-0 mt-0.5" />
                <div className="text-xs text-[#475569]">
                  <div className="font-bold text-[#172033]">Ready for demo verification</div>
                  <p className="mt-1">Business: <strong>{form.name || 'My Cellio Business'}</strong> · Mode: <strong>{BUSINESS_MODES[form.mode].label}</strong> · Modules: <strong>{form.enabledModules.length}</strong></p>
                </div>
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#16865B]">
                <Building2 className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-[#172033]">Your workspace is ready</h2>
              <p className="text-sm text-[#64748B] max-w-md mx-auto">
                We’ve prepared <strong>{form.name || 'your business'}</strong> with {form.enabledModules.length} enabled modules and realistic demo records so you can test every workflow immediately.
              </p>
              <Button size="lg" icon={ArrowRight} onClick={handleLaunch}>
                Open Personalized Dashboard
              </Button>
            </div>
          )}

          {step < 8 && (
            <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
              <Button variant="secondary" icon={ArrowLeft} disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>
                Back
              </Button>
              <Button icon={ArrowRight} onClick={() => setStep((s) => Math.min(8, s + 1))}>
                {step === 7 ? 'Complete & Review' : 'Continue'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
