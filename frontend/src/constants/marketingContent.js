import brand from '../config/brand';

export const TRIAL_DAYS = 10;
export const TRIAL_HEADLINE = '10-day free trial · No credit card';

export const MARKETING_STATS = [
  { value: '1 desk', label: 'Leads, calls & follow-ups together' },
  { value: 'IVR', label: 'Click-to-call on the lead profile' },
  { value: '10 days', label: 'Full workspace trial' },
  { value: 'Per user', label: 'Pay for the team you actually run' },
];

/** Home benefit pillars, real CRM outcomes (layout inspired by product sites, not copied) */
export const HOME_BENEFITS = [
  {
    title: 'One pipeline the whole floor trusts',
    text: 'Imported, manual, or form leads all sit in Lead Vault with status, owner, and history. One list for the whole floor.',
  },
  {
    title: 'Calls that stay inside the CRM',
    text: 'IVR click-to-call from the lead profile. Duration, status, and recording land on the same timeline managers already open.',
  },
  {
    title: 'Follow-ups that actually happen',
    text: 'Follow-up Radar lists today, pending, and missed work so reps call back before the deal cools off.',
  },
  {
    title: 'Managers see the floor in real time',
    text: 'Command Center and Insight Studio show intake, call volume, conversion, and rep load so managers coach from the numbers.',
  },
];

export const PLAN_EXCLUSIVE_FEATURES = [
  {
    id: 'STARTER',
    name: 'Starter',
    price: 'From ₹499/user/mo',
    tag: 'Trial includes this',
    headline: 'Lead & follow-up discipline for small teams',
    exclusives: [
      'Lead Vault + Kanban with Pulse score',
      'Follow-up Radar with urgency badges',
      'Round-robin assignment',
      'Up to 5 users · Leads module',
      'Command palette (⌘K)',
    ],
  },
  {
    id: 'PROFESSIONAL',
    name: 'Professional',
    price: 'From ₹999/user/mo',
    tag: 'Most teams upgrade here',
    popular: true,
    headline: 'Full CRM + IVR calling on one desk',
    exclusives: [
      'Call Bridge, IVR click-to-call & recordings',
      'Insight Studio reports + CSV export',
      'Email alert engine',
      'Full automation pack',
      'Up to 25 users · combo pricing',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: 'Same rates · no seat cap',
    tag: 'Unlimited scale',
    headline: 'Unlimited seats and AI Advisor for large floors',
    exclusives: [
      'AI Advisor missions on Command Center',
      'Unlimited users & priority support',
      'Custom intake fields',
      'Advanced analytics layer',
      'Everything in Professional',
    ],
  },
];

/** CRM vs spreadsheet vs generic dialer tools, honest, not competitor-name bait */
export const WHY_US_COMPARE = [
  {
    label: 'Lead pipeline + statuses',
    us: 'Built-in Lead Vault',
    sheets: 'Manual columns',
    dialer: 'Often thin CRM',
  },
  {
    label: 'IVR click-to-call & recordings',
    us: 'On the lead profile',
    sheets: 'No',
    dialer: 'Separate dialer log',
  },
  {
    label: 'Follow-up discipline',
    us: 'Radar + reminders',
    sheets: 'Memory / WhatsApp',
    dialer: 'Varies',
  },
  {
    label: 'Team reports',
    us: 'Insight Studio',
    sheets: 'DIY pivot tables',
    dialer: 'Call stats only',
  },
  {
    label: 'Pricing model',
    us: 'Per person · prepaid',
    sheets: 'Hidden labour cost',
    dialer: 'Often per user',
  },
  {
    label: 'Free trial',
    us: '10 days · no card',
    sheets: 'No',
    dialer: 'Varies',
  },
];

export const MOBILE_WEB_POINTS = [
  {
    title: 'Works on any phone browser',
    text: 'Reps open leads, follow-ups, and call history from Chrome, no second install required.',
  },
  {
    title: 'Same login as desktop',
    text: 'Managers and closers see one pipeline whether they are on the floor or on the road.',
  },
  {
    title: 'Native app on the roadmap',
    text: 'Until a Play Store app ships, the web desk stays fully responsive for field teams.',
  },
];

export const HOME_PROBLEM_POINTS = [
  {
    title: 'Leads scatter across tools',
    text: 'Sheets, inboxes, WhatsApp groups, and dialer apps each hold a different version of the truth.',
  },
  {
    title: 'Follow-ups depend on memory',
    text: 'When a rep is on leave, callbacks slip and deals stall.',
  },
  {
    title: 'Calls live outside the CRM',
    text: 'Managers cannot coach from recordings or timelines that never reach the lead record.',
  },
];

export const HOME_WORKFLOW = [
  {
    title: 'Capture or import the lead',
    text: 'Add manually, import CSV/Excel, or connect your lead forms. Everything lands in Lead Vault.',
  },
  {
    title: 'Assign an owner automatically',
    text: 'Round-robin keeps the desk fair so managers stop assigning in the group chat.',
  },
  {
    title: 'Call from the lead profile',
    text: 'IVR click-to-call logs duration, status, and recording on the same customer timeline.',
  },
  {
    title: 'Close the loop with Radar',
    text: 'Follow-up Radar surfaces today, pending, and missed work before the deal goes cold.',
  },
];

export const HOME_CAPABILITIES = [
  {
    title: 'Lead Vault',
    text: 'Searchable pipeline with Pulse score, notes, and activity timeline.',
  },
  { title: 'IVR Call Bridge', text: 'Click-to-call, recordings, and per-lead call history.' },
  { title: 'Follow-up Radar', text: 'Today / pending / missed with urgency badges.' },
  { title: 'Team Grid', text: 'Roles, seats, IVR agent mapping, and per-rep performance.' },
  { title: 'Insight Studio', text: 'Employee, call, and conversion reports with CSV export.' },
  { title: 'Command Center', text: 'Morning KPIs, trends, and shortcuts in one screen.' },
  { title: 'Automation', text: 'Missed follow-up nudges, stale-lead alerts, assignment rules.' },
  {
    title: 'Secure access',
    text: 'Email verification on sign-in. Each company stays in its own workspace.',
  },
];

export const HOME_TESTIMONIALS = [
  {
    quote:
      'We finally have one place for leads, callbacks, and call recordings. Managers coach from the timeline instead of chasing WhatsApp screenshots.',
    name: 'Operations lead',
    role: '12-person inside-sales team, Pune',
  },
  {
    quote:
      'Round-robin stopped the “who owns this?” fights. Follow-up Radar is what our reps open before lunch every day.',
    name: 'Sales manager',
    role: 'Local services floor, Ahmedabad',
  },
];

export const MARKETING_FEATURES = [
  {
    slug: 'lead-vault',
    category: 'Pipeline',
    title: 'Lead Vault',
    desc: 'Every enquiry in one searchable desk, status, owner, notes, and activity history.',
    detail:
      'Table and Kanban views, bulk CSV/Excel import, duplicate-phone handling, and a full timeline so nothing lives only in a spreadsheet.',
  },
  {
    slug: 'lead-pulse',
    category: 'Pipeline',
    title: 'Lead Pulse score',
    desc: 'Hot, warm, and cold badges from status, follow-up date, source, and age.',
    detail:
      'Pulse weighs pipeline stage, overdue follow-ups, unassigned state, and age into a 0-100 score visible in table and Kanban.',
  },
  {
    slug: 'round-robin',
    category: 'Pipeline',
    title: 'Round-robin assignment',
    desc: 'Fair rotation across active sales employees. Switch to manual when managers want control.',
    detail:
      'Configure in Control Room. New and unassigned leads rotate automatically so managers do not assign from a sheet.',
  },
  {
    slug: 'ivr-calls',
    category: 'Calls',
    title: 'IVR click-to-call',
    desc: 'Dial from the lead profile. Recordings and call status land on the same customer timeline.',
    detail:
      'Professional plan and above. Reps stay inside the CRM; managers review call history without screenshots.',
  },
  {
    slug: 'follow-up-radar',
    category: 'Tasks',
    title: 'Follow-up Radar',
    desc: 'Today, pending, and missed tabs with urgency labels so overdue items surface early.',
    detail:
      'Automation can nudge reps when follow-ups slip. Managers see counts on the Command Center signal band.',
  },
  {
    slug: 'insight-studio',
    category: 'Analytics',
    title: 'Insight Studio reports',
    desc: 'Employee, call, and conversion reports with CSV export and email share.',
    detail:
      'Filter by date and source. Email a snapshot to managers without re-uploading to chat apps.',
  },
  {
    slug: 'email-alerts',
    category: 'Comms',
    title: 'Email alert engine',
    desc: 'HTML emails when leads assign, admins broadcast notices, or reports are shared.',
    detail:
      'Available on Professional and Enterprise. Polished email templates for assignments, notices, and reports.',
  },
  {
    slug: 'ai-advisor',
    category: 'Enterprise',
    title: 'AI Advisor missions',
    desc: 'Health score and suggested actions for ops leads before the month ends.',
    detail:
      'Enterprise plan. Shows stale leads, missed follow-ups, and team load on the Command Center.',
  },
  {
    slug: 'lead-intake',
    category: 'Integrations',
    title: 'Lead form intake',
    desc: 'Optional form and ad-platform intake pushes enquiries into Lead Vault with source tags.',
    detail: 'One intake path next to manual entry and Excel import.',
  },
  {
    slug: 'command-palette',
    category: 'Productivity',
    title: 'Command palette',
    desc: 'Jump to leads, follow-ups, reports, or settings from anywhere.',
    detail:
      'Press Ctrl+K or use the navbar trigger. Plan-gated routes hide automatically on Starter.',
  },
  {
    slug: 'email-otp',
    category: 'Security',
    title: 'Email verification sign-in',
    desc: 'Verify workspace access with a code in your email inbox. No SMS fee per login.',
    detail: 'Works with your business email. Secure access without per-message SMS fees.',
  },
  {
    slug: 'checkout',
    category: 'Billing',
    title: 'Secure online checkout',
    desc: 'UPI, cards, netbanking, and wallets with INR subscriptions.',
    detail:
      'Super Admins complete checkout during workspace creation or upgrade from Settings, Subscription.',
  },
];

export const FEATURE_CATEGORIES = [
  'Pipeline',
  'Calls',
  'Tasks',
  'Analytics',
  'Comms',
  'Enterprise',
  'Integrations',
  'Productivity',
  'Security',
  'Billing',
];

export const MARKETING_MODULES = [
  {
    id: 'dashboard',
    name: 'Command Center',
    tag: 'Dashboard',
    summary: 'Morning briefing for leads, calls, and follow-ups.',
    points: [
      'Live KPI tiles',
      '7-day intake trend',
      'Signal band metrics',
      'Command dock shortcuts',
      'Enterprise AI missions',
    ],
    forWho: 'Managers and reps who need one screen before the stand-up.',
  },
  {
    id: 'leads',
    name: 'Lead Vault',
    tag: 'Leads',
    summary: 'Every enquiry in one searchable vault: import, manual entry, or form intake.',
    points: [
      'Table + Kanban',
      'Pulse score',
      'Bulk CSV/Excel import',
      'Notes & activity timeline',
      'Bulk delete',
    ],
    forWho: 'Anyone touching the pipeline daily.',
  },
  {
    id: 'calls',
    name: 'Call Bridge',
    tag: 'IVR',
    summary: 'Outbound calls and recordings sit on the lead, not in a separate dialer log.',
    points: [
      'Click-to-call',
      'Recording playback',
      'Filter by rep/status',
      'Per-lead call history',
    ],
    forWho: 'Inside sales teams on Professional plan or above.',
  },
  {
    id: 'followups',
    name: 'Follow-up Radar',
    tag: 'Tasks',
    summary: 'Due dates that actually get completed, ranked by urgency.',
    points: [
      'Today / pending / missed',
      'Urgency badges',
      'One-tap complete',
      'Automation reminders',
    ],
    forWho: 'Reps with 20+ active conversations.',
  },
  {
    id: 'reports',
    name: 'Insight Studio',
    tag: 'Reports',
    summary: 'Rep and call performance without exporting to Excel every Friday.',
    points: [
      'Employee leaderboard',
      'Call breakdown',
      'Conversion funnel',
      'CSV export',
      'Email share',
    ],
    forWho: 'Managers reviewing floor performance.',
  },
  {
    id: 'employees',
    name: 'Team Grid',
    tag: 'People',
    summary: 'Seat limits, roles, IVR IDs, and performance drill-down.',
    points: ['Role-based access', 'Bulk import', 'IVR agent mapping', 'Performance page per rep'],
    forWho: 'Admins scaling the floor past five people.',
  },
  {
    id: 'settings',
    name: 'Control Room',
    tag: 'Settings',
    summary: 'Automation toggles, billing, branding, and team notices.',
    points: [
      'Assignment method',
      'Automation switches',
      'Plan upgrade',
      'Team broadcast',
      'Workspace branding',
    ],
    forWho: 'Super Admins and ops owners.',
  },
];

export const MARKETING_PLANS = [
  {
    id: 'STARTER',
    name: 'Starter',
    price: 'From ₹499',
    period: '/user/mo',
    trialNote: '10-day free trial on signup',
    bestFor: 'Small teams building lead and follow-up habit.',
    features: [
      'Up to 5 users',
      'Leads module',
      'Command Center + Lead Vault',
      'Follow-up Radar',
      'In-app notifications',
    ],
  },
  {
    id: 'PROFESSIONAL',
    name: 'Professional',
    price: 'From ₹999',
    period: '/user/mo',
    trialNote: '10-day free trial on signup',
    popular: true,
    bestFor: 'Growing floors that need CRM + IVR daily.',
    features: [
      'Up to 25 users',
      'Leads + IVR combo',
      'Call Bridge + IVR',
      'Insight Studio reports',
      'Email alerts',
      'Full automation pack',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: 'Same rates',
    period: ' (no seat cap)',
    trialNote: '10-day free trial on signup',
    bestFor: 'Multi-manager floors that need unlimited seats and AI Advisor.',
    features: [
      'Unlimited users',
      'AI Advisor on dashboard',
      'Priority support tier',
      'Custom intake fields',
      'Everything in Professional',
    ],
  },
];

export const PRICING_COMPARE = [
  { label: 'Users', starter: '5', pro: '25', ent: 'Unlimited' },
  { label: 'Leads', starter: '500', pro: 'Unlimited', ent: 'Unlimited' },
  { label: 'IVR / calls', starter: 'No', pro: 'Yes', ent: 'Yes' },
  { label: 'Reports', starter: 'No', pro: 'Yes', ent: 'Yes' },
  { label: 'Email alerts', starter: 'No', pro: 'Yes', ent: 'Yes' },
  { label: 'AI Advisor', starter: 'No', pro: 'No', ent: 'Yes' },
];

export const MARKETING_FAQ = [
  {
    q: 'Is there a free trial?',
    a: 'Yes. Every new workspace gets a 10-day full trial with no credit card required at signup. After the trial, pay online to keep access.',
  },
  {
    q: `What is ${brand.name} built for?`,
    a: 'Indian sales teams that want leads, IVR calls, follow-ups, roles, and reports in one workspace instead of a dialer log plus a spreadsheet.',
  },
  {
    q: 'Does it include IVR calling?',
    a: 'Yes on Professional and Enterprise. Reps call from the lead profile; call status and recordings show on the customer timeline.',
  },
  {
    q: 'How do leads enter the CRM?',
    a: 'Manual entry, CSV/Excel import, and optional lead-form intake (including ad platforms). Forms are one option, not the only way to work.',
  },
  {
    q: 'Do I need a separate SMS provider for login?',
    a: 'No. Sign-in and registration use a verification code sent to email. Phone numbers are stored for contact only.',
  },
  {
    q: 'What is Lead Pulse?',
    a: 'A 0-100 priority score on each lead. It considers status, follow-up due date, assignment, source, and age so reps focus on deals likely to close.',
  },
  {
    q: 'Can managers see employee performance?',
    a: 'Yes. Insight Studio includes employee reports, call stats, and CSV export. Team Grid links to per-rep performance pages.',
  },
  {
    q: 'How does round-robin assignment work?',
    a: 'Active sales employees rotate automatically on new or unassigned leads. Switch to manual assignment in Control Room when needed.',
  },
  {
    q: 'Can I upgrade or change plans later?',
    a: 'Super Admins upgrade from Settings under Subscription. Checkout is online and secure. Your workspace keeps existing data.',
  },
  {
    q: 'Is my data isolated from other companies?',
    a: 'Every workspace is multi-tenant isolated by company ID. Users only see leads, calls, and settings for their own organization.',
  },
  {
    q: 'What automation alerts are included?',
    a: 'Missed follow-up nudges, stale lead warnings, unassigned lead alerts, and follow-up reminders. Turn them on in Control Room.',
  },
  {
    q: 'How fast can we go live?',
    a: 'Most teams create a workspace, import leads or reps, and start using Follow-up Radar the same day. Connect IVR when you are ready on Professional.',
  },
];

/** —— Dedicated CRM landing page (crm.pexbit.in home) —— */

export const LANDING_PROBLEMS = [
  {
    title: 'Leads trapped in Excel or WhatsApp',
    text: 'Every rep keeps a different sheet or chat thread. Nobody knows the latest status when a manager asks.',
  },
  {
    title: 'Missed follow-ups kill warm deals',
    text: 'Callbacks sit in notebooks and memories. When someone is off, the lead goes cold.',
  },
  {
    title: 'Calls never link back to the lead',
    text: 'Dialer logs live in another tool. Coaching and history never reach the customer record.',
  },
  {
    title: 'Managers fly blind on the floor',
    text: 'Without one pipeline and one report, you cannot see who is working which leads today.',
  },
];

export const LANDING_FEATURES = [
  {
    title: 'Lead pipeline',
    text: 'Capture, import, assign, and move leads through clear stages with owner and history.',
  },
  {
    title: 'Follow-up Radar',
    text: 'See today, pending, and overdue callbacks so reps dial before the deal cools.',
  },
  {
    title: 'IVR click-to-call',
    text: 'Call from the lead profile. Duration, status, and recording stay on the same timeline.',
  },
  {
    title: 'Notes & activity',
    text: 'Every touchpoint lands on the lead so handoffs do not start from zero.',
  },
  {
    title: 'Team roles & seats',
    text: 'Map managers and sales reps, control access, and keep the floor organised.',
  },
  {
    title: 'Reports & exports',
    text: 'Intake, conversion, and call volume in one place — export when you need a board pack.',
  },
];

/** Spotlight carousel (PrimeSec-style feature stage) — CRM copy, not copied content */
export const LANDING_SPOTLIGHT = [
  {
    title: 'Lead Vault',
    kicker: 'Before the call',
    text: 'Every enquiry lands in one pipeline with owner, stage, and history. No more hunting across sheets and chats.',
    image: '/marketing/spotlight-hold-scroll.jpg?v=brand9',
    badge: 'Lead Vault',
    imageLeft: false,
  },
  {
    title: 'Follow-up Radar',
    kicker: 'On the floor',
    text: 'Today, pending, and overdue callbacks in one list so warm leads get dialled before they go cold.',
    image: '/marketing/spotlight-radar.jpg?v=brand9',
    badge: 'Radar',
    imageLeft: true,
  },
  {
    title: 'IVR Calling',
    kicker: 'In the conversation',
    text: 'Click-to-call from the lead profile. Duration, status, and recording stay on the same customer timeline.',
    image: '/marketing/spotlight-ivr.jpg?v=brand9',
    badge: 'IVR',
    imageLeft: false,
  },
  {
    title: 'Command Center',
    kicker: 'For managers',
    text: 'See intake, call volume, and conversion without waiting for a Friday Excel dump.',
    image: '/marketing/spotlight-command.jpg?v=brand9',
    badge: 'Live desk',
    imageLeft: true,
  },
  {
    title: 'Pex AI',
    kicker: 'Next move',
    text: 'Draft the next SMS or talk track from lead context so reps never stare at a blank reply box.',
    image: '/marketing/spotlight-pex-ai.jpg?v=brand9',
    badge: 'Pex AI',
    imageLeft: false,
  },
];

export const LANDING_QUOTES = [
  {
    quote:
      'We stopped losing site-visit leads in WhatsApp groups. Radar tells every counsellor what is due before lunch.',
    name: 'Ops lead',
    role: 'Real estate desk',
    stat: '3×',
    statLabel: 'faster follow-ups',
  },
  {
    quote:
      'IVR on the lead profile means coaching is real. Managers hear the call instead of guessing from chat screenshots.',
    name: 'Sales manager',
    role: 'Ed-tech admissions',
    stat: '1 desk',
    statLabel: 'calls + pipeline',
  },
  {
    quote:
      'Excel copies kept drifting between reps. One Lead Vault finally gave us a single source of truth.',
    name: 'Founder',
    role: 'Local services',
    stat: '10 days',
    statLabel: 'to go live',
  },
];

export const LANDING_HERO_STATS = [
  { value: 1, suffix: '', label: 'desk for leads, calls & follow-ups' },
  { value: 100, suffix: '%', label: 'call history on the lead timeline' },
  { value: 10, suffix: '-day', label: 'full workspace trial · no card' },
];

export const LANDING_CALLING_POINTS = [
  {
    title: 'One click from the lead',
    text: 'Start the call without copying numbers into a separate dialer.',
  },
  {
    title: 'History on the customer',
    text: 'Past calls sit next to notes and follow-ups so the next rep has context.',
  },
  {
    title: 'Recordings for coaching',
    text: 'Managers review real conversations instead of guessing from chat screenshots.',
  },
];

export const LANDING_MANAGEMENT_POINTS = [
  {
    title: 'Who owns each lead',
    text: 'Assignment and status are visible — no more “I thought you had it.”',
  },
  {
    title: 'What is due today',
    text: 'Follow-up Radar shows the floor’s callback load before lunch.',
  },
  {
    title: 'How the team is performing',
    text: 'Reports surface intake, call volume, and conversion by person and team.',
  },
];

export const LANDING_INDUSTRIES = [
  {
    name: 'Real Estate',
    text: 'Site visits, broker callbacks, and project enquiries in one pipeline.',
  },
  {
    name: 'Education',
    text: 'Admission enquiries, counsellor follow-ups, and batch intake tracking.',
  },
  {
    name: 'Insurance',
    text: 'Policy leads, renewal reminders, and advisor call history together.',
  },
  {
    name: 'Healthcare',
    text: 'Appointment enquiries and patient follow-ups with clear ownership.',
  },
  {
    name: 'Local Services',
    text: 'Service requests, quotes, and same-day callbacks for field teams.',
  },
  {
    name: 'B2B Sales',
    text: 'Account follow-ups, demo scheduling, and team reporting for inside sales.',
  },
];

export const LANDING_EXCEL_COMPARE = [
  { label: 'Shared live pipeline', excel: 'File copies drift', crm: 'One desk for the team' },
  { label: 'Follow-up reminders', excel: 'Manual / memory', crm: 'Radar + due lists' },
  { label: 'Call linked to lead', excel: 'No', crm: 'IVR on the lead profile' },
  { label: 'Owner & status history', excel: 'Fragile columns', crm: 'Built-in timeline' },
  { label: 'Team performance view', excel: 'DIY pivots', crm: 'Reports ready to open' },
  { label: 'Mobile on the floor', excel: 'Awkward sheets', crm: 'Responsive web desk' },
];

export const LANDING_TRUST = {
  implementation: {
    title: 'Implementation process',
    steps: [
      'Book a demo and map how your team sells today.',
      'We configure stages, roles, and intake to match your floor.',
      'Your team trains on leads, calls, and follow-ups in a live workspace.',
      'Go live when managers are confident — not on a fixed calendar pressure.',
    ],
  },
  migration: {
    title: 'Data migration',
    text: 'Bring leads from Excel or CSV. We help map columns (name, phone, status, owner) so your existing pipeline lands cleanly. WhatsApp chats stay as reference; structured lead data moves into Lead Vault.',
  },
  security: {
    title: 'Data security',
    points: [
      'Each company works in its own isolated workspace.',
      'Access is role-based — reps and managers see what their role allows.',
      'Sign-in uses email verification codes; sessions are protected.',
      'Support never asks for your password. Production data stays in your workspace.',
    ],
  },
  support: {
    title: 'Customer support',
    text: `Email ${brand.supportEmail} for setup help, billing questions, and product guidance. Demo customers get a walkthrough of leads, calling, and follow-ups tailored to their industry.`,
  },
};

export const LANDING_PRICING_PLANS = [
  {
    id: 'STARTER',
    name: 'Starter',
    price: 'TODO: confirm price',
    tag: 'Leads & follow-ups',
    blurb: 'Pipeline discipline for smaller sales teams.',
    items: ['Lead Vault & statuses', 'Follow-up Radar', 'Team seats', 'Basic reports'],
  },
  {
    id: 'PROFESSIONAL',
    name: 'Professional',
    price: 'TODO: confirm price',
    tag: 'Most teams',
    popular: true,
    blurb: 'Full CRM desk with IVR calling on the lead.',
    items: [
      'Everything in Starter',
      'IVR click-to-call & recordings',
      'Insight Studio reports',
      'Automation alerts',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: 'Contact for pricing',
    tag: 'Scale',
    blurb: 'Larger floors, priority support, and advanced needs.',
    items: [
      'Unlimited seats (confirm)',
      'Priority support',
      'Custom fields (confirm)',
      'Everything in Professional',
    ],
  },
];

export const LANDING_FAQS = [
  {
    q: 'Is my sales data secure?',
    a: 'Yes. Each company has an isolated workspace with role-based access. Sign-in uses email verification. We do not mix customer data across organisations.',
  },
  {
    q: 'Can you migrate our Excel or old CRM leads?',
    a: 'Yes. Import via CSV/Excel with column mapping for name, phone, status, and owner. During onboarding we help clean duplicates and assign owners so the floor starts clean.',
  },
  {
    q: 'How long does implementation take?',
    a: 'Most teams are productive after a short demo and setup of stages, roles, and import. IVR connection is scheduled when you are ready on a calling-capable plan.',
  },
  {
    q: 'What support do we get after go-live?',
    a: `Email support at ${brand.supportEmail} for product, billing, and setup questions. Demo customers get a personalised walkthrough for their industry and team size.`,
  },
  {
    q: 'Do we need special hardware for calling?',
    a: 'Calling uses your configured IVR integration from the lead profile in the browser. Exact carrier/IVR requirements are covered in the demo for your plan.',
  },
  {
    q: 'Can managers see what each rep is working on?',
    a: 'Yes. Ownership, follow-ups due, call history, and reports show floor activity without chasing WhatsApp updates.',
  },
];

export const DEMO_INDUSTRIES = [
  'Real Estate',
  'Education',
  'Insurance',
  'Healthcare',
  'Local Services',
  'B2B Sales',
  'Finance / Lending',
  'Other',
];

export const DEMO_TEAM_SIZES = ['1-5', '6-15', '16-50', '50+'];
export const DEMO_MONTHLY_LEADS = ['Under 100', '100-500', '500-2000', '2000+'];
export const DEMO_CURRENT_METHODS = ['Excel', 'WhatsApp', 'Another CRM', 'Nothing'];
