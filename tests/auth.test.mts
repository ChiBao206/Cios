import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createOtpChallenge,
  createSessionToken,
  hashPassword,
  isAdminSession,
  isHashedPassword,
  sanitizeUser,
  verifyOtpChallenge,
  verifyPassword,
  verifySessionToken,
} from '../lib/auth.ts';

test('scrypt password hashing & legacy compatibility', () => {
  const hashed = hashPassword('MySecret123!');
  assert.equal(isHashedPassword(hashed), true);
  assert.equal(verifyPassword('MySecret123!', hashed), true);
  assert.equal(verifyPassword('WrongPass', hashed), false);

  // Legacy plaintext compatibility until first login upgrade
  assert.equal(isHashedPassword('legacy123'), false);
  assert.equal(verifyPassword('legacy123', 'legacy123'), true);
  assert.equal(verifyPassword('wrong', 'legacy123'), false);
});

test('HMAC session token sign, verify, and tamper detection', () => {
  const secret = 'unit-test-secret';
  const token = createSessionToken(
    { _id: 'u_001', username: 'chibao', phone: '0971024173', role: '1', tokenVersion: 3 },
    secret
  );
  const parsed = verifySessionToken(token, secret);
  assert.ok(parsed);
  assert.equal(parsed.userId, 'u_001');
  assert.equal(parsed.username, 'chibao');
  assert.equal(parsed.tv, 3);
  assert.ok(typeof parsed.jti === 'string' && parsed.jti.length >= 16);
  assert.equal(isAdminSession(parsed), true);

  // Tampering fails verification
  const tampered = `${token.slice(0, -3)}xxx`;
  assert.equal(verifySessionToken(tampered, secret), null);
  assert.equal(verifySessionToken(token, 'other-secret'), null);

  // Regular user role is not admin
  assert.equal(isAdminSession({ userId: 'u_002', username: 'guest', role: '0', exp: Date.now() + 1000 }), false);
});

test('OTP challenge creation & strict verification', () => {
  const secret = 'otp-secret';
  const challenge = createOtpChallenge('u_99', 'User@Example.COM', '654321', secret);

  const ok = verifyOtpChallenge(challenge, 'user@example.com', '654321', secret);
  assert.ok(ok);
  assert.equal(ok.userId, 'u_99');

  // Wrong OTP or email fails
  assert.equal(verifyOtpChallenge(challenge, 'user@example.com', '000000', secret), null);
  assert.equal(verifyOtpChallenge(challenge, 'other@example.com', '654321', secret), null);
});

test('sanitizeUser strips password and internal auth fields without mutating original', () => {
  const raw = { _id: '1', username: 'bao', password: 'secret', tokenVersion: 2, __v: 0, role: '0' };
  const safe = sanitizeUser(raw);
  assert.equal('password' in safe, false);
  assert.equal('tokenVersion' in safe, false);
  assert.equal('__v' in safe, false);
  assert.equal(safe.username, 'bao');
  assert.equal(raw.password, 'secret');
});
