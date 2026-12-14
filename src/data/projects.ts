// Project content. Lines starting with "TODO:" render as visible placeholders.
// Lines starting with "IMAGE:" render as image placeholders.
// Do not replace placeholders with invented results: only add what is verified.

export interface CaseStudy {
  challenge: string[];
  users: string[];
  opportunity: string[];
  strategy: string[];
  ia: string[];
  exploration: string[];
  visual: string[];
  solution: string[];
  decisions: string[];
  learnings: string[];
  outcome: string[];
}

export interface Project {
  slug: string;
  title: string;
  category: string;
  year: string;
  status: string;
  role: string;
  timeline: string;
  summary: string;
  featured: boolean;
  /** Bento grid placement on the homepage and work index (Tailwind classes). */
  span: string;
  /** Preview proportion (Tailwind aspect class). */
  ratio: string;
  case: CaseStudy;
}

export const projects: Project[] = [
  {
    slug: 'complyzim',
    title: 'Complyzim',
    category: 'Product Design / Digital Compliance Platform',
    year: '[Year]',
    status: 'Product concept',
    role: 'Product design, concept development',
    timeline: '[Timeline]',
    summary:
      'A digital platform to simplify business registration, licensing and regulatory compliance for entrepreneurs and businesses in Zimbabwe.',
    featured: true,
    span: 'md:col-span-7',
    ratio: 'aspect-[4/3]',
    case: {
      challenge: [
        'Business owners often have to work out, largely on their own, which registrations, licences and documents apply to the business they want to start or run. The requirements sit across different processes and are not easy to find in one place.',
        'TODO: State the scope of this concept and the sources you used to understand the requirements. Do not present regulatory details as verified unless you checked them against official sources.',
      ],
      users: [
        'TODO: Add research findings: who you spoke with or observed, what they needed, and where they got stuck. Describe only real research.',
        'Working hypothesis to test: owners need to know what applies to their business before they start, not after they have submitted paperwork.',
      ],
      opportunity: [
        'A guided journey could ask a few plain-language questions about the business, then show the requirements, licences and documents that are likely relevant, and keep them in one place.',
      ],
      strategy: [
        'Position Complyzim as a tool that reduces uncertainty before action: fewer dead ends, clearer next steps, and a single record of documents.',
        'TODO: Explain how you prioritised the core features for a first release and what you deliberately left for later.',
      ],
      ia: [
        'IMAGE:Sitemap: business categories, requirements and document area',
        'TODO: Describe the category selection structure and the main user flow from first question to a requirements checklist.',
      ],
      exploration: [
        'IMAGE:Early wireframes for business category selection',
        'TODO: Add sketches and iterations. Show what changed between rounds and why.',
      ],
      visual: [
        'TODO: Explain the typography, colour and interface decisions for this product. Document the product\'s own visual direction, which may differ from this portfolio.',
      ],
      solution: [
        'IMAGE:Final screens: category selection, requirements checklist, document area',
        'TODO: Describe the key journeys shown. Mark clearly which features are proposed and which, if any, are implemented.',
      ],
      decisions: [
        'TODO: Record two or three decisions and the reasoning behind each, for example why category selection comes before the requirements list.',
      ],
      learnings: [
        'TODO: What worked, what changed during exploration, and what you would improve next.',
      ],
      outcome: [
        'Status: a product concept. No users, adoption or measured results are claimed here.',
        'Implemented functionality: none. This is a design concept.',
        'Intended impact: make it easier for entrepreneurs to find and prepare the requirements that apply to their business.',
      ],
    },
  },
  {
    slug: 'laundr',
    title: 'Laundr',
    category: 'Product Design / Marketplace / Mobile Application',
    year: '[Year]',
    status: 'Product concept',
    role: 'Product design, mobile interface design',
    timeline: '[Timeline]',
    summary:
      'A laundry service marketplace connecting customers with laundry service providers, from discovery and booking through to communication.',
    featured: true,
    span: 'md:col-span-5 md:mt-24',
    ratio: 'aspect-[4/5]',
    case: {
      challenge: [
        'Finding a reliable laundry service is a local, practical problem: customers need to discover providers nearby, understand what they offer, and book with confidence. Providers need a way to be found and to manage requests.',
        'TODO: Confirm the problem framing and the scope of the concept.',
      ],
      users: [
        'Two sides to design for: customers looking for a convenient service, and providers who need visibility and a simple way to manage bookings.',
        'TODO: Add research findings for each side. Describe only real research.',
      ],
      opportunity: [
        'A marketplace that serves both sides: location-based discovery and clear provider profiles for customers, and simple booking and notifications for providers.',
      ],
      strategy: [
        'TODO: Explain how the marketplace balances customer and provider needs, and which journey you prioritised first.',
      ],
      ia: [
        'IMAGE:Customer and provider journey maps',
        'TODO: Describe discovery, provider profiles, booking and notification structure.',
      ],
      exploration: [
        'IMAGE:Mobile wireframes: discovery, provider profile, booking',
        'TODO: Add iterations and the reasons behind each change.',
      ],
      visual: [
        'TODO: Explain the visual language and mobile interface decisions.',
      ],
      solution: [
        'IMAGE:Customer app screens: discovery, provider profile, booking, status',
        'IMAGE:Provider screens: booking requests, notifications, profile',
        'TODO: Describe the booking flow and the communication model between customer and provider.',
      ],
      decisions: [
        'TODO: Record the key decisions, such as how location-based discovery is presented or how booking status is communicated.',
      ],
      learnings: [
        'TODO: What worked, what changed, and what you would improve next.',
      ],
      outcome: [
        'Status: a product concept. No users, bookings or measured results are claimed here.',
        'Implemented functionality: none. This is a design concept.',
        'Intended impact: make it simpler for customers to find and book laundry services, and give providers a clearer route to customers.',
      ],
    },
  },
  {
    slug: 'kwanisa',
    title: 'Kwanisa',
    category: 'Product Design / Professional Platform',
    year: '[Year]',
    status: 'Product concept',
    role: 'Product design, information architecture',
    timeline: '[Timeline]',
    summary:
      'A professional platform that helps people present their skills and career potential, and improves their visibility to employers and opportunities.',
    featured: true,
    span: 'md:col-span-5',
    ratio: 'aspect-square',
    case: {
      challenge: [
        'Talented people often struggle to present their skills and experience in a way that employers and opportunities can see. CVs are static, and visibility depends heavily on who you already know.',
        'TODO: Confirm the problem framing and the scope of this concept.',
      ],
      users: [
        'TODO: Describe the target users, their goals and the pain points you identified. Add research findings where available.',
      ],
      opportunity: [
        'Give individuals a clear professional identity: a way to build a profile, upload or create a CV, present skills, and explore career paths.',
      ],
      strategy: [
        'TODO: Explain the product vision and the reasoning behind the experience you proposed.',
      ],
      ia: [
        'IMAGE:Information architecture: profile, CV, skills, discovery, employer view',
        'TODO: Describe the structure and how a candidate moves through it.',
      ],
      exploration: [
        'IMAGE:Early wireframes: CV creation and upload',
        'TODO: Add iterations and what changed.',
      ],
      visual: [
        'TODO: Explain typography, colour and interface decisions for a professional audience.',
      ],
      solution: [
        'IMAGE:Responsive screens: profile, skills presentation, career discovery',
        'TODO: Describe the key journeys and how the responsive web experience adapts across devices.',
      ],
      decisions: [
        'TODO: Record the key decisions, such as how CV creation and uploading are combined, and how employer visibility is controlled.',
      ],
      learnings: [
        'TODO: What worked, what changed, and what you would improve next.',
      ],
      outcome: [
        'Status: a product concept. No users, employer engagement or measured results are claimed here.',
        'Implemented functionality: none. This is a design concept.',
        'Intended impact: help people present their skills more clearly and reach relevant opportunities.',
      ],
    },
  },
  {
    slug: 'uncommon-org',
    title: 'Uncommon.org',
    category: 'Product Design / Education / Community',
    year: '[Year]',
    status: '[Current status]',
    role: '[Confirm your role]',
    timeline: '[Timeline]',
    summary:
      'Design education and community work connecting product design, accessibility and digital opportunity.',
    featured: true,
    span: 'md:col-span-7',
    ratio: 'aspect-[16/10]',
    case: {
      challenge: [
        'TODO: Describe the gap this work addresses in digital product design education and in access to digital opportunities.',
      ],
      users: [
        'TODO: Describe the learners or community members, their starting points, and what they needed.',
      ],
      opportunity: [
        'TODO: Explain where design education and community support can connect with accessibility and digital opportunity.',
      ],
      strategy: [
        'TODO: Explain the approach: what you teach or build, how it is structured, and why.',
      ],
      ia: [
        'IMAGE:Programme or content structure',
        'TODO: Describe how lessons, resources or community spaces are organised.',
      ],
      exploration: [
        'IMAGE:Lesson materials, exercises or community resources',
        'TODO: Show how the material evolved.',
      ],
      visual: [
        'TODO: Explain the visual identity and materials used.',
      ],
      solution: [
        'IMAGE:Final materials, sessions or community outputs',
        'TODO: Describe what was delivered.',
      ],
      decisions: [
        'TODO: Record key decisions about format, accessibility and scope.',
      ],
      learnings: [
        'TODO: What worked, what changed, and what you would improve next.',
      ],
      outcome: [
        'TODO: Add verified outcomes only, such as number of sessions delivered or participant feedback you have on record. Otherwise describe status and intended impact.',
      ],
    },
  },
];

/** Projects shown in the "in progress" list on the work index. No case study yet. */
export const inProgress = [
  { title: 'Onirele.io', category: 'Product design', status: 'Details to come' },
  { title: 'Smart Farms', category: 'Product design', status: 'Details to come' },
  { title: 'Brilliant Prints', category: 'Freelance design', status: 'Details to come' },
];

export const caseSections = [
  { key: 'challenge', label: 'The challenge' },
  { key: 'users', label: 'Understanding the users' },
  { key: 'opportunity', label: 'The opportunity' },
  { key: 'strategy', label: 'Product strategy' },
  { key: 'ia', label: 'Information architecture' },
  { key: 'exploration', label: 'Exploration' },
  { key: 'visual', label: 'Visual direction' },
  { key: 'solution', label: 'Final solution' },
  { key: 'decisions', label: 'Design decisions' },
  { key: 'learnings', label: 'Challenges and learnings' },
  { key: 'outcome', label: 'Outcome' },
] as const;
