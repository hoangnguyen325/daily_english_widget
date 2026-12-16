import { SEED_WORDS, WORDS_BY_TOPIC } from '@/data/seed';
import { toWordId } from '@/data/seed/defineTopic';
import { PARTS_OF_SPEECH, TOPICS, type Word } from '@/types/vocabulary';

/**
 * Irregular / spelling-changing forms that may appear in example sentences
 * instead of the base headword.
 */
const IRREGULAR_FORMS: Record<string, string[]> = {
  wake: ['woke', 'woken'],
  spend: ['spent'],
  sweep: ['swept'],
  earn: ['earned'],
  fit: ['fitter', 'fittest'],
  shift: ['shifts'],
  pack: ['packed'],
  board: ['boarded'],
  swallow: ['swallowed'],
  delete: ['deleting'],
  promise: ['promising'],
  rude: ['rudely'],
  polite: ['politely'],
  injure: ['injuring'],
  argue: ['arguing'],
};

const VIETNAMESE_CHAR = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function exampleContainsHeadword(entry: Word): boolean {
  const sentence = entry.exampleEn.toLowerCase();
  const word = entry.word.toLowerCase();
  const candidates = new Set<string>([word, ...(IRREGULAR_FORMS[word] ?? [])]);

  // Common stem changes: drop final "e" (arrive -> arriving), y -> i (apply -> applied),
  // doubled consonant (plan -> planned) is covered by the base stem itself.
  if (word.endsWith('e')) candidates.add(word.slice(0, -1));
  if (word.endsWith('y')) candidates.add(`${word.slice(0, -1)}i`);

  return [...candidates].some((form) => sentence.includes(form));
}

describe('B1 seed vocabulary', () => {
  it('contains exactly 500 words', () => {
    expect(SEED_WORDS).toHaveLength(500);
  });

  it('covers all 8 topics with balanced counts', () => {
    expect(Object.keys(WORDS_BY_TOPIC).sort()).toEqual([...TOPICS].sort());
    const expected: Record<string, number> = {
      education: 63,
      work: 63,
      travel: 63,
      health: 63,
      technology: 62,
      environment: 62,
      communication: 62,
      daily_life: 62,
    };
    for (const topic of TOPICS) {
      expect({ topic, count: WORDS_BY_TOPIC[topic].length }).toEqual({
        topic,
        count: expected[topic],
      });
    }
  });

  it('assigns each word to the topic of its file', () => {
    for (const topic of TOPICS) {
      for (const word of WORDS_BY_TOPIC[topic]) {
        expect({ id: word.id, topic: word.topic }).toEqual({ id: word.id, topic });
      }
    }
  });

  it('has no duplicate words or ids', () => {
    const ids = SEED_WORDS.map((w) => w.id);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    expect(duplicates).toEqual([]);
  });

  it('derives stable ids from the headword', () => {
    for (const word of SEED_WORDS) {
      expect(word.id).toBe(toWordId(word.word));
      expect(word.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it('marks every word as B1', () => {
    expect(SEED_WORDS.every((w) => w.level === 'B1')).toBe(true);
  });

  it('has complete, trimmed text fields', () => {
    const fields = ['word', 'phonetic', 'meaningVi', 'exampleEn', 'exampleVi'] as const;
    const problems = SEED_WORDS.flatMap((w) =>
      fields
        .filter((field) => w[field].trim().length === 0 || w[field] !== w[field].trim())
        .map((field) => `${w.id}.${field}`),
    );
    expect(problems).toEqual([]);
  });

  it('uses a valid part of speech', () => {
    const invalid = SEED_WORDS.filter((w) => !PARTS_OF_SPEECH.includes(w.partOfSpeech));
    expect(invalid.map((w) => w.id)).toEqual([]);
  });

  it('formats phonetics as IPA in slashes with a stress mark', () => {
    const invalid = SEED_WORDS.filter((w) => {
      const p = w.phonetic;
      const isWrapped = /^\/[^/]+\/$/.test(p);
      const isMultiSyllable = p.replace(/[^aeiouæɑɒɔəɚɝɛɪʊʌ]/g, '').length > 1;
      const hasStress = p.includes('ˈ');
      const hasBadChars = /['.\d]/.test(p);
      return !isWrapped || hasBadChars || (isMultiSyllable && !hasStress && p.length > 6);
    });
    expect(invalid.map((w) => `${w.id} ${w.phonetic}`)).toEqual([]);
  });

  it('writes Vietnamese text with Vietnamese characters', () => {
    const invalid = SEED_WORDS.filter(
      (w) => !VIETNAMESE_CHAR.test(w.meaningVi) || !VIETNAMESE_CHAR.test(w.exampleVi),
    );
    expect(invalid.map((w) => w.id)).toEqual([]);
  });

  it('writes example sentences that are complete and B1-length', () => {
    const invalid = SEED_WORDS.filter((w) => {
      const wordCount = w.exampleEn.split(/\s+/).length;
      const startsUpper = /^[A-Z"“]/.test(w.exampleEn);
      const endsWithPunctuation = /[.?!]["”]?$/.test(w.exampleEn);
      return wordCount < 5 || wordCount > 18 || !startsUpper || !endsWithPunctuation;
    });
    expect(invalid.map((w) => `${w.id}: ${w.exampleEn}`)).toEqual([]);
  });

  it('uses the headword in its example sentence', () => {
    const invalid = SEED_WORDS.filter((w) => !exampleContainsHeadword(w));
    expect(invalid.map((w) => `${w.id}: ${w.exampleEn}`)).toEqual([]);
  });

  it('keeps fields short enough for the widget', () => {
    const tooLong = SEED_WORDS.filter(
      (w) => w.meaningVi.length > 60 || w.exampleEn.length > 120 || w.phonetic.length > 30,
    );
    expect(tooLong.map((w) => w.id)).toEqual([]);
  });
});
