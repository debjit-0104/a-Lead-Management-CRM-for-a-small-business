import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Clock,
  FileSpreadsheet,
  Inbox,
  Kanban,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useToast } from '../components/toastContext.js';
import { publicApi } from '../lib/api.js';
import { formatCurrency } from '../lib/format.js';

const PREVIEW_STAGES = {
  New: [
    {
      name: 'David Okafor',
      company: 'Greenline Freight',
      dealAmount: 9400,
      note: 'Website contact inquiry · Unassigned',
      tag: 'Assign owner',
    },
    {
      name: 'Nadia Alvarez',
      company: 'Solstice Catering',
      dealAmount: 5200,
      note: 'Demo requested for Friday',
      tag: 'Follow-up scheduled',
    },
  ],
  Contacted: [
    {
      name: 'Marcus Vance',
      company: 'Oakridge Wholesale',
      dealAmount: 6800,
      note: 'Requested Q2 wholesale pricing sheet',
      tag: 'Follow-up due',
    },
    {
      name: 'Hannah Brooks',
      company: 'Sunridge Roasters',
      dealAmount: 11200,
      note: 'Reviewing team rollout options',
      tag: 'Needs next step',
    },
  ],
  Qualified: [
    {
      name: 'Elena Rostova',
      company: 'Harbor Design Studio',
      dealAmount: 18200,
      note: 'Sending final scope of work today',
      tag: 'Due today',
    },
    {
      name: 'Priya Nair',
      company: 'BrightCraft Goods',
      dealAmount: 14500,
      note: 'Waiting on revised quote sign-off',
      tag: 'High value',
    },
  ],
  Converted: [
    {
      name: 'Claire Bennett',
      company: 'Verve Wellness',
      dealAmount: 12000,
      note: 'Annual workspace plan active',
      tag: 'Won',
    },
    {
      name: 'Rohan Mehta',
      company: 'Kinetix Parts',
      dealAmount: 8500,
      note: 'Imported 180 spreadsheet contacts',
      tag: 'Won',
    },
  ],
};

const PRICING_TIERS = [
  {
    name: 'Self-Hosted Open',
    badge: null,
    prices: { USD: '$0', INR: '₹0', EUR: '€0' },
    cadence: 'forever · local SQLite',
    description:
      'Run the complete Node.js, React, and SQLite workspace on your own machine or team server.',
    features: [
      'Unlimited leads, notes, and follow-up dates',
      'Active team-member switcher & lead assignment',
      'Rule-based overdue & stale-deal insights',
      'USD, INR, and EUR currency display + CSV export',
    ],
    actionType: 'workspace',
    cta: 'Open Workspace',
  },
  {
    name: 'Team Cloud',
    badge: 'Recommended',
    prices: { USD: '$19', INR: '₹1,599', EUR: '€18' },
    cadence: 'per month · up to 10 seats',
    description:
      'Shared hosted workspace for small sales teams that want zero server upkeep and daily backups.',
    features: [
      'Everything in Self-Hosted Open Edition',
      'Shared team URL with optional passcode lock',
      'Automated daily encrypted database backups',
      'Direct web-form capture for your company site',
    ],
    actionType: 'plan',
    cta: 'Request Team Cloud',
  },
  {
    name: 'Guided Setup',
    badge: null,
    prices: { USD: '$49', INR: '₹3,999', EUR: '€45' },
    cadence: 'one-time onboarding',
    description:
      'Hands-on help importing messy spreadsheets, calibrating pipeline stages, and training your reps.',
    features: [
      'Spreadsheet & CSV cleanup + import',
      'Pipeline stage & source taxonomy setup',
      '45-minute team walkthrough session',
      '30 days of follow-up email support',
    ],
    actionType: 'plan',
    cta: 'Book Guided Setup',
  },
];

const FAQS = [
  {
    q: 'Where is our lead data stored?',
    a: 'All leads, team members, activities, and settings are stored locally in a SQLite database managed by your Node.js server. You can export a CSV of your leads or a complete JSON backup anytime.',
  },
  {
    q: 'How do the smart lead recommendations work?',
    a: 'LeadFlow runs deterministic local rules on your pipeline—flagging overdue follow-ups, deals scheduled for today, unassigned website inquiries, and high-value leads with no recent updates. There is no opaque AI guesswork.',
  },
  {
    q: 'Do website demo and contact forms actually save into the CRM?',
    a: 'Yes. Submitting the Book Demo modal or Contact form on this page writes a new record into the CRM database under the New stage and adds an alert to the workspace notification inbox.',
  },
  {
    q: 'Can we switch currencies between USD, INR, and EUR?',
    a: 'Yes. USD ($) is enabled by default, and you can switch between USD ($), INR (₹), and EUR (€) in workspace Settings with instant formatting updates across KPIs and deal tables.',
  },
  {
    q: 'Do team members need separate logins to get started?',
    a: 'No. By default, the workspace opens directly so small teams can get to work right away, switch the active team member in the top bar, and optionally enable a shared passcode lock in Settings.',
  },
  {
    q: 'Can we move from spreadsheets to LeadFlow?',
    a: 'Yes. You can add deals manually, capture incoming website leads directly, and export filtered views cleanly to CSV whenever you need to share numbers with accounting.',
  },
];

export default function LandingPage() {
  const { showToast } = useToast();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [previewStage, setPreviewStage] = useState('Qualified');
  const [pricingCurrency, setPricingCurrency] = useState('USD');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  useEffect(() => {
    let active = true;
    publicApi
      .getSummary()
      .then((summary) => {
        if (!active) return;
        if (summary?.defaultCurrency && ['USD', 'INR', 'EUR'].includes(summary.defaultCurrency)) {
          setPricingCurrency(summary.defaultCurrency);
        }
      })
      .catch(() => {
        // Keep USD fallback when backend summary is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [contactModal, setContactModal] = useState({ open: false, plan: '' });

  // Inline contact form state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    company: '',
    message: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [lastSubmittedLead, setLastSubmittedLead] = useState(null);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  // Demo modal form
  const [demoForm, setDemoForm] = useState({
    name: '',
    email: '',
    company: '',
    date: '',
  });
  const [demoSubmitting, setDemoSubmitting] = useState(false);

  // Contact modal form
  const [modalContactForm, setModalContactForm] = useState({
    name: '',
    email: '',
    company: '',
    message: '',
  });
  const [modalContactSubmitting, setModalContactSubmitting] = useState(false);

  async function handleInlineContact(e) {
    e.preventDefault();
    setContactSubmitting(true);
    try {
      const res = await publicApi.submitContact(contactForm);
      setLastSubmittedLead({
        name: contactForm.name,
        company: contactForm.company,
        id: res.leadId,
      });
      setContactForm({ name: '', email: '', company: '', message: '' });
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || 'Could not send inquiry.', 'error');
    } finally {
      setContactSubmitting(false);
    }
  }

  async function handleDemoSubmit(e) {
    e.preventDefault();
    setDemoSubmitting(true);
    try {
      const res = await publicApi.submitDemo(demoForm);
      setLastSubmittedLead({
        name: demoForm.name,
        company: demoForm.company,
        id: res.leadId,
      });
      setDemoForm({ name: '', email: '', company: '', date: '' });
      setDemoModalOpen(false);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || 'Could not schedule demo.', 'error');
    } finally {
      setDemoSubmitting(false);
    }
  }

  async function handleModalContactSubmit(e) {
    e.preventDefault();
    setModalContactSubmitting(true);
    try {
      const res = await publicApi.submitContact({
        ...modalContactForm,
        plan: contactModal.plan,
      });
      setLastSubmittedLead({
        name: modalContactForm.name,
        company: modalContactForm.company,
        id: res.leadId,
      });
      setModalContactForm({ name: '', email: '', company: '', message: '' });
      setContactModal({ open: false, plan: '' });
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit inquiry.', 'error');
    } finally {
      setModalContactSubmitting(false);
    }
  }

  async function handleNewsletterSubmit(e) {
    e.preventDefault();
    setNewsletterSubmitting(true);
    try {
      const res = await publicApi.subscribeNewsletter(newsletterEmail);
      setNewsletterEmail('');
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message || 'Subscription failed.', 'error');
    } finally {
      setNewsletterSubmitting(false);
    }
  }

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[#E7E5E0] bg-[#FAF9F6]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="text-base font-bold tracking-tight text-[#1C1917]">
              LeadFlow
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#57534E] md:flex">
            <a href="#workflow" className="transition-colors hover:text-[#1C1917]">
              Workflow
            </a>
            <a href="#capabilities" className="transition-colors hover:text-[#1C1917]">
              Capabilities
            </a>
            <a href="#pricing" className="transition-colors hover:text-[#1C1917]">
              Pricing
            </a>
            <a href="#faq" className="transition-colors hover:text-[#1C1917]">
              FAQ
            </a>
            <a href="#contact" className="transition-colors hover:text-[#1C1917]">
              Contact
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="rounded-lg border border-[#E7E5E0] bg-white px-3.5 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
            >
              Book Demo
            </button>
            <Link
              to="/workspace"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="rounded-lg border border-[#E7E5E0] bg-white p-2 text-[#1C1917] md:hidden"
            aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-[#E7E5E0] bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col space-y-2 text-sm font-medium text-[#1C1917]">
              {[
                ['#workflow', 'Workflow'],
                ['#capabilities', 'Capabilities'],
                ['#pricing', 'Pricing'],
                ['#faq', 'FAQ'],
                ['#contact', 'Contact'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg px-3 py-2 hover:bg-[#FAF9F6]"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E7E5E0] pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setDemoModalOpen(true);
                }}
                className="rounded-lg border border-[#E7E5E0] bg-white px-3 py-2.5 text-sm font-semibold text-[#1C1917]"
              >
                Book Demo
              </button>
              <Link
                to="/workspace"
                onClick={() => setMobileNavOpen(false)}
                className="inline-flex items-center justify-center rounded-lg bg-[#065F46] px-3 py-2.5 text-sm font-semibold text-white"
              >
                Open Workspace
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="border-b border-[#E7E5E0] py-14 sm:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#065F46]">
                Lead management for small sales teams
              </span>

              <h1 className="font-editorial mt-5 text-4xl leading-[1.08] tracking-tight text-[#1C1917] sm:text-5xl lg:text-[3.4rem]">
                Every warm inquiry, followed up{' '}
                <span className="italic text-[#065F46]">on time.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#57534E] sm:text-lg">
                LeadFlow gives owners and small sales teams one calm workspace to capture incoming requests, assign follow-up dates, and move deals from first reply to closed invoice—without enterprise bloat.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/workspace"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#065F46] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  Open Live Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(true)}
                  className="rounded-xl border border-[#E7E5E0] bg-white px-5 py-3 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
                >
                  Request a Demo
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E7E5E0] pt-6 text-xs font-medium text-[#57534E]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#065F46]" />
                  Direct workspace access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#065F46]" />
                  USD, INR & EUR support
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#065F46]" />
                  Local SQLite persistence
                </span>
              </div>
            </div>

            {/* Interactive Pipeline Snapshot */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#E7E5E0] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EEE8] pb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[#78716C] uppercase">
                      Interactive Workspace Preview
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-[#1C1917]">
                      Pipeline Stage Explorer
                    </h2>
                  </div>
                  <Link
                    to="/workspace"
                    className="text-xs font-semibold text-[#065F46] hover:underline"
                  >
                    Open full CRM →
                  </Link>
                </div>

                {/* Stage Switcher Tabs */}
                <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4F2EC] p-1 sm:grid-cols-4">
                  {Object.keys(PREVIEW_STAGES).map((stage) => {
                    const active = previewStage === stage;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setPreviewStage(stage)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-white text-[#1C1917] shadow-xs'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {stage}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 space-y-2.5">
                  {PREVIEW_STAGES[previewStage].map((item) => (
                    <Link
                      key={item.name}
                      to="/workspace"
                      className="group block cursor-pointer rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] p-3.5 transition-all hover:border-[#065F46]/45 hover:bg-white"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#1C1917] transition-colors group-hover:text-[#065F46]">
                              {item.name}
                            </p>
                            <StatusBadge status={previewStage} />
                          </div>
                          <p className="text-xs text-[#57534E]">{item.company}</p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#1C1917] tabular-nums">
                          {formatCurrency(item.dealAmount, pricingCurrency)}
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E5E0]/70 pt-2 text-xs">
                        <span className="text-[#57534E]">{item.note}</span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#065F46] ring-1 ring-[#E7E5E0] transition-colors group-hover:bg-[#ECFDF5]">
                          {item.tag}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-[#065F46]">
                  <span className="flex items-center gap-2 font-medium">
                    <Sparkles className="h-4 w-4 shrink-0" />
                    Demo & contact forms on this site land directly in your New column.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Grounded Problem -> Workflow Replacement Band */}
        <section id="workflow" className="scroll-mt-16 border-b border-[#E7E5E0] bg-[#F4F2EC]/60 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                Why small teams switch
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-[#1C1917] sm:text-4xl">
                Replace scattered workarounds with one shared ledger.
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  icon: Inbox,
                  from: 'Buried inbox & chat threads',
                  to: 'Direct inquiry capture',
                  detail:
                    'Website demo bookings and contact forms feed straight into your CRM with context and timestamps.',
                },
                {
                  icon: FileSpreadsheet,
                  from: 'Stale spreadsheet tabs',
                  to: 'Table + Pipeline Board',
                  detail:
                    'Switch between a filterable deal table and a 4-stage pipeline board without broken formulas.',
                },
                {
                  icon: Clock,
                  from: 'Missed follow-up callbacks',
                  to: 'Local rule-based reminders',
                  detail:
                    'Automatically highlights overdue dates, due-today calls, and high-value deals going quiet.',
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.to}
                    className="rounded-2xl border border-[#E7E5E0] bg-white p-6"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] text-[#065F46]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="mt-4 text-xs font-medium text-[#78716C] line-through">
                      {step.from}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#1C1917]">
                      {step.to}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                      {step.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="capabilities" className="scroll-mt-16 border-b border-[#E7E5E0] py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                Capabilities
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-[#1C1917] sm:text-4xl">
                Built around what a small sales team checks every morning.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {[
                {
                  icon: Kanban,
                  title: 'Clear stages & honest revenue math',
                  desc: 'Track deals across New, Contacted, Qualified, Converted, and Lost. Won Revenue reflects closed Converted deals separately from open pipeline value.',
                },
                {
                  icon: Sparkles,
                  title: 'Transparent local smart insights',
                  desc: 'Deterministic checks surface overdue follow-ups, unassigned web inquiries, and quiet high-value opportunities—clickable straight to the filtered list.',
                },
                {
                  icon: Users,
                  title: 'Team switcher & optional passcode lock',
                  desc: 'Open the workspace directly without login hurdles, switch the active rep in the header, and optionally lock workspace access with a passcode in Settings.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Multi-currency & clean exports',
                  desc: 'Format numbers in USD ($), INR (₹), or EUR (€), preserve call notes on every edit, and export clean CSV spreadsheets or full JSON backups anytime.',
                },
              ].map((cap) => {
                const Icon = cap.icon;
                return (
                  <article
                    key={cap.title}
                    className="flex gap-4 rounded-2xl border border-[#E7E5E0] bg-white p-6"
                  >
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-[#065F46]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[#1C1917]">
                        {cap.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                        {cap.desc}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Grounded Pricing */}
        <section id="pricing" className="scroll-mt-16 border-b border-[#E7E5E0] bg-[#F4F2EC]/60 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                  Straightforward Pricing
                </p>
                <h2 className="font-editorial mt-2 text-3xl text-[#1C1917] sm:text-4xl">
                  Start free in your browser, or add guided hosting.
                </h2>
              </div>

              {/* Currency Preview Switcher */}
              <div className="inline-flex self-start rounded-xl border border-[#E7E5E0] bg-white p-1">
                {['USD', 'INR', 'EUR'].map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setPricingCurrency(curr)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      pricingCurrency === curr
                        ? 'bg-[#065F46] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {PRICING_TIERS.map((tier) => {
                const featured = Boolean(tier.badge);
                return (
                  <article
                    key={tier.name}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-6 ${
                      featured
                        ? 'border-[#065F46] ring-1 ring-[#065F46]/15'
                        : 'border-[#E7E5E0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold text-[#1C1917]">
                          {tier.name}
                        </h3>
                        {tier.badge && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#065F46]">
                            {tier.badge}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-[#1C1917] tabular-nums">
                          {tier.prices[pricingCurrency]}
                        </span>
                        <span className="text-xs text-[#78716C]">{tier.cadence}</span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#57534E]">
                        {tier.description}
                      </p>

                      <ul className="mt-5 space-y-2.5 border-t border-[#F0EEE8] pt-5 text-sm text-[#1C1917]">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7">
                      {tier.actionType === 'workspace' ? (
                        <Link
                          to="/workspace"
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E5E0] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F3F1EC]"
                        >
                          {tier.cta}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setContactModal({ open: true, plan: tier.name })}
                          className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                            featured
                              ? 'bg-[#065F46] text-white hover:bg-[#047857]'
                              : 'border border-[#E7E5E0] bg-white text-[#1C1917] hover:bg-[#F3F1EC]'
                          }`}
                        >
                          {tier.cta}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Grounded Small-Business Use Cases */}
        <section id="stories" className="scroll-mt-16 border-b border-[#E7E5E0] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                Who uses this workflow
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-[#1C1917] sm:text-4xl">
                Designed for 1–10 person teams closing real deals.
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  team: 'Service Studios & Agencies',
                  summary:
                    'Keep retainer proposals, discovery call notes, and proposal follow-up dates visible in one place instead of personal calendars.',
                },
                {
                  team: 'Wholesale & Local Suppliers',
                  summary:
                    'Track sample requests, quote values in USD, INR, or EUR, and repeat account handoffs across inside sales reps.',
                },
                {
                  team: 'Independent Consultants',
                  summary:
                    'Capture website inquiries straight into a quiet, fast CRM without paying per-seat fees for features you never open.',
                },
              ].map((card) => (
                <div
                  key={card.team}
                  className="rounded-2xl border border-[#E7E5E0] bg-white p-6"
                >
                  <h3 className="text-base font-semibold text-[#1C1917]">
                    {card.team}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                    {card.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-b border-[#E7E5E0] bg-[#F4F2EC]/60 py-14 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                FAQ
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-[#1C1917] sm:text-4xl">
                Practical questions, honest answers.
              </h2>
            </div>

            <div className="mt-10 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-[#E7E5E0] bg-white"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAF9F6] sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#57534E] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#F0EEE8] px-6 py-4 text-sm leading-relaxed text-[#57534E]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Connected Contact & Newsletter */}
        <section id="contact" className="scroll-mt-16 py-14 sm:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6 sm:p-8 lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-[#065F46] uppercase">
                Try Live Website Capture
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-[#1C1917]">
                Send an inquiry straight to the CRM.
              </h2>
              <p className="mt-2 text-sm text-[#57534E]">
                Submit this form as a prospective customer—then open the Workspace to see the lead saved in SQLite with your message in Notes.
              </p>

              {lastSubmittedLead && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#065F46]">
                  <span>
                    Saved <strong>{lastSubmittedLead.name}</strong> ({lastSubmittedLead.company}) to your CRM.
                  </span>
                  <Link
                    to="/workspace"
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    View in Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}

              <form onSubmit={handleInlineContact} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#57534E]">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Alex Mercer"
                      className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#57534E]">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="alex@company.com"
                      className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    Company *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.company}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, company: e.target.value }))
                    }
                    placeholder="Oakwood Supply Co."
                    className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#57534E]">
                    Message *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm((p) => ({ ...p, message: e.target.value }))
                    }
                    placeholder="Tell us about your team size and current lead tracking setup..."
                    className="mt-1 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#065F46] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
                >
                  {contactSubmitting ? 'Sending...' : 'Send Inquiry to CRM'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div className="rounded-2xl border border-[#E7E5E0] bg-[#1C1917] p-6 text-[#FAF9F6] sm:p-8">
                <p className="text-xs font-semibold tracking-wider text-emerald-300 uppercase">
                  Ready to explore?
                </p>
                <h3 className="font-editorial mt-2 text-3xl text-white">
                  Jump directly into the live workspace.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-300">
                  Inspect the pre-seeded small-business pipeline, filter overdue follow-ups, test multi-currency formatting, or add your own team members.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/workspace"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                  >
                    Open Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="rounded-xl border border-stone-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800"
                  >
                    Book Demo
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6">
                <h3 className="text-base font-semibold text-[#1C1917]">
                  Release notes & follow-up tips
                </h3>
                <p className="mt-1 text-sm text-[#57534E]">
                  Occasional product updates and practical small-business pipeline guides.
                </p>
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    aria-label="Newsletter email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="flex-1 rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#065F46] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={newsletterSubmitting}
                    className="rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-60"
                  >
                    {newsletterSubmitting ? 'Saving...' : 'Subscribe'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E7E5E0] bg-[#F4F2EC]/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-sm text-[#57534E] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark size={22} />
            <span className="font-semibold text-[#1C1917]">LeadFlow CRM</span>
            <span>·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#workflow" className="hover:text-[#1C1917]">
              Workflow
            </a>
            <a href="#pricing" className="hover:text-[#1C1917]">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#1C1917]">
              FAQ
            </a>
            <Link to="/workspace" className="font-semibold text-[#065F46] hover:underline">
              Open Workspace
            </Link>
            <a
              href="#top"
              className="inline-flex items-center gap-1 hover:text-[#1C1917]"
            >
              Top
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>

      {/* Book Demo Modal */}
      <Modal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Book a Walkthrough"
        subtitle="Creates a Website Demo lead directly inside your CRM workspace"
      >
        <form onSubmit={handleDemoSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={demoForm.name}
              onChange={(e) => setDemoForm((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Email *
            </label>
            <input
              type="email"
              required
              value={demoForm.email}
              onChange={(e) => setDemoForm((p) => ({ ...p, email: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Company *
            </label>
            <input
              type="text"
              required
              value={demoForm.company}
              onChange={(e) =>
                setDemoForm((p) => ({ ...p, company: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Preferred Date *
            </label>
            <input
              type="date"
              required
              value={demoForm.date}
              onChange={(e) => setDemoForm((p) => ({ ...p, date: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7E5E0] pt-4">
            <button
              type="button"
              onClick={() => setDemoModalOpen(false)}
              className="rounded-lg border border-[#E7E5E0] px-4 py-2 text-sm font-medium text-[#1C1917]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={demoSubmitting}
              className="rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
            >
              {demoSubmitting ? 'Scheduling...' : 'Schedule Demo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Plan / Contact Modal */}
      <Modal
        open={contactModal.open}
        onClose={() => setContactModal({ open: false, plan: '' })}
        title={contactModal.plan ? `Inquire about ${contactModal.plan}` : 'Contact Us'}
        subtitle="Saved directly into your CRM workspace as a new inquiry"
      >
        <form onSubmit={handleModalContactSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={modalContactForm.name}
              onChange={(e) =>
                setModalContactForm((p) => ({ ...p, name: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Email *
            </label>
            <input
              type="email"
              required
              value={modalContactForm.email}
              onChange={(e) =>
                setModalContactForm((p) => ({ ...p, email: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Company *
            </label>
            <input
              type="text"
              required
              value={modalContactForm.company}
              onChange={(e) =>
                setModalContactForm((p) => ({ ...p, company: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Notes / Requirements *
            </label>
            <textarea
              rows={3}
              required
              value={modalContactForm.message}
              onChange={(e) =>
                setModalContactForm((p) => ({ ...p, message: e.target.value }))
              }
              placeholder="Team size, preferred currency, or migration details..."
              className="mt-1 w-full rounded-lg border border-[#E7E5E0] px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7E5E0] pt-4">
            <button
              type="button"
              onClick={() => setContactModal({ open: false, plan: '' })}
              className="rounded-lg border border-[#E7E5E0] px-4 py-2 text-sm font-medium text-[#1C1917]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={modalContactSubmitting}
              className="rounded-lg bg-[#065F46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
            >
              {modalContactSubmitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
