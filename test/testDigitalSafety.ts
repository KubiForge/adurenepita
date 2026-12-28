import assert from 'node:assert/strict';
import { getRelevantSupportContacts } from '../src/data/aiSupportContacts';
import { isSafeMarkdownUrl } from '../src/components/ai/safeMarkdownUrl';

const contactIds = (message: string) =>
  getRelevantSupportContacts(message).map(({ id }) => id);

assert.deepEqual(contactIds('Someone is cyberbullying me with a fake profile.'), ['sri-lanka-police']);
assert.deepEqual(contactIds('A woman is being threatened with sextortion.'), [
  'sri-lanka-police',
  'women-in-need',
]);
assert.deepEqual(contactIds('How can I secure my account?'), []);

assert.equal(isSafeMarkdownUrl('https://example.com/help'), true);
assert.equal(isSafeMarkdownUrl('mailto:help@example.com'), true);
assert.equal(isSafeMarkdownUrl('http://example.com/help'), false);
assert.equal(isSafeMarkdownUrl('javascript:alert(1)'), false);
assert.equal(isSafeMarkdownUrl('data:text/html,<script>alert(1)</script>'), false);
assert.equal(isSafeMarkdownUrl('/relative/path'), false);

console.log('Digital-safety contact and Markdown URL tests passed.');
