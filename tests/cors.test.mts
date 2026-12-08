import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCorsHeaders, isAllowedCorsOrigin } from '../lib/cors.ts';

test('allows Expo Web localhost, LAN IPs, Capacitor, VS Code webview, and production origin', () => {
  assert.equal(isAllowedCorsOrigin('http://localhost:8081'), true);
  assert.equal(isAllowedCorsOrigin('http://127.0.0.1:8081'), true);
  assert.equal(isAllowedCorsOrigin('http://192.168.1.97:8081'), true);
  assert.equal(isAllowedCorsOrigin('https://cios-vert.vercel.app'), true);
  assert.equal(isAllowedCorsOrigin('capacitor://localhost'), true);
  assert.equal(isAllowedCorsOrigin('vscode-webview://1234abcd-ef'), true);
});

test('blocks untrusted external origins and empty values from receiving CORS allow-origin', () => {
  assert.equal(isAllowedCorsOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedCorsOrigin('null'), false);
  assert.equal(isAllowedCorsOrigin(''), false);

  const deniedHeaders = buildCorsHeaders('https://evil.example.com');
  assert.equal(deniedHeaders['Access-Control-Allow-Origin'], undefined);
  assert.equal(deniedHeaders.Vary, 'Origin');

  const allowedHeaders = buildCorsHeaders('http://localhost:8081');
  assert.equal(allowedHeaders['Access-Control-Allow-Origin'], 'http://localhost:8081');
});
