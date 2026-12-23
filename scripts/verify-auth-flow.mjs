import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const account = readFileSync('app/(tabs)/account.tsx', 'utf8');
const callback = readFileSync('app/auth/callback.tsx', 'utf8');
const app = JSON.parse(readFileSync('app.json', 'utf8'));

assert.match(account, /signUp\(/, 'Signup flow must exist');
assert.match(account, /signInWithPassword\(/, 'Password sign-in must exist');
assert.match(account, /resend\(/, 'Confirmation resend must exist');
assert.match(account, /resetPasswordForEmail\(/, 'Password recovery must exist');
assert.match(account, /emailRedirectTo:\s*AUTH_REDIRECT/, 'Signup must use the native auth callback');
assert.match(account, /setMessage\(/, 'Auth feedback must be visible in-app');
assert.match(callback, /setSession\(/, 'Native callback must exchange received tokens for a session');
assert.match(callback, /updateUser\(\{ password \}\)/, 'Password recovery must allow password update');
assert.equal(app.expo.scheme, 'novaref', 'App deep-link scheme must remain novaref');
console.log('Verified NOVA REF signup, sign-in, resend, password recovery, and native callback wiring.');
