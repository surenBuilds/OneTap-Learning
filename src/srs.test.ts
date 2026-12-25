import test from 'node:test';
import assert from 'node:assert';
import { review } from './srs.ts';
test('intervals grow when known', () => { const a = review(undefined, 'know', 0); const b = review(a, 'know', 0); const c = review(b, 'know', 0); assert.deepEqual([a.interval, b.interval], [1, 6]); assert.ok(c.interval > 6); });
test('unknown repeats in 10 minutes', () => { const c = review(undefined, 'unknown', 0); assert.equal(c.next, 600000); assert.equal(c.reps, 0); });
test('partial is shorter than know', () => { const a = review(review(undefined, 'know', 0), 'know', 0); assert.ok(review(a, 'partial', 0).interval < review(a, 'know', 0).interval); });
