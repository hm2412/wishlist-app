import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCode, isCompleteCode, friendlyOtpError } from '../src/data/otp.js';

test('cleanCode keeps digits only, at most 6', () => {
  assert.equal(cleanCode('123 456'), '123456');
  assert.equal(cleanCode('12a3-4'), '1234');
  assert.equal(cleanCode('12345678'), '123456');
});

test('isCompleteCode needs exactly 6 digits', () => {
  assert.equal(isCompleteCode('123456'), true);
  assert.equal(isCompleteCode('12345'), false);
  assert.equal(isCompleteCode('12345a'), false);
});

test('friendlyOtpError explains wrong or expired codes, passes other errors through', () => {
  assert.match(friendlyOtpError({ message: 'Token has expired or is invalid' }), /wrong or has expired/);
  assert.match(friendlyOtpError({ code: 'otp_expired', message: 'x' }), /wrong or has expired/);
  assert.equal(friendlyOtpError({ message: 'Network down' }), 'Network down');
  assert.match(friendlyOtpError(null), /try again/);
});
