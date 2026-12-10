// Caption cues for the samples (ms). Plain JS so Node can export .srt/.vtt from the same data.
export const EN = [
  { start: 400, end: 2300, text: 'Caching, simply.' },
  { start: 5500, end: 8600, text: 'Most slow APIs read the same rows again and again.' },
  { start: 8600, end: 10300, text: 'So keep a copy close.' },
  { start: 10600, end: 14000, text: 'Check the cache first. On a miss, read the database.' },
  { start: 14000, end: 17200, text: 'Then store it with a five minute expiry.' },
  { start: 21600, end: 25200, text: 'p95 latency fell from 420 to 38 milliseconds.' },
  { start: 25600, end: 29200, text: 'And we saved almost five lakh rupees a year.' },
];

export const HI = [
  { start: 300, end: 2300, text: 'कैशिंग, आसान भाषा में' },
  { start: 2500, end: 5500, text: 'जवाब का समय 420 से घटकर 38 ms' },
  { start: 6600, end: 9200, text: 'पहले कैश देखो, फिर डेटाबेस' },
  { start: 9200, end: 11800, text: 'और पाँच मिनट के लिए रख लो' },
  { start: 12000, end: 14000, text: 'पूरा वीडियो चैनल पर' },
];
