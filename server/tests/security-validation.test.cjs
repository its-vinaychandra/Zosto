'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {credentials,productInput,revision}=require('../validation');
const {hashPassword,verifyPassword,digestToken,issueToken,readBearer}=require('../security');
test('registration normalizes email and rejects short passwords',()=>{
  assert.equal(credentials({email:' TEST@example.invalid ',password:'long-test-password',storeName:'Demo'},true).email,'test@example.invalid');
  assert.throws(()=>credentials({email:'x@example.invalid',password:'short',storeName:'Demo'},true),/password/);
});
test('rejects malformed payloads, nonnumeric values and negative quantities',()=>{
  for(const value of [null,[],{name:'X',sku:'S',quantity:'4',price:10},{name:'X',sku:'S',quantity:-1,price:10}])assert.throws(()=>productInput(value));
});
test('product validation preserves zero threshold and strips ownership fields',()=>{
  const result=productInput({name:' Item ',sku:' ABC ',quantity:0,price:0,lowStock:0,ownerId:'untrusted'});
  assert.deepEqual(result,{name:'Item',sku:'ABC',skuKey:'abc',category:'Other',quantity:0,price:0,lowStock:0});
});
test('revision rejects missing and fractional versions',()=>{assert.throws(()=>revision(undefined));assert.throws(()=>revision(1.5));assert.equal(revision(1),1);});
test('password hashing is salted and verifies only correct passwords',async()=>{
  const password='example-only-password';
  const a=await hashPassword(password),b=await hashPassword(password);
  assert.notEqual(a,b);assert.ok(await verifyPassword(password,a));assert.equal(await verifyPassword('wrong-password',a),false);assert.equal(await verifyPassword(password,'bad'),false);
});
test('sessions are random, hashed and expiring',()=>{
  const a=issueToken(),b=issueToken();
  assert.notEqual(a.token,b.token);assert.equal(a.tokenHash,digestToken(a.token));assert.notEqual(a.token,a.tokenHash);
  assert.ok(a.expiresAt.getTime()>Date.now());assert.equal(readBearer('Bearer '+a.token),a.token);assert.equal(readBearer('Bearer bad'),null);
});
