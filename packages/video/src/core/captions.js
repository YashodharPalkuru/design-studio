// Captions: wrap, time-check, export SRT/VTT. Same cue data drives burned-in captions (Shorts)
// and the .srt you upload to YouTube for the main video (better: viewers can turn them off and pick a language).

export const isDevanagari = (s) => /[ऀ-ॿ]/.test(s);
export const langOf = (s) => (isDevanagari(s) ? 'hi' : 'en');

/** Greedy wrap into at most maxLines lines of maxChars. Returns null if it does not fit (split the cue). */
export function wrapCaption(text, { maxChars = 42, maxLines = 2 } = {}) {
  const words = String(text).trim().split(/\s+/); const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if ((cur + ' ' + w).length <= maxChars) lines[lines.length - 1] = cur + ' ' + w;
    else lines.push(w);
  }
  if (lines.length > maxLines || lines.some((l) => l.length > maxChars)) return null;
  // Two lines: prefer a break after punctuation (a clause per line), then balanced lengths.
  if (lines.length === 2) {
    let best = lines, bestScore = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      if (a.length > maxChars || b.length > maxChars) continue;
      const score = Math.abs(a.length - b.length) + (/[.,;:?!\u0964]$/.test(a) ? 0 : 12);
      if (score < bestScore) { best = [a, b]; bestScore = score; }
    }
    return best;
  }
  return lines;
}

/** Problems with a cue list: too fast, too short, too long, overlapping. */
export function checkCues(cues, cap) {
  const issues = [];
  cues.forEach((c, i) => {
    const dur = c.end - c.start; const lang = c.lang || langOf(c.text);
    const cps = c.text.replace(/\s+/g, ' ').length / (dur / 1000);
    if (dur < cap['min-cue']) issues.push({ i, issue: `shorter than ${cap['min-cue']} ms` });
    if (cps > cap['chars-per-second'][lang]) issues.push({ i, issue: `${cps.toFixed(1)} chars/s > ${cap['chars-per-second'][lang]} (${lang})` });
    if (!wrapCaption(c.text, { maxChars: cap['max-chars-per-line'], maxLines: cap['max-lines'] })) issues.push({ i, issue: 'does not fit 2 lines' });
    if (i && c.start < cues[i - 1].end) issues.push({ i, issue: 'overlaps previous cue' });
  });
  return issues;
}

const pad = (n, w = 2) => String(n).padStart(w, '0');
const stamp = (ms, sep) => `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}${sep}${pad(Math.round(ms % 1000), 3)}`;
export const toSrt = (cues) => cues.map((c, i) => `${i + 1}\n${stamp(c.start, ',')} --> ${stamp(c.end, ',')}\n${c.text}\n`).join('\n');
export const toVtt = (cues) => 'WEBVTT\n\n' + cues.map((c) => `${stamp(c.start, '.')} --> ${stamp(c.end, '.')}\n${c.text}\n`).join('\n');
