'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const TTL_MS = 24*60*60*1000;
const params = {N:32768,r:8,p:1,maxmem:64*1024*1024};
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password,salt,64,params);
  return salt + ':' + hash.toString('hex');
}
async function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(stored)) return false;
  const [salt,hex] = stored.split(':');
  const actual = await scrypt(password,salt,64,params);
  return crypto.timingSafeEqual(actual,Buffer.from(hex,'hex'));
}
function digestToken(token) {return crypto.createHash('sha256').update(token).digest('hex');}
function issueToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return {token,tokenHash:digestToken(token),expiresAt:new Date(Date.now()+TTL_MS)};
}
function readBearer(header) {
  const match = typeof header === 'string' && /^Bearer ([a-f0-9]{64})$/.exec(header);
  return match ? match[1] : null;
}
module.exports={hashPassword,verifyPassword,digestToken,issueToken,readBearer};
