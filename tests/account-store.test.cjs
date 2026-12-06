const assert = require('node:assert/strict');
const test = require('node:test');
const { createAccountStore } = require('../account-store.js');

function fixture(result) {
  const calls = [];
  const query = {};
  for (const method of ['from', 'select', 'eq', 'insert', 'update']) {
    query[method] = (...args) => {
      calls.push([method, ...args]);
      return query;
    };
  }
  query.maybeSingle = async () => result;
  return { calls, store: createAccountStore(query) };
}

test('loads the signed-in account and its saved version', async () => {
  const snapshot = { transactions: [] };
  const { calls, store } = fixture({ data: { payload: snapshot, version: 7 } });
  assert.deepEqual(await store.load('account-a'), { payload: snapshot, version: 7 });
  assert.deepEqual(calls, [
    ['from', 'saldo_account_data'], ['select', 'payload, version'], ['eq', 'user_id', 'account-a']
  ]);
});

test('creates the initial row without overwriting a concurrent save', async () => {
  const snapshot = { transactions: [] };
  const created = fixture({ data: { version: 1 } });
  assert.equal(await created.store.save('account-a', null, snapshot), 1);
  assert.deepEqual(created.calls[1], ['insert', { user_id: 'account-a', payload: snapshot }]);

  const duplicate = fixture({ error: { code: '23505' } });
  await assert.rejects(duplicate.store.save('account-a', null, snapshot), { code: 'conflict' });
});

test('only updates the matching owner and version, reporting concurrent edits', async () => {
  const snapshot = { transactions: [{ amount: 100 }] };
  const { calls, store } = fixture({ data: { version: 4 } });
  assert.equal(await store.save('account-b', 3, snapshot), 4);
  assert.deepEqual(calls, [
    ['from', 'saldo_account_data'], ['update', { payload: snapshot, version: 4 }],
    ['eq', 'user_id', 'account-b'], ['eq', 'version', 3], ['select', 'version']
  ]);

  const stale = fixture({ data: null });
  await assert.rejects(stale.store.save('account-b', 3, snapshot), { code: 'conflict' });
});

test('propagates a failure so the dashboard can keep the unsaved values', async () => {
  const error = { code: 'connection_error' };
  const { store } = fixture({ error });
  await assert.rejects(store.save('account-a', 3, {}), error);
  await assert.rejects(store.load('account-a'), error);
});
