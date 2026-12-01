// Readability formulas, ported to an ES module from TextStatistics.js (https://github.com/cgiffard/TextStatistics.js,
// MIT, Copyright (c) 2013 Christopher Giffard), itself a port of Text-Statistics
// (https://github.com/DaveChild/Text-Statistics, BSD-2-Clause, Copyright (c) 2014 Dave Child). Notices are in
// third_party/TextStatistics.js/. Changed: an ES module of plain functions; `cleanText` takes plain text (Markdown is
// stripped by the caller); SMOG and ARI left out.

function cleanText(input) {
  let text = String(input)
    .replace(/[,:;()/&+]|--/g, ' ')
    .replace(/[.!?]/g, '.')
    .replace(/^\s+/, '')
    .replace(/[.]?(\w+)[.]?(\w+)@(\w+)[.](\w+)[.]?/g, '$1$2@$3$4')
    .replace(/[ ]*(\n|\r\n|\r)[ ]*/g, '.')
    .replace(/([.])[.]+/g, '.')
    .replace(/[ ]*([.])/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\s+$/, '');
  if (text.slice(-1) !== '.') text += '.';
  return text;
}

const problemWords = { simile: 3, forever: 3, shoreline: 2 };
const subSyllables = [/cial/, /tia/, /cius/, /cious/, /giu/, /ion/, /iou/, /sia$/, /[^aeiuoyt]{2,}ed$/, /.ely$/, /[cg]h?e[rsd]?$/, /rved?$/, /[aeiouy][dt]es?$/, /[aeiouy][^aeiouydt]e[rsd]?$/, /^[dr]e[aeiou][^aeiou]+$/, /[aeiouy]rse$/];
const addSyllables = [/ia/, /riet/, /dien/, /iu/, /io/, /ii/, /[aeiouym]bl$/, /[aeiou]{3}/, /^mc/, /ism$/, /([^aeiouy])\1l$/, /[^l]lien/, /^coa[dglx]./, /[^gq]ua[^auieo]/, /dnt$/, /uity$/, /ie(r|st)$/];
const prefixSuffix = [/^un/, /^fore/, /ly$/, /less$/, /ful$/, /ers?$/, /ings?$/];

export function syllables(input) {
  let word = String(input).toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (Object.hasOwn(problemWords, word)) return problemWords[word];
  let affixes = 0;
  for (const regex of prefixSuffix) {
    if (regex.test(word)) {
      word = word.replace(regex, '');
      affixes += 1;
    }
  }
  let count = word.split(/[^aeiouy]+/gi).filter((part) => part.trim().length > 0).length + affixes;
  for (const regex of subSyllables) if (regex.test(word)) count -= 1;
  for (const regex of addSyllables) if (regex.test(word)) count += 1;
  return count || 1;
}

/** Words, sentences, syllables and the Flesch scores of plain text. */
export function readability(text) {
  const clean = cleanText(text);
  const words = clean.split(/[^a-z0-9'@.-]+/i).filter((word) => /[a-z0-9]/i.test(word));
  const wordCount = Math.max(1, words.length);
  const sentenceCount = Math.max(1, clean.split('.').filter((part) => /[a-z0-9]/i.test(part)).length);
  const syllableCount = clean.split(/\s+/).reduce((sum, word) => sum + syllables(word), 0) || 1;
  const wordsPerSentence = wordCount / sentenceCount;
  const syllablesPerWord = syllableCount / wordCount;
  const longWords = clean.split(/\s+/).filter((word) => !/^[A-Z]/.test(word) && syllables(word) > 2).length;
  return {
    words: words.length,
    sentences: sentenceCount,
    wordsPerSentence: Math.round(wordsPerSentence * 10) / 10,
    readingEase: Math.round((206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord) * 10) / 10,
    grade: Math.round((0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59) * 10) / 10,
    fog: Math.round((wordsPerSentence + (longWords / wordCount) * 100) * 0.4 * 10) / 10,
  };
}
