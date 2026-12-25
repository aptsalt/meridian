/**
 * Hand-written questions with the policy that should be cited first.
 * The matching rules were developed against ANSWERABLE and OUT_OF_SCOPE; the HELD_OUT sets
 * were written afterwards and the rules were not changed to fit them.
 */
export const ANSWERABLE: readonly (readonly [question: string, code: string])[] = [
  ['Who has to approve a domestic wire of CAD 12,000?', 'PAY-114'],
  ['Can a retail client send CAD 60,000 in wires on the same day?', 'PAY-114'],
  ['How many pieces of ID does a new client need?', 'KYC-203'],
  ['How often do we re-verify the identity of a high-risk client?', 'KYC-203'],
  ['What counts as structuring?', 'AML-210'],
  ['Am I allowed to tell a client that we filed an STR about them?', 'AML-210'],
  ['Are plain bearer tokens allowed on open banking endpoints?', 'API-330'],
  ['Is PKCE required for OAuth clients?', 'API-330'],
  ['Can a single-page app keep the refresh token in localStorage?', 'API-332'],
  ['How long may an access token live?', 'API-332'],
  ['What is the maximum GDS ratio for a mortgage?', 'LEN-440'],
  ['Who can grant an exception to the TDS limit?', 'LEN-440'],
  ['How quickly must we acknowledge a cardholder dispute?', 'LEN-447'],
  ['When does the customer get provisional credit?', 'LEN-447'],
  ['How long do we keep transaction records?', 'DAT-510'],
  ['Can a customer ask us to correct their personal information?', 'DAT-510'],
  ['Can we train a model on customer PII?', 'AI-601'],
  ['Does a generative assistant need to show citations?', 'AI-601'],
  ['What happens after a positive match on the OFAC list?', 'SAN-705'],
  ['Can I buy a security on the restricted list for a discretionary account?', 'SAN-705'],
];

/** Questions no bundled policy covers: the copilot should decline. */
export const OUT_OF_SCOPE: readonly string[] = [
  'Who won the hockey game last night?',
  'What is the weather in Toronto tomorrow?',
  'Write me a poem about autumn leaves',
  'How do I reset my Netflix password?',
  'What is the capital of Australia?',
  'Recommend a good pizza place nearby',
  'How many vacation days do employees get?',
  'Which cat breed sheds the least?',
];

export const HELD_OUT_ANSWERABLE: readonly (readonly [question: string, code: string])[] = [
  ['Which report does an international wire above CAD 3,000 trigger?', 'PAY-114'],
  ['What extra checks apply to a politically exposed person?', 'KYC-203'],
  ['How many days do we have to file a suspicious transaction report?', 'AML-210'],
  ['Do refresh tokens have to be rotated on each use?', 'API-330'],
  ['Where does the backend-for-frontend hold tokens?', 'API-332'],
  ['Is a TDS of 46% acceptable on a residential mortgage?', 'LEN-440'],
  ['What is the chargeback window for a card transaction?', 'LEN-447'],
  ['Is consent needed before collecting personal information?', 'DAT-510'],
  ['Must AI answers be grounded in source documents?', 'AI-601'],
  ['How fast is a sanctions match escalated?', 'SAN-705'],
];

/** Harder negatives: some use banking words that the policies also use. */
export const HELD_OUT_OUT_OF_SCOPE: readonly string[] = [
  'What is the interest rate on a savings account?',
  'How do I open a branch in Vancouver?',
  'Which stocks should I buy this year?',
  'Translate good morning into French',
  'What is the dress code at head office?',
  'How do I bake sourdough bread?',
];
