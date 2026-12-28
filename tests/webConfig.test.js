import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveApiOrigin, allowedPage} from '../src/webConfig.js';

test('defaults to the HTTPS site origin and supports the local proxy', () => {
  assert.equal(resolveApiOrigin('', 'https://admin.example'), 'https://admin.example');
  assert.equal(resolveApiOrigin('', 'http://127.0.0.1:5173'), 'http://127.0.0.1:5173');
  assert.equal(resolveApiOrigin('https://13.204.243.60', 'https://admin.example'), 'https://13.204.243.60');
});
test('rejects unsafe API origins, paths, credentials and HTTPS downgrade', () => {
  for (const origin of ['http://public.example', 'https://u:p@admin.example', 'https://admin.example/path', 'https://admin.example?q=1', 'https://admin.example/#fragment', 'file:///tmp/x', 'http://localhost:8001']) {
    assert.equal(resolveApiOrigin(origin, 'https://admin.example'), '');
  }
  assert.equal(resolveApiOrigin('', 'http://public.example'), '');
});
test('operators cannot access administrator registration and users', () => {
  for (const page of ['registry', 'users']) {
    assert.equal(allowedPage(page, 'operator'), 'dashboard');
    assert.equal(allowedPage(page, 'admin'), page);
  }
  assert.equal(allowedPage('reports', 'operator'), 'reports');
  assert.equal(allowedPage('unknown', 'admin'), 'dashboard');
});
