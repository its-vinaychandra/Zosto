'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {batchInput,batchStatus,utcDay}=require('../expiry');
const valid={name:'Milk',batch:'B-001',expiryDate:'2028-02-29',quantity:2};
test('valid leap-day batch and trimmed fields',()=>assert.deepEqual(batchInput({...valid,name:' Milk '}),valid));
test('invalid date and quantities rejected',()=>{for(const v of [{expiryDate:'2027-02-29'},{quantity:0},{quantity:1.5},{quantity:'2'}])assert.throws(()=>batchInput({...valid,...v}));});
test('batch risk boundaries and closed status',()=>{assert.equal(batchStatus(valid,'2028-02-22'),'Expiring Soon');assert.equal(batchStatus(valid,'2028-02-21'),'Good');assert.equal(batchStatus(valid,'2028-03-01'),'Expired');assert.equal(batchStatus({...valid,closed:true},'2028-03-01'),'Closed');});
test('date basis is UTC',()=>assert.equal(utcDay(new Date('2028-02-29T23:30:00-05:00')),'2028-03-01'));
