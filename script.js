/* ═══════════════════════════════════════════
   LeadFlow CRM — script.js
   ═══════════════════════════════════════════ */

const toggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
const navActions = document.querySelector('.nav-actions');
const year = document.getElementById('year');

if (year) {
  year.textContent = new Date().getFullYear();
}

function getLocalDateOffset(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Default demo date input to tomorrow
const demoDateInput = document.getElementById('demo-date-input');
if (demoDateInput && !demoDateInput.value) {
  demoDateInput.value = getLocalDateOffset(1);
  demoDateInput.min = getLocalDateOffset(0);
}

// Mobile menu toggle
if (toggle && navLinks && navActions) {
  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navActions.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelectorAll('.nav-links a, .nav-actions a, .nav-actions button').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navActions.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Interactive Hero Pipeline Preview
const PREVIEW_STAGE_DATA = {
  New: {
    company: 'Design Studio',
    lead: 'Priya Nair',
    dueBadge: 'Due +1d',
    dueClass: 'pill',
    rule: 'Automation sets a +1 day follow-up due date and assigns a rep automatically.',
    progress: '28%'
  },
  Contacted: {
    company: 'StartupHub',
    lead: 'Rohan Mehta',
    dueBadge: 'Due +3d',
    dueClass: 'pill warn',
    rule: 'First outreach logged. Follow-up due date automatically bumps by +3 days.',
    progress: '54%'
  },
  Qualified: {
    company: 'TechCorp India',
    lead: 'Ananya Sharma',
    dueBadge: 'Due Today',
    dueClass: 'pill warn',
    rule: 'High-value opportunity prioritized as Hot with proposal due-date reminder.',
    progress: '78%'
  },
  Converted: {
    company: 'LogisticsPro',
    lead: 'Vikram Singh',
    dueBadge: 'Closed Won',
    dueClass: 'pill success',
    rule: 'Deal closed! Follow-up reminder clears automatically and revenue updates.',
    progress: '100%'
  }
};

function selectPreviewStage(stage, button) {
  const data = PREVIEW_STAGE_DATA[stage];
  if (!data) return;

  document.querySelectorAll('.preview-stage-btn').forEach((btn) => btn.classList.remove('active'));
  if (button) button.classList.add('active');

  const companyEl = document.getElementById('preview-company');
  const leadEl = document.getElementById('preview-lead-name');
  const badgeEl = document.getElementById('preview-due-badge');
  const ruleEl = document.getElementById('preview-rule-text');
  const barEl = document.getElementById('preview-progress-bar');

  if (companyEl) companyEl.textContent = data.company;
  if (leadEl) leadEl.textContent = data.lead;
  if (badgeEl) {
    badgeEl.textContent = data.dueBadge;
    badgeEl.className = data.dueClass;
  }
  if (ruleEl) ruleEl.textContent = data.rule;
  if (barEl) barEl.style.width = data.progress;
}

// Interactive Pricing Currency & Billing Toggle
const PRICING_STATE = {
  billing: 'monthly',
  currency: 'USD'
};

const PRICING_RATES = {
  USD: { symbol: '$', starter: 29, pro: 99 },
  INR: { symbol: '₹', starter: 2499, pro: 7999 },
  EUR: { symbol: '€', starter: 27, pro: 89 }
};

function renderPricing() {
  const rate = PRICING_RATES[PRICING_STATE.currency] || PRICING_RATES.USD;
  const multiplier = PRICING_STATE.billing === 'annual' ? 0.8 : 1;
  const starterPrice = Math.round(rate.starter * multiplier).toLocaleString();
  const proPrice = Math.round(rate.pro * multiplier).toLocaleString();
  const suffix = PRICING_STATE.billing === 'annual' ? '/mo billed yearly' : '/mo';

  const starterEl = document.getElementById('price-starter');
  const proEl = document.getElementById('price-pro');
  if (starterEl) starterEl.innerHTML = `<span>${rate.symbol}</span>${starterPrice}<span>${suffix}</span>`;
  if (proEl) proEl.innerHTML = `<span>${rate.symbol}</span>${proPrice}<span>${suffix}</span>`;
}

function setBillingCycle(cycle) {
  PRICING_STATE.billing = cycle;
  document.querySelectorAll('[data-billing]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.billing === cycle);
  });
  renderPricing();
}

function setPricingCurrency(currency) {
  PRICING_STATE.currency = currency;
  document.querySelectorAll('[data-currency]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.currency === currency);
  });
  renderPricing();
}

// Modal functions
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.style.display = 'flex';
}

function closeModal(event, modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (event && event.target !== modal) return;
  modal.style.display = 'none';
}

function openDemoModal() {
  if (demoDateInput && !demoDateInput.value) {
    demoDateInput.value = getLocalDateOffset(1);
  }
  openModal('demoModal');
}

function openContactForm(planName = '') {
  const planInput = document.getElementById('contact-plan-input');
  if (planInput) {
    planInput.value = planName || 'General Inquiry';
  }
  openModal('contactModal');
}

// Shared browser storage helper for public lead capture
function savePublicLeadToCRM(leadInput, activityText) {
  try {
    const rawPending = localStorage.getItem('leadflow_pending_leads');
    const pending = rawPending ? JSON.parse(rawPending) : [];
    if (Array.isArray(pending)) {
      pending.push({
        name: leadInput.name || '',
        email: leadInput.email || '',
        company: leadInput.company || '',
        phone: leadInput.phone || '',
        source: leadInput.source || 'Website Form',
        status: 'New',
        value: leadInput.value || 0,
        dueDate: leadInput.dueDate || getLocalDateOffset(1),
        notes: leadInput.notes || '',
        activityText
      });
      localStorage.setItem('leadflow_pending_leads', JSON.stringify(pending));
    }
  } catch {
    // Ignore storage errors in restricted browser contexts
  }
}

// Form submission handlers
function submitDemoForm(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const data = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    company: String(formData.get('company') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    date: String(formData.get('date') || '').trim() || getLocalDateOffset(1)
  };
  savePublicLeadToCRM(
    {
      name: data.name,
      email: data.email,
      company: data.company,
      phone: data.phone,
      source: 'Demo Booking',
      value: 35000,
      dueDate: data.date,
      notes: `Demo requested for ${data.date}`
    },
    `Demo requested by ${data.name} (${data.company}) — due ${data.date}`
  );
  showToast('Demo scheduled! Lead added to CRM with due date.', 'success');
  closeModal(null, 'demoModal');
  event.target.reset();
  if (demoDateInput) demoDateInput.value = getLocalDateOffset(1);
}

function submitContactForm(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const data = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    company: String(formData.get('company') || '').trim(),
    plan: String(formData.get('plan') || 'General Inquiry').trim(),
    message: String(formData.get('message') || '').trim()
  };
  const autoDueDate = getLocalDateOffset(1);
  savePublicLeadToCRM(
    {
      name: data.name,
      email: data.email,
      company: data.company,
      source: 'Website Form',
      value: data.plan.includes('Enterprise') ? 75000 : data.plan.includes('Professional') ? 45000 : 25000,
      dueDate: autoDueDate,
      notes: `[${data.plan}] ${data.message}`
    },
    `Website inquiry from ${data.name} (${data.company}) — auto-due ${autoDueDate}`
  );
  showToast('Message sent! Follow-up scheduled in CRM.', 'success');
  closeModal(null, 'contactModal');
  event.target.reset();
}

// Toast notification
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Scroll animations for cards
if (typeof IntersectionObserver !== 'undefined') {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.14 }
  );

  document.querySelectorAll('.feature-card, .step-card, .insight-box, .cta-card').forEach((el) => {
    el.classList.add('fade-in');
    observer.observe(el);
  });
}

// Smooth scroll behavior for navigation
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href && href !== '#' && document.querySelector(href)) {
      e.preventDefault();
      document.querySelector(href).scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// Newsletter subscription
function submitNewsletter(event) {
  event.preventDefault();
  const email = event.target.querySelector('input[name="email"]').value.trim();
  try {
    const list = JSON.parse(localStorage.getItem('leadflow_newsletter') || '[]');
    if (Array.isArray(list) && !list.includes(email)) {
      list.push(email);
      localStorage.setItem('leadflow_newsletter', JSON.stringify(list));
    }
  } catch {
    // Ignore storage errors
  }
  showToast('✓ Subscribed! Weekly pipeline tips will be sent to your inbox.', 'success');
  event.target.reset();
}

// FAQ toggle functionality
function toggleFAQ(button) {
  const faqItem = button.closest('.faq-item');
  const answer = faqItem.querySelector('.faq-answer');
  const isOpen = faqItem.classList.contains('open');

  document.querySelectorAll('.faq-item').forEach((item) => {
    if (item !== faqItem) {
      item.classList.remove('open');
      item.querySelector('.faq-answer').style.display = 'none';
    }
  });

  if (isOpen) {
    faqItem.classList.remove('open');
    answer.style.display = 'none';
  } else {
    faqItem.classList.add('open');
    answer.style.display = 'block';
  }
}

// Testimonial carousel scrolling
function scrollTestimonials(direction) {
  const carousel = document.querySelector('.testimonials-carousel');
  if (!carousel) return;
  carousel.scrollBy({
    left: direction * 372,
    behavior: 'smooth'
  });
}

// Close open modals on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['demoModal', 'contactModal'].forEach((id) => closeModal(null, id));
  }
});
