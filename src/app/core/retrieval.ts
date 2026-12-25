import { PolicyDoc } from './models';

export interface Hit {
  doc: PolicyDoc;
  score: number;
  /** The sentence of the policy that best matches the question. */
  passage: string;
}

export interface Retrieval {
  hits: Hit[];
  /** Share of the question's words, weighted by rarity, that the best policy contains (0 to 1). */
  coverage: number;
}

/** Below this coverage the copilot declines instead of citing a loosely related policy. */
export const MIN_COVERAGE = 0.2;
/** Below this coverage the first pass counts as weak and retrieval is retried. */
export const WEAK_COVERAGE = 0.5;

const TOP_K = 3;
/** Further policies are cited only if they score at least this share of the best one. */
const RELATIVE_CUTOFF = 0.35;
const STEM_LENGTH = 5;

const STOP = new Set(
  (
    'a about after all am an and any are as ask at be before between by can could did do does for from get give ' +
    'has have how i if in into is it its keep long many may me much must my need of often on or our should so ' +
    'some tell that the their them there these they this to us was we were what when where which who why will ' +
    'with would you your apply applies'
  ).split(' '),
);

/** Lower-cased words, without stop words, thousands separators or plural "s". */
export const tokenize = (text: string): string[] => [
  ...new Set(
    text
      .toLowerCase()
      .replace(/(\d),(?=\d{3})/g, '$1')
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP.has(w))
      .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)),
  ),
];

const sharesStem = (a: string, b: string): boolean =>
  a.length >= STEM_LENGTH && b.length >= STEM_LENGTH && a.slice(0, STEM_LENGTH) === b.slice(0, STEM_LENGTH);

/**
 * Rarity-weighted keyword search over `corpus`, limited to the policies `inScope` accepts.
 * `relaxed` also matches words that share a stem, e.g. "approve" and "approver".
 */
export const retrieve = (
  corpus: readonly PolicyDoc[],
  question: string,
  { relaxed = false, inScope = () => true }: { relaxed?: boolean; inScope?: (doc: PolicyDoc) => boolean } = {},
): Retrieval => {
  const index = corpus.map((doc) => ({
    doc,
    tags: tokenize(doc.tags.join(' ')),
    title: tokenize(doc.title + ' ' + doc.category),
    body: tokenize(doc.body),
  }));
  const has = (words: string[], term: string): boolean =>
    words.some((w) => w === term || (relaxed && sharesStem(w, term)));

  const terms = tokenize(question).map((term) => {
    const matching = index.filter((d) => has(d.tags, term) || has(d.title, term) || has(d.body, term));
    return { term, weight: Math.log((corpus.length + 1) / (matching.length + 0.5)) };
  });
  const total = terms.reduce((sum, t) => sum + t.weight, 0);

  // Title words fit every sentence of a policy, so they count half when picking the one to quote.
  const bestSentence = (doc: PolicyDoc): string => {
    const title = tokenize(doc.title);
    const sentences = doc.body.split(/(?<=\.) /).map((text) => {
      const words = tokenize(text);
      return { text, score: terms.reduce((sum, t) => sum + (has(words, t.term) ? t.weight * (has(title, t.term) ? 0.5 : 1) : 0), 0) };
    });
    return sentences.reduce((best, s) => (s.score > best.score ? s : best)).text;
  };

  const ranked = index
    .filter(({ doc }) => inScope(doc))
    .map((d) => {
      let score = 0;
      let covered = 0;
      for (const { term, weight } of terms) {
        const field = (has(d.tags, term) ? 3 : 0) + (has(d.title, term) ? 2 : 0) + (has(d.body, term) ? 1 : 0);
        score += weight * field;
        if (field) covered += weight;
      }
      return { doc: d.doc, score, coverage: total ? covered / total : 0 };
    })
    .filter((d) => d.coverage >= MIN_COVERAGE)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return { hits: [], coverage: 0 };
  return {
    hits: ranked
      .filter((d) => d.score >= ranked[0].score * RELATIVE_CUTOFF)
      .slice(0, TOP_K)
      .map(({ doc, score }) => ({ doc, score, passage: bestSentence(doc) })),
    coverage: ranked[0].coverage,
  };
};
