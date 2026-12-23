export const origin = 'https://zhuoxichen09.github.io';
export const person = {
  legalName: 'Zhuoxi Chen',
  preferredName: 'Derrick',
  portraitAlt: 'Two-tone dotted portrait of Zhuoxi Chen',
  fullName: 'Zhuoxi (Derrick) Chen',
  eyebrow: 'UC San Diego · Class of 2027',
  headline: 'Data engineering and machine learning.',
  support:
    'I work on data pipelines and test how well machine learning models perform on new data.',
  current: 'Backend Intern at Signalor · UC San Diego · Graduating June 2027',
  contact:
    'I’m happy to discuss engineering work, research and projects involving data or machine learning.',
  linkedin: 'https://www.linkedin.com/in/zhuoxi-chen09/',
  github: 'https://github.com/ZhuoxiChen09',
  // The owner has not confirmed a public address. Empty hides every email control.
  email: '',
};
export const glyph = { back: '←', forward: '→', outbound: '↗', download: '↓' } as const;
export const holding = {
  title: person.legalName,
  notice: 'The full site is in press.',
  detail: 'Selected work and experience arrive with it.',
  caption: 'Fig. 0 — Zhuoxi Chen, proof print',
};

export const ui = {
  work: 'Selected work',
  viewWork: 'View projects',
  experience: 'Experience',
  leadership: 'Leadership and teaching',
  education: 'Education',
  aside: 'Aside',
  contact: 'Contact',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  email: 'Email',
  prev: 'Previous projects',
  next: 'Next projects',
  nextCase: 'Next project',
  allWork: 'All work',
  openCase: 'Read more ' + glyph.forward,
  open: 'Open',
  githubExternal: 'GitHub ' + glyph.outbound,
  shelfIntro: 'Six projects. Each page covers the question, the method, the evidence and the limits.',
  ordinal: (index: number) => String(index + 1),
  specimenNumber: (index: number) => 'Project ' + String(index+1).padStart(2,'0'),
  coverCaption: (index: number, item: Specimen): string =>
    ui.specimenNumber(index) + ' · ' + item.short + (item.schematic ? ' · ' + ui.schematic : ''),
  indexNumber: (index: number, topic: string) => String(index+1).padStart(2,'0') + ' · ' + topic,
  also: 'Also',
  proof: 'Selected result',
  schematic: 'Illustration',
  source: 'Source',
  repo: 'GitHub repository',
  audio: 'Listen to the synthesized melody',
  sections: ['Question', 'Method', 'Evidence', 'Limits', 'Source'],
  caseNav: 'On this page',
  mainNav: 'Main navigation',
  menu: 'Menu',
  skip: 'Skip to content',
  languages: 'Languages',
  missing: 'Page not found',
  missingBody:
    'This address has no page. The projects are all on the home page.',
  movedBody: 'This page has moved.',
  movedLink: 'Continue to the site',
  home: 'Return home',
  code404: '404',
  homeTitle: 'Zhuoxi (Derrick) Chen — Data engineering and machine learning',
  missingTitle: 'Zhuoxi Chen — Not found',
};
// Addresses that were public before these pages were retired.
export const moved: Record<string, string> = {
  '/work/signalor-diagnostics': '/#experience',
  '/work/allen-cell-types': '/#specimens',
  '/cv': '/#experience',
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
} as const;
export const models = {
  label: 'Portrait style', specimen: 'Scan', character: 'Cartoon',
  alt: 'Pixel-printed cartoon portrait of Zhuoxi Chen',
} as const;

export const arrival = {
  first: 'Zhuoxi', middle: '(Derrick)', last: 'Chen',
  field: 'Data engineering', measurement: 'and machine learning',
  workLink: ui.viewWork,
  replay: 'Replay intro', replayLabel: 'Replay the opening',
  skip: 'Skip intro', skipLabel: 'Skip the opening',
};
export const nav = [
  { label: 'Work', href: '/#specimens' },
  { label: ui.experience, href: '/#experience' },
  { label: ui.education, href: '/#education' },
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
  secom = repo('secom-inspection-prioritization'),
  rally = repo('rally-ml');
const lab = repo('th-intensity-measurement'),
  syllabus = repo('calendar_mvp'),
  spotify = repo('spotify-popularity-prediction');
type LinkItem = { label: string; href: string };
export type Specimen = {
  slug: string;
  title: string;
  // One or two words above the title in the project index.
  topic: string;
  // The card copy on the home page.
  summary: string;
  result?: { value: string; versus: string; note: string };
  // A playable page or live explorer, given priority over the case link.
  action?: LinkItem;
  sections?: string[];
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
    slug: 'secom-inspection',
    title: 'Semiconductor inspection',
    topic: 'Machine learning',
    summary: 'Which units should engineers inspect when they can check only 10% of production?',
    result: {
      value: '17% of failures identified',
      versus: 'vs. about 10% at random',
      note: 'Average across five models tested on later units.',
    },
    action: { label: 'Explore the results', href: origin + '/secom-inspection-prioritization/' },
    short: 'Which units to inspect',
    color: dark,
    media: 'cover-secom',
    schematic: true,
    question: 'Which units should engineers inspect when they can check only 10% of production?',
    inquiry:
      'A classifier that passes every unit scores 93.4% accuracy on this dataset and catches no failures. The useful question is which units to check when an engineer cannot check them all.',
    context: 'Applied machine learning · Extended from UCSD coursework',
    dates: 'Repository opened November 2026',
    stack: ['Python', 'scikit-learn', 'pandas'],
    method: [
      'Use the SECOM data: 1,567 production units, 590 sensors and 104 failures, in production order.',
      'Train five models on earlier units and rank later ones, across six test blocks with 940 units and 39 failures.',
      'Repeat the evaluation with sensor readings shuffled within the failed and passed groups. This matched control keeps every block’s size and failure count.',
    ],
    evidence: [
      ['Later units, average of five separate models', '17% of failures (6.6 of 39)'],
      ['Unranked queue of the same size', 'About 10%'],
      ['Matched control with shuffled readings', '26%'],
      ['95% bootstrap interval for the 17%', '11–23%, with fitted models fixed'],
    ],
    limits: [
      'Only 39 failures fall in the test blocks, so one failure moves the result by 2.6 points.',
      'The time-ordered result fell below all 19 matched shuffles. The approximate one-sided permutation p-value was 0.05, the smallest attainable with 19 shuffles.',
      'This is a retrospective study of one public three-month dataset with anonymous sensors. It has not been used on a production line, and it cannot say which process change was responsible.',
      'The time-ordered extension was developed with help from Claude Code.',
    ],
    repo: secom,
    links: [
      { label: 'Interactive budget explorer', href: origin + '/secom-inspection-prioritization/' },
      repository(secom),
      file(secom, 'report/report.pdf', 'Class report'),
    ],
  },
  {
    slug: 'rally-ml',
    title: 'Rally ML',
    topic: 'Teaching tool',
    summary:
      'Learn how predictions work by experimenting with simulated tennis matches. The first of ten planned chapters is ready.',
    action: { label: 'Play chapter one', href: origin + '/rally-ml/' },
    short: 'Tennis forecasts',
    color: light,
    media: 'cover-rally',
    schematic: true,
    question: 'Learn how predictions work by experimenting with simulated tennis matches.',
    inquiry:
      'What can you know before a match starts, and how would you turn it into a probability? Rally ML teaches that question in the browser, without assuming any machine learning experience.',
    context: 'Interactive educational software · Personal project',
    dates: 'Repository opened November 2026',
    stack: ['JavaScript', 'HTML', 'CSS'],
    sections: ['Question', 'How it works', 'What’s ready', 'Limits', 'Source'],
    method: [
      'Pick two players, then decide which clues would be available before the match. Some are traps that use future information.',
      'Put a number on who wins and see how log loss scores the forecast.',
      'Replay a simulated match 100 times to see how often the favorite still loses.',
    ],
    evidence: [
      ['Chapters', '1 of 10 published'],
      ['Tests', 'Simulation, clue timing and log loss, run on every pull request'],
    ],
    limits: [
      'The matches are simulated for teaching. No trained forecasting model powers them, so nothing here predicts a real result.',
      'The other nine chapters are planned.',
    ],
    repo: rally,
    links: [
      { label: 'Play chapter one', href: origin + '/rally-ml/' },
      repository(rally),
      file(rally, 'docs/curriculum.md', 'Planned curriculum'),
    ],
  },
  {
    slug: 'midi-composer',
    title: 'MIDI & audio classification',
    topic: 'Music data',
    summary:
      'Identify composers from MIDI notes and classify audio clips using classical and neural models.',
    short: 'Composer ID',
    color: deep,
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
      ['Composer identification, held-out accuracy across eight composers', '0.663'],
      ['Audio tagging, held-out mean average precision across ten labels', '0.637'],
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
    slug: 'th-intensity',
    title: 'ImageJ measurement',
    topic: 'Research software',
    summary:
      'Measure fluorescence across four adjustable regions in brain images and export the results for comparison.',
    short: 'Four ROIs to CSV',
    color: dark,
    media: 'cover-imagej',
    schematic: true,
    question: 'How can a lab measure the same four regions across brain images?',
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
    slug: 'syllabus-tasks',
    title: 'Syllabus parser',
    topic: 'TypeScript API',
    summary: 'A TypeScript API that extracts assignments from syllabi and ranks them by deadline and weight.',
    short: 'Syllabus to task list',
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
  {
    slug: 'leadsheet-to-audio',
    title: 'Melody to audio',
    topic: 'Generative music',
    summary: 'A Transformer adds chords to a melody, and a neural synthesizer renders the result as audio.',
    short: 'Chords, then sound',
    color: deep,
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
];
// One comparison beside the portrait. Both bars start at zero and share a scale.
export const proof = [
  {
    label: 'Semiconductor inspection',
    value: '17% of failures identified',
    versus: 'vs. about 10% at random',
    bars: [
      { label: 'Models', percent: 17, value: '17%' },
      { label: 'At random', percent: 10, value: 'About 10%' },
    ],
    qualifier: 'With a 10% inspection budget. Average across five models tested on later units.',
    href: '/work/secom-inspection',
  },
];
export const also = [
  {
    label: 'Spotify rank analysis',
    href: spotify,
    note: 'Compares four nearest-neighbor models on 4,600 songs.',
  },
  {
    label: 'Mini RAG',
    href: repo('mini-rag'),
    note: 'Question answering over local text with a small language model.',
  },
];
export const experience = [
  {
    org: 'Signalor',
    title: 'Backend Intern',
    dates: 'Jul 2026–present',
    bullets: [
      'Built read-only checks that help engineers investigate stalled stages in a data pipeline.',
      'Standardized validation across two programming languages with a shared contract and regression tests.',
    ],
  },
  {
    org: 'Washon MedData',
    title: 'AI Agent & Workflow Engineer Intern',
    dates: 'Jun–Sep 2026',
    bullets: [
      'Added PostgreSQL storage so reviewers could trace a FastAPI workflow from inputs to task outputs.',
      'Distinguished live calls, mock responses, fallbacks and failed tasks, including skipped downstream steps.',
    ],
  },
  {
    org: 'Millenia Ventures',
    title: 'Computer Science Intern',
    dates: 'Jan–Jun 2026',
    bullets: [
      'Built Python services that scored founder–investor fit across eight weighted criteria and explained strengths and gaps.',
      'Developed a five-component readiness score and six financial calculations with explicit failure handling.',
    ],
  },
  {
    org: 'S. Leutgeb Lab, UC San Diego',
    title: 'Research Assistant',
    dates: 'Apr 2025–Mar 2026',
    bullets: [
      'Developed a Java/ImageJ tool that exports area, mean intensity and integrated density for comparison across images.',
    ],
    link: { label: 'About the ImageJ tool', href: '/work/th-intensity' },
  },
  {
    org: 'EnCureGen Pharmaceuticals',
    title: 'R&D Intern',
    dates: 'Aug–Sep 2025',
    bullets: [
      'Cleaned, deduplicated and validated peptide datasets with Python and pandas.',
    ],
  },
];
export const leadership = [
  {
    org: 'NoCrastination',
    title: 'Co-Founder & Lead',
    dates: 'Feb 2025–Feb 2026',
    summary:
      'Concept and design project. Led a team of eight students on a productivity app concept, interface mockups and pitch materials.',
  },
  {
    org: 'UCSD Cognitive Science',
    title: 'Undergraduate Instructional Apprentice',
    dates: 'Sep 2024–Aug 2025',
    summary:
      'Supported introductory Python and Sensation and Perception students in labs and discussion sections.',
  },
  {
    org: 'UC San Diego Mentor Collective',
    title: 'Mentor',
    dates: 'Sep 2024–Jun 2026',
    summary: 'Mentored new students on course planning, study habits and campus adjustment.',
  },
];
export const education = {
  school: 'UC San Diego',
  dates: '2023–2027 · Expected June 2027',
  degrees: [
    'B.S. Cognitive Science (Machine Learning and Neural Computation)',
    'B.S. Mathematics–Applied Science',
  ],
  honors: 'Provost Honors, seven quarters',
  languages: 'English, Mandarin and Cantonese',
};
export function metadata(path: string) {
  if (path === '/')
    return {
      title: ui.homeTitle,
      description:
        person.support + ' ' + person.current + '.',
    };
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
