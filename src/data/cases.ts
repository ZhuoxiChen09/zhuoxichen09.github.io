export const cases = {
  midi: {
    title: 'MIDI & Audio Music Classification',
    titleLines: ['MIDI & Audio', 'Music Classification'],
    subtitle: 'Identifying composers from MIDI and tagging recorded audio.',
    category: '',
    slug: 'midi-audio-music-classification',
    image: 'media/midi-roll.webp',
    width: 1156,
    height: 292,
    alt: 'Illustrative piano roll with horizontal notes at different pitches and lengths.',
    caption: 'MIDI piano roll · schematic',
    evidenceLabel: 'Results',
    repo: 'https://github.com/ZhuoxiChen09/midi-audio-music-classification',
  },
  imagej: {
    title: 'ImageJ Intensity Tool',
    titleLines: ['ImageJ', 'Intensity Tool'],
    subtitle: 'Measuring TH signal in brain slices.',
    category: 'Java / ImageJ',
    slug: 'imagej-intensity-tool',
    image: 'media/imagej-brain.webp',
    width: 751,
    height: 465,
    alt: 'Illustrative brain section showing four outlined regions, one in each cortex and striatum.',
    caption: 'Region placement · schematic',
    evidenceLabel: 'Workflow',
    repo: 'https://github.com/ZhuoxiChen09/th-intensity-measurement',
  },
} as const;

export type CaseKey = keyof typeof cases;
