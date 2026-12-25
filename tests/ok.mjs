// ok(name, passed, detail): one line in the report of `node --test`.
import assert from 'node:assert/strict';
import test from 'node:test';

export const ok = (name, passed, detail = '') => test(name, () => assert.ok(passed, detail || name));
