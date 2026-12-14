export const origin = 'https://zhuoxichen09.github.io';
export const person = {
  legalName: 'Zhuoxi Chen',
  preferredName: 'Derrick',
  portraitAlt: 'Two-tone dotted portrait of Zhuoxi Chen',
  fullName: 'Zhuoxi (Derrick) Chen',
  eyebrow: 'UC San Diego · Class of 2027',
  affiliation: 'UC San Diego',
  classYear: 2027,
  location: 'La Jolla, CA',
  headline: 'Machine learning and measurement.',
  subhead: 'Cognitive science and applied math.',
  support:
    'I build models and checks where the answer depends on how you measure it — composer from notes, signal from a brain slice, pipeline progress without exposing customer text.',
  seeking:
    'Seeking 2027 roles in ML engineering, data engineering, and applied backend.',
  contact:
    'For roles: ML engineering, data engineering, applied backend. For programs: ML, computational neuroscience-adjacent, music information retrieval, research software.',
  linkedin: 'https://www.linkedin.com/in/zhuoxi-chen09/',
  github: 'https://github.com/ZhuoxiChen09',
  email: '',
};
export const glyph = { back: '←', forward: '→', outbound: '↗', download: '↓' } as const;
export const holding = {
  title: person.legalName,
  notice: 'The full site is in press.',
  detail: 'Selected work, experience and the CV arrive with it.',
  caption: 'Fig. 0 — Zhuoxi Chen, proof print',
};

export const ui = {
  work: 'Selected work',
  viewWork: 'View selected work',
  experience: 'Experience',
  education: 'Education',
  aside: 'Aside',
  contact: 'Contact',
  cv: 'CV',
  print: 'Print CV',
  pdf: 'Download PDF',
  filename: 'Zhuoxi-Chen-CV.pdf',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  email: 'Email',
  prev: 'Previous covers',
  next: 'Next covers',
  nextCase: 'Next case',
  allWork: 'All work',
  openCase: 'Open case ' + glyph.forward,
  open: 'Open',
  githubExternal: 'GitHub ' + glyph.outbound,
  shelfIntro: 'Six specimens. Each opens a case with Question, Method, Evidence and Limits.',
  ordinal: (index: number) => String(index + 1),
  specimenNumber: (index: number) => 'Specimen ' + String(index+1).padStart(2,'0'),
  coverCaption: (index: number, item: Specimen): string =>
    ui.specimenNumber(index) + ' · ' + item.evidence[0].join(': ') + (item.schematic ? ' · ' + ui.schematic : ''),
  indexNumber: (index: number, value: string) => String(index+1).padStart(2,'0') + ' · ' + value,
  also: 'Also',
  limitsHeading: 'Reading the evidence',
  proof: 'Selected evidence',
  proofReadout: 'Selected evidence · 6 readings · each pin opens its source',
  featured: 'Featured',
  supporting: 'Supporting',
  schematic: 'Schematic.',
  source: 'Source',
  repo: 'GitHub repository',
  role: 'Role context',
  audio: 'Listen to the synthesized melody',
  sections: ['Question', 'Method', 'Evidence', 'Limits', 'Source'],
  caseNav: 'On this page',
  mainNav: 'Main navigation',
  menu: 'Menu',
  skip: 'Skip to content',
  skills: 'Skills',
  languages: 'Languages',
  certificates: 'Coursework certificates',
  projects: 'Selected projects',
  missing: 'Page not found',
  missingBody:
    'This address has no page. The work archive lists all six cases.',
  home: 'Return home',
  code404: '404',
  cvDescription:
    'Education, experience and selected projects of Zhuoxi (Derrick) Chen.',
  homeTitle: 'Zhuoxi Chen — Machine learning and measurement',
  cvTitle: 'Zhuoxi Chen — CV',
  missingTitle: 'Zhuoxi Chen — Not found',
};
export const methodUI = {
  assemble: 'Assemble stack',
  explode: 'Explode stack',
  task: (index: number) => 'Task ' + ui.ordinal(index),
  tasks: ['Composer identification', 'Next-sequence prediction', 'Audio tagging'],
  plate: 'Four regions of interest',
  regions: ['Calibrate', 'Place', 'Adjust', 'Export'],
  region: (index: number): string => 'Region ' + ui.ordinal(index) + ' · ' + methodUI.regions[index],
  isolate: 'Isolate',
  section: 'Section',
  reset: 'Reset',
  prompt: 'Select a region to read its method note.',
  topics: 'Topics',
  access: 'Access',
  output: 'Output',
} as const;
export const models = {
  label: 'Portrait model', specimen: 'Specimen', character: 'Character',
  idle: 'Character · idle', follow: 'Character · tracking',
  alt: 'Pixel-printed cartoon portrait of Zhuoxi Chen',
} as const;

export const forwardPass = {
  skip: 'Skip', skipLabel: 'Skip the opening',
  input: 'Input · 16×21',
  conv: (n: number) => 'Conv ' + n + ' · 3×3',
  flatten: 'Flatten',
  output: (model: 'specimen' | 'character') => 'Output · ' + models[model],
};

export const arrival = {
  first: 'Zhuoxi', last: 'Chen', field: 'Machine learning', measurement: 'and measurement.',
  word: 'meas·ure·ment', part: 'N.',
  gloss: 'Machine learning and checks where the answer depends on how it was measured.',
  caption: 'Fig. 1 — Zhuoxi Chen, head study', source: 'Halftone print · final bust',
  workLink: ui.viewWork + ' ' + glyph.download,
  loading: (percent: number) => 'Loading scan · '+percent+'%',
  replay: 'Replay', replayLabel: 'Replay the opening',
  heading: (degrees: number, idle: boolean) =>
    'Heading ' + (degrees < 0 ? '−' : '') + String(Math.abs(degrees)).padStart(3,'0') + '° · ' + (idle ? 'at rest' : 'following you'),
};
export const modelCard = {
  title: 'Model card', model: 'Model', training: 'Trained on', task: 'Task', output: 'Output',
  trainingValue: person.affiliation + ' · ' + person.subhead,
};
export const readout = {
  pick: 'Let the model pick',
  announce: (model:keyof Pick<typeof models,'specimen'|'character'>, changed:boolean) =>
    (changed ? 'Picked ' : 'Kept ')+models[model],
  values: (characterPercent:number) =>
    'p(specimen) '+((100-characterPercent)/100).toFixed(2)+'\np(character) '+(characterPercent/100).toFixed(2),
};
export const letter = {
  caption:'Fig. 3 — Zhuoxi Chen, head study',
  held:'Fig. 3 — held on the last frame',
};
export const nav = [
  { label: 'Work', href: '/#specimens' },
  { label: ui.experience, href: '/#experience' },
  { label: ui.cv, href: '/cv' },
  { label: ui.contact, href: '/#contact' },
];
type RoomItems = {
  pictures: { src: string; caption: string; alt?:string; focus?:string };
  notes: { title: string; body: string; date?:string; dek?:string; tags?:string[] };
  lines: { text: string; source: string; href?:string };
};
export type AsideRoom = {
  [K in keyof RoomItems]: { id: K; title: string; items?: RoomItems[K][] }
}[keyof RoomItems];

const twoDigits = (n:number) => String(n).padStart(2,'0');
export const rooms = {
  number: twoDigits,
  plate: (i:number,n:number,org:string) => 'Plate ' + twoDigits(i+1) + ' / ' + twoDigits(n) + ' — ' + org,
  count: (i:number,n:number) => twoDigits(i+1) + ' / ' + twoDigits(n),
  start:'2023', finish:'2027',
  previousPhoto:'Previous photograph', nextPhoto:'Next photograph',
};
export const aside: { lede: string; rooms: AsideRoom[] } = {
  lede: 'Photographs, notes, and lines worth keeping.',
  rooms: [
    { id: 'pictures', title: 'Pictures', items: [] },
    { id: 'notes', title: 'Notes', items: [] },
    { id: 'lines', title: 'Lines', items: [] },
  ],
};
export const socials = [
  { label: ui.linkedin, href: person.linkedin },
  { label: ui.github, href: person.github },
];
const repo = (name: string) => person.github + '/' + name;
const midi = repo('midi-audio-music-classification'),
  leadsheet = repo('leadsheet-to-audio'),
  cells = repo('allen-cell-types-analysis');
const lab = repo('th-intensity-measurement'),
  syllabus = repo('calendar_mvp'),
  spotify = repo('spotify-popularity-prediction');
type LinkItem = { label: string; href: string };
export type Specimen = {
  slug: string;
  title: string;
  short: string;
  question: string;
  inquiry: string;
  context: string;
  dates: string;
  stack: string[];
  method: string[];
  evidence: [string, string][];
  limits: string[];
  links: LinkItem[];
  color: readonly [string, string];
  media: string;
  schematic: boolean;
  kind?: 'featured' | 'supporting';
  repo?: string;
  audio?: string;
};
const file = (base: string, name: string, label = name): LinkItem => ({
  label,
  href: base + '/blob/main/' + name,
});
const repository = (href: string): LinkItem => ({ label: ui.repo, href });
const dark = ['#175236', '#e9e3d0'] as const,
  light = ['#e9e3d0', '#175236'] as const,
  deep = ['#0d3523', '#e9e3d0'] as const;
export const specimens: Specimen[] = [
  {
    slug: 'midi-composer',
    title: 'MIDI & audio classification',
    short: 'Composer ID',
    kind: 'featured',
    color: dark,
    media: 'cover-midi',
    schematic: true,
    question: 'Can a model identify a composer from MIDI notes alone?',
    inquiry:
      'How much authorship information survives in a sequence of pitches and durations? A related audio task asks which of ten tags apply to a ten-second clip.',
    context: 'Music information retrieval · Coursework',
    dates: 'Repository opened May 2026',
    stack: ['Python', 'PyTorch', 'scikit-learn'],
    method: [
      'Summarize each MIDI piece with 280 handcrafted features. Combine histogram gradient boosting with a five-layer Transformer over note events to identify one of eight composers.',
      'For next-sequence prediction, score pairs of segments with tree models and a separate Transformer.',
      'For audio tagging, combine a ResNet34 spectrogram model with an AudioSet-pretrained Audio Spectrogram Transformer.',
    ],
    evidence: [
      ['Composer identification · holdout accuracy', '0.663'],
      ['Audio tagging · holdout mean average precision', '0.637'],
    ],
    limits: [
      'The public repository omits the training data and checkpoints. The tagging Transformer validation result and the ensemble leaderboard result use different splits, so their difference cannot establish an ensemble gain.',
    ],
    repo: midi,
    links: [
      repository(midi),
      file(midi, 'writeup.txt'),
      file(midi, 'RUNBOOK.md'),
      ...[1, 2, 3].map((n) => file(midi, 'predictions' + n + '.json')),
    ],
  },
  {
    slug: 'leadsheet-to-audio',
    title: 'Leadsheet to audio',
    short: 'Melody to audio',
    color: light,
    media: 'cover-leadsheet',
    schematic: true,
    question:
      'Can a melody become a harmonized leadsheet and then an audio recording?',
    inquiry:
      'The pipeline separates the choice of chords from the sound of the instruments. The public demo follows one melody through both stages.',
    context: 'Generative music · Coursework',
    dates: 'Repository opened June 2026',
    stack: ['PyTorch', 'MIDI', 'DDSP'],
    method: [
      'Train a four-layer Transformer with model width 256 on Nottingham melodies and chord sequences.',
      'Render the harmonized MIDI with a harmonic-plus-filtered-noise synthesizer trained on a MAESTRO subset.',
      'Inspect the symbolic output separately from the synthesized recording.',
    ],
    evidence: [
      ['Validation perplexity', '≈ 4.0'],
      ['Top-1 chord accuracy', '≈ 58%'],
      ['Top-5 chord accuracy', '≈ 91%'],
      ['Multi-scale STFT loss', '≈ 9, from 22 at initialization'],
    ],
    limits: [
      'Training was laptop-scale and audio was rendered at 16 kHz. “Twinkle, Twinkle, Little Star” demonstrates the pipeline. There is no published listening test.',
    ],
    audio:
      'https://raw.githubusercontent.com/ZhuoxiChen09/leadsheet-to-audio/main/continuous_conditioned.mp3',
    repo: leadsheet,
    links: [
      repository(leadsheet),
      file(leadsheet, 'symbolic_conditioned.mid'),
      file(leadsheet, 'workbook.ipynb', 'Annotated notebook'),
    ],
  },
  {
    slug: 'th-intensity',
    title: 'ImageJ TH intensity',
    short: 'Four ROIs to CSV',
    color: deep,
    media: 'cover-imagej',
    schematic: true,
    question: 'How can a lab measure the same four TH regions across slices?',
    inquiry:
      'The lab needed consistent starting regions and a way to correct their placement on individual slices before recording signal intensity.',
    context: 'Research software · S. Leutgeb Lab, UC San Diego',
    dates: 'April 2025 – March 2026',
    stack: ['Java', 'ImageJ / Fiji', 'CSV'],
    method: [
      'Calibrate the image scale before placing the four standard regions of interest (ROIs).',
      'Adjust each region against the slice in ImageJ.',
      'Measure area and intensity, then export the measurements to CSV.',
    ],
    evidence: [
      ['Measurement workflow', 'Place → adjust → export'],
      ['Regions per slice', '4 calibrated ROIs'],
    ],
    limits: [
      'The tool implements one lab protocol. Manual placement decisions remain part of the measurement, and the repository does not establish agreement between raters.',
    ],
    repo: lab,
    links: [repository(lab)],
  },
  {
    slug: 'allen-cell-types',
    title: 'Allen Cell Types',
    short: 'Cell-type features',
    color: light,
    media: 'cover-cells',
    schematic: true,
    question:
      'Which electrical features could help distinguish neuronal types?',
    inquiry:
      'The starting point is a public snapshot of cell metadata and electrophysiology features. It supports comparisons by species, cortical layer and dendrite type.',
    context: 'Exploratory neuroscience · Data preparation',
    dates: 'Repository opened June 2026',
    stack: ['Python', 'AllenSDK', 'pandas'],
    method: [
      'Load the AllenSDK cache using the supplied manifest.',
      'Read the cell metadata and the per-cell electrophysiology feature table. Available fields include input resistance, resting potential and spike threshold.',
    ],
    evidence: [
      ['Cell metadata records', '2,333'],
      ['Species represented', '1,920 mouse and 413 human'],
      [
        'Public analysis results',
        'No notebook, fitted classifier or clustering result is published.',
      ],
    ],
    limits: [
      'PCA, UMAP, clustering and classification are listed as planned work. The snapshot excludes per-specimen NWB recordings and SWC reconstructions.',
    ],
    repo: cells,
    links: [
      repository(cells),
      file(cells, 'ephys_features.csv', 'Electrophysiology table'),
      file(cells, 'cells.json', 'Cell metadata'),
    ],
  },
  {
    slug: 'signalor-diagnostics',
    title: 'Signalor diagnostics',
    short: 'Pipeline isolation',
    color: deep,
    media: 'cover-signalor',
    schematic: true,
    question: 'Did the pipeline advance while tenant records stayed isolated?',
    inquiry:
      'A diagnostic needs to show where progress stops while keeping customer text out of its output.',
    context: 'Backend engineering · Signalor internship',
    dates: 'July 2026 – present',
    stack: ['TypeScript', 'Kafka', 'PostgreSQL', 'Python'],
    method: [
      'Run read-only progress checks across six Kafka topics.',
      'Sample tenant isolation in PostgreSQL.',
      'Report counts and reason codes, and standardize collector validation across Python and TypeScript.',
    ],
    evidence: [
      ['Pipeline coverage', '6 Kafka topics'],
      ['Access constraint', 'Read-only sampling'],
      ['Diagnostic output', 'Counts and reason codes'],
    ],
    limits: [
      'Sampling describes the records inspected. The internship code, production dashboards, tenant names and payloads are private.',
    ],
    links: [{ label: ui.role, href: '/#experience' }],
  },
  {
    slug: 'syllabus-tasks',
    title: 'Syllabus tasks',
    short: 'Syllabus parser',
    kind: 'supporting',
    color: light,
    media: 'cover-syllabus',
    schematic: true,
    question:
      'Can syllabus text or a PDF become a task list ranked by due date and weight?',
    inquiry:
      'The client accepts syllabus text or an uploaded PDF. The API extracts assignments and calculates a priority from the time remaining and the assignment weight.',
    context: 'Course-scale software project',
    dates: 'Repository opened December 2025',
    stack: ['Node.js', 'TypeScript', 'React', 'OpenAI API'],
    method: [
      'Submit text or a PDF through the React/Vite client.',
      'Parse assignments in the Node/TypeScript API, then sort them with a deterministic ranking function.',
      'Inject an extractor in endpoint tests so route and scoring checks run without a live API key.',
    ],
    evidence: [
      ['Scoring tests', 'Fixed dates and assignment weights'],
      [
        'API contract',
        'Invalid text, rejected uploads and successful extraction',
      ],
    ],
    limits: [
      'Live extraction requires an API key. PDF fixtures are absent from the repository. The tests do not measure extraction accuracy on a representative set of syllabi.',
    ],
    repo: syllabus,
    links: [
      repository(syllabus),
      file(syllabus, 'src/priority.test.ts', 'Scoring tests'),
      file(syllabus, 'src/api.test.ts', 'Endpoint tests'),
    ],
  },
];
export const proof = [
  {
    label: 'MIDI composer ID',
    value: '66.3%',
    qualifier: 'holdout accuracy, 8 classes',
    href: '/work/midi-composer',
  },
  {
    label: 'Audio tagging',
    value: '0.637',
    qualifier: 'holdout mAP, 10 labels',
    href: '/work/midi-composer',
  },
  {
    label: 'Harmonizer',
    value: '~58%',
    qualifier: 'top-1 chord accuracy · ~91% top-5',
    href: '/work/leadsheet-to-audio',
  },
  {
    label: 'Spotify rank KNN',
    value: '796',
    qualifier: 'test RMSE in ranks · R² 0.65',
    href: spotify,
  },
  {
    label: 'Signalor',
    value: '6',
    qualifier: 'Kafka topics · read-only isolation sample',
    href: '/#experience',
  },
  {
    label: 'Honors',
    value: '7',
    qualifier: 'quarters, Provost Honors',
    href: '/#education',
  },
];
export const also = [
  {
    label: 'Spotify rank prediction',
    href: spotify,
    note: 'Test RMSE 796 ranks, R² 0.6536. Individual rank prediction is weak.',
  },
  {
    label: 'mini-rag',
    href: repo('mini-rag'),
    note: 'Local embeddings and a small language model.',
  },
];
export const limits = [
  'The MIDI case identifies the split behind each result. Holdout and validation scores answer different questions.',
  'Signalor evidence is limited to counts, topic coverage and read-only checks.',
  'Spotify KNN, mini-rag and the syllabus parser document methods at course scale.',
];
export const experience = [
  {
    org: 'Signalor',
    title: 'Backend Intern',
    dates: 'Jul 2026–present',
    bullets: [
      'Built read-only TypeScript checks across six Kafka topics and sampled tenant isolation in PostgreSQL.',
      'Reported diagnostics as counts and reason codes without customer text.',
      'Standardized collector validation across Python and TypeScript.',
    ],
  },
  {
    org: 'Washon MedData',
    title: 'AI Agent & Workflow Engineer Intern',
    dates: 'Jun–Sep 2026',
    bullets: [
      'Added PostgreSQL persistence to a FastAPI campaign pipeline.',
      'Verified execution outcomes across live, mock, fallback and failed tasks.',
    ],
  },
  {
    org: 'Millenia Ventures',
    title: 'Computer Science Intern',
    dates: 'Jan–Jun 2026',
    bullets: [
      'Built Python founder–investor matching on eight weighted criteria.',
      'Implemented a five-component readiness score and six financial calculations.',
    ],
  },
  {
    org: 'S. Leutgeb Lab, UC San Diego',
    title: 'Research Assistant',
    dates: 'Apr 2025–Mar 2026',
    bullets: [
      'Semi-automated TH measurements in Java and ImageJ.',
      'Standardized regions of interest and exported quantitative measurements to CSV.',
    ],
    link: { label: 'Read the ImageJ case', href: '/work/th-intensity' },
  },
  {
    org: 'EnCureGen Pharmaceuticals',
    title: 'R&D Intern',
    dates: 'Aug–Sep 2025',
    bullets: [
      'Cleaned, deduplicated and validated IEDB peptide records using Python and pandas.',
    ],
  },
  {
    org: 'UCSD Cognitive Science',
    title: 'Undergraduate Instructional Apprentice',
    dates: 'Sep 2024–Aug 2025',
    bullets: [
      'Supported instruction in introductory Python and Sensation and Perception.',
    ],
  },
  {
    org: 'UC San Diego Mentor Collective',
    title: 'Mentor',
    dates: 'Sep 2024–Jun 2026',
    bullets: [],
  },
];
export const education = {
  school: 'UC San Diego',
  dates: '2023–2027 · Expected June 2027',
  degrees: [
    'B.S. Cognitive Science — Machine Learning and Neural Computation',
    'B.S. Mathematics–Applied Science',
  ],
  honors: 'Provost Honors, seven quarters',
  languages: 'English, Mandarin and Cantonese — native/bilingual',
  certificates: [
    'IBM · Machine Learning with Python (Mar 2025)',
    'IBM · Deep Learning & Neural Networks with Keras (Mar 2025)',
    'IBM · HTML/CSS/JS (Apr 2025)',
  ],
};
export const skills = [
  'Python, TypeScript/JavaScript, Java, SQL, MATLAB',
  'FastAPI, Node.js, PostgreSQL, SQLite, REST, Kafka',
  'PyTorch, scikit-learn, pandas, NumPy, ImageJ/Fiji',
  'React, Streamlit, Git, tests',
];
export function metadata(path: string) {
  if (path === '/')
    return {
      title: ui.homeTitle,
      description:
        person.eyebrow + '. ' + person.headline + ' ' + person.seeking,
    };
  if (path === '/cv')
    return { title: ui.cvTitle, description: ui.cvDescription };
  if (path === '/work')
    return {
      title: person.legalName + ' — ' + ui.work,
      description: person.support,
    };
  const item = specimens.find((s) => path === '/work/' + s.slug);
  return item
    ? {
        title: person.legalName + ' — ' + item.title,
        description: item.question,
      }
    : { title: ui.missingTitle, description: ui.missingBody };
}
