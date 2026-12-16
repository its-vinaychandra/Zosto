'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {MongoClient}=require('mongodb');
const {createApp}=require('../app');
const {randomUUID}=require('node:crypto');
test('live MongoDB: authentication, CRUD, isolation, insights and revocation',{skip:!process.env.TEST_MONGODB_URI},async()=>{
  const client=new MongoClient(process.env.TEST_MONGODB_URI);
  const name='zosto_test_'+randomUUID().replace(/-/g,'');
  let server;
  try{
    await client.connect();const db=client.db(name);
    const app=await createApp(db);server=app.listen(0,'127.0.0.1');
    await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
    const base='http://127.0.0.1:'+server.address().port+'/api';
    async function call(path,method='GET',body,token){
      const r=await fetch(base+path,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
      return {status:r.status,data:r.status===204?null:await r.json()};
    }
    const password='test-password-not-real';
    const a=await call('/auth/register','POST',{email:'a@example.invalid',password,storeName:'A'});
    const b=await call('/auth/register','POST',{email:'b@example.invalid',password,storeName:'B'});
    assert.equal(a.status,201);assert.equal(b.status,201);
    assert.equal((await call('/auth/login','POST',{email:'a@example.invalid',password:'incorrect'})).status,401);
    const login=await call('/auth/login','POST',{email:'a@example.invalid',password});assert.equal(login.status,200);
    const ta=login.data.token,tb=b.data.token;
    assert.equal((await call('/products')).status,401);
    const product={name:'Milk',sku:'MILK',quantity:2,price:30,lowStock:10};
    const created=await call('/products','POST',product,ta);assert.equal(created.status,201);
    const id=created.data.id;
    assert.equal((await call('/products','POST',{...product,sku:'milk'},ta)).status,409);
    assert.equal((await call('/products','POST',{...product,quantity:-1},ta)).status,400);
    assert.equal((await call('/products','POST',product,tb)).status,201);
    assert.equal((await call('/products','GET',undefined,tb)).data.items.length,1);
    assert.equal((await call('/products/'+id,'PUT',{...product,revision:1},tb)).status,404);
    assert.equal((await call('/products/'+id,'DELETE',{revision:1},tb)).status,404);
    const summary=await call('/insights/summary','GET',undefined,ta);assert.equal(summary.data.stockValue,60);
    assert.equal((await call('/insights/restock','GET',undefined,ta)).data.items[0].order,18);
    const updated=await call('/products/'+id,'PUT',{...product,quantity:25,revision:1},ta);assert.equal(updated.status,200);assert.equal(updated.data.revision,2);
    assert.equal((await call('/products/'+id,'PUT',{...product,revision:1},ta)).status,409);
    assert.equal((await call('/insights/restock','GET',undefined,ta)).data.items.length,0);
    assert.equal((await call('/products/'+id,'DELETE',{revision:2},ta)).status,204);
    assert.equal((await call('/products','GET',undefined,ta)).data.items.length,0);
    const batch=await call('/expiry','POST',{name:'Milk',batch:'B-1',expiryDate:'2000-01-01',quantity:5},ta);
    assert.equal(batch.status,201);assert.equal(batch.data.status,'Expired');
    assert.equal((await call('/expiry','GET',undefined,tb)).data.items.length,0);
    assert.equal((await call('/expiry/'+batch.data.id+'/close','PATCH',{revision:1},tb)).status,404);
    assert.equal((await call('/expiry','GET',undefined,ta)).data.summary.expired,1);
    assert.equal((await call('/expiry','POST',{name:'Milk',batch:'B-2',expiryDate:'2027-02-29',quantity:5},ta)).status,400);
    assert.equal((await call('/expiry/'+batch.data.id+'/close','PATCH',{revision:1},ta)).status,200);
    assert.equal((await call('/expiry/'+batch.data.id+'/close','PATCH',{revision:1},ta)).status,409);
    assert.equal((await call('/expiry','GET',undefined,ta)).data.summary.expired,0);
    assert.equal((await call('/auth/logout','POST',undefined,ta)).status,204);
    assert.equal((await call('/products','GET',undefined,ta)).status,401);
    await db.collection('sessions').updateMany({},{$set:{expiresAt:new Date(0)}});
    assert.equal((await call('/products','GET',undefined,tb)).status,401);
  }finally{if(server)await new Promise(resolve=>server.close(resolve));try{await client.db(name).dropDatabase();}finally{await client.close();}}
});
