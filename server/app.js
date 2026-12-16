'use strict';
const express=require('express');
const helmet=require('helmet');
const cors=require('cors');
const {rateLimit}=require('express-rate-limit');
const {ObjectId}=require('mongodb');
const {HttpError,credentials,productInput,revision}=require('./validation');
const {hashPassword,verifyPassword,digestToken,issueToken,readBearer}=require('./security');
const {restockRecommendations,daysUntil}=require('../src/domain/retail');
const {batchInput,batchStatus,utcDay}=require('./expiry');

async function createApp(db, options={}) {
  const users=db.collection('users'), sessions=db.collection('sessions'), products=db.collection('products');
  const batches=db.collection('expiryBatches');
  await Promise.all([
    users.createIndex({email:1},{unique:true}),
    sessions.createIndex({tokenHash:1},{unique:true}),
    sessions.createIndex({expiresAt:1},{expireAfterSeconds:0}),
    products.createIndex({ownerId:1,skuKey:1},{unique:true}),
    products.createIndex({ownerId:1,_id:1}),
    batches.createIndex({ownerId:1,_id:1}),
    batches.createIndex({ownerId:1,closed:1,expiryDate:1})
  ]);
  const dummyHash=await hashPassword('not a real account password');
  const app=express();
  app.disable('x-powered-by');
  app.use(helmet());
  const allowed=new Set(options.origins || []);
  app.use(cors({origin(origin,cb){cb(null,!origin || allowed.has(origin));}}));
  app.use(express.json({limit:'32kb'}));
  app.use('/api',rateLimit({windowMs:60_000,limit:120,standardHeaders:'draft-7',legacyHeaders:false}));
  app.use('/api/auth',rateLimit({windowMs:15*60_000,limit:20,standardHeaders:'draft-7',legacyHeaders:false}));
  app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
  const publicUser=u=>({id:String(u._id),email:u.email,storeName:u.storeName});
  const publicProduct=p=>({id:String(p._id),name:p.name,sku:p.sku,category:p.category,quantity:p.quantity,price:p.price,lowStock:p.lowStock,revision:p.revision});
  const objectId=value=>{
    if(typeof value!=='string'||!/^[a-fA-F0-9]{24}$/.test(value))throw new HttpError(400,'Invalid product ID.');
    return new ObjectId(value);
  };
  async function sessionFor(u,res,status=200){
    const {token,tokenHash,expiresAt}=issueToken();
    await sessions.insertOne({tokenHash,ownerId:u._id,expiresAt});
    res.status(status).json({token,expiresAt,user:publicUser(u)});
  }
  async function auth(req,res,next){
    const token=readBearer(req.get('authorization'));
    if(!token) throw new HttpError(401,'Sign in required.');
    const session=await sessions.findOne({tokenHash:digestToken(token),expiresAt:{$gt:new Date()}});
    if(!session)throw new HttpError(401,'Session expired or invalid.');
    req.session=session;
    req.ownerId=session.ownerId;
    next();
  }
  app.get('/api/health',async(req,res)=>{await db.command({ping:1});res.json({status:'ok'});});
  app.post('/api/auth/register',async(req,res)=>{
    const {email,password,storeName}=credentials(req.body,true);
    const user={email,storeName,passwordHash:await hashPassword(password),createdAt:new Date()};
    const result=await users.insertOne(user);
    await sessionFor({...user,_id:result.insertedId},res,201);
  });
  app.post('/api/auth/login',async(req,res)=>{
    const {email,password}=credentials(req.body);
    const user=await users.findOne({email});
    const valid=await verifyPassword(password,user?.passwordHash || dummyHash);
    if(!user||!valid)throw new HttpError(401,'Invalid email or password.');
    await sessionFor(user,res);
  });
  app.post('/api/auth/logout',auth,async(req,res)=>{await sessions.deleteOne({_id:req.session._id});res.status(204).end();});
  app.get('/api/products',auth,async(req,res)=>{
    const filter={ownerId:req.ownerId};
    if(req.query.after!==undefined)filter._id={$gt:objectId(req.query.after)};
    const rows=await products.find(filter).sort({_id:1}).limit(101).toArray();
    const items=rows.slice(0,100).map(publicProduct);
    res.json({items,nextCursor:rows.length>100?items.at(-1).id:null});
  });
  app.post('/api/products',auth,async(req,res)=>{
    const product={...productInput(req.body),ownerId:req.ownerId,revision:1,createdAt:new Date(),updatedAt:new Date()};
    const result=await products.insertOne(product);
    res.status(201).json(publicProduct({...product,_id:result.insertedId}));
  });
  app.put('/api/products/:id',auth,async(req,res)=>{
    const filter={_id:objectId(req.params.id),ownerId:req.ownerId};
    const rev=revision(req.body?.revision);
    const product=await products.findOneAndUpdate({...filter,revision:rev},{$set:{...productInput(req.body),updatedAt:new Date()},$inc:{revision:1}},{returnDocument:'after'});
    if(!product){
      if(await products.findOne(filter,{projection:{_id:1}}))throw new HttpError(409,'Product changed. Refresh and try again.');
      throw new HttpError(404,'Product not found.');
    }
    res.json(publicProduct(product));
  });
  app.delete('/api/products/:id',auth,async(req,res)=>{
    const filter={_id:objectId(req.params.id),ownerId:req.ownerId};
    const rev=revision(req.body?.revision);
    const result=await products.deleteOne({...filter,revision:rev});
    if(!result.deletedCount){
      if(await products.findOne(filter,{projection:{_id:1}}))throw new HttpError(409,'Product changed. Refresh and try again.');
      throw new HttpError(404,'Product not found.');
    }
    res.status(204).end();
  });
  app.get('/api/insights/restock',auth,async(req,res)=>{
    const filter={ownerId:req.ownerId,$expr:{$or:[{$eq:['$quantity',0]},{$lte:['$quantity','$lowStock']}]}};
    const rows=await products.find(filter).sort({quantity:1,_id:1}).limit(101).toArray();
    res.json({method:'stock-threshold',items:restockRecommendations(rows.slice(0,100).map(publicProduct)),truncated:rows.length>100});
  });
  app.get('/api/insights/summary',auth,async(req,res)=>{
    const [summary]=await products.aggregate([
      {$match:{ownerId:req.ownerId}},
      {$group:{_id:null,products:{$sum:1},units:{$sum:'$quantity'},stockValue:{$sum:{$multiply:['$quantity','$price']}},lowStock:{$sum:{$cond:[{$lte:['$quantity','$lowStock']},1,0]}}}}
    ]).toArray();
    res.json(summary?{products:summary.products,units:summary.units,stockValue:summary.stockValue,lowStock:summary.lowStock}:{products:0,units:0,stockValue:0,lowStock:0});
  });
  const publicBatch=(b,today)=>({id:String(b._id),name:b.name,batch:b.batch,expiryDate:b.expiryDate,quantity:b.quantity,closed:b.closed,revision:b.revision,status:batchStatus(b,today),daysLeft:daysUntil(b.expiryDate,today)});
  app.get('/api/expiry',auth,async(req,res)=>{
    const today=utcDay();
    const filter={ownerId:req.ownerId};
    if(req.query.after!==undefined)filter._id={$gt:objectId(req.query.after)};
    const rows=await batches.find(filter).sort({_id:1}).limit(101).toArray();
    const items=rows.slice(0,100).map(b=>publicBatch(b,today));
    const nextWeek=new Date(today+'T00:00:00Z');nextWeek.setUTCDate(nextWeek.getUTCDate()+7);
    const end=nextWeek.toISOString().slice(0,10);
    const [expired,soon,active]=await Promise.all([
      batches.countDocuments({ownerId:req.ownerId,closed:false,expiryDate:{$lt:today}}),
      batches.countDocuments({ownerId:req.ownerId,closed:false,expiryDate:{$gte:today,$lte:end}}),
      batches.countDocuments({ownerId:req.ownerId,closed:false})
    ]);
    res.json({items,nextCursor:rows.length>100?items.at(-1).id:null,summary:{expired,soon,active},asOf:today});
  });
  app.post('/api/expiry',auth,async(req,res)=>{
    const doc={...batchInput(req.body),ownerId:req.ownerId,closed:false,revision:1,createdAt:new Date()};
    const result=await batches.insertOne(doc);
    res.status(201).json(publicBatch({...doc,_id:result.insertedId},utcDay()));
  });
  app.patch('/api/expiry/:id/close',auth,async(req,res)=>{
    const filter={ownerId:req.ownerId,_id:objectId(req.params.id)};
    const rev=revision(req.body?.revision);
    const updated=await batches.findOneAndUpdate({...filter,closed:false,revision:rev},{$set:{closed:true,closedAt:new Date()},$inc:{revision:1}},{returnDocument:'after'});
    if(!updated){
      if(await batches.findOne(filter,{projection:{_id:1}}))throw new HttpError(409,'Batch changed or already closed. Refresh and try again.');
      throw new HttpError(404,'Batch not found.');
    }
    res.json(publicBatch(updated,utcDay()));
  });
  app.use((req,res)=>res.status(404).json({error:'Route not found.'}));
  app.use((err,req,res,next)=>{
    if(res.headersSent)return next(err);
    if(err.code===11000)return res.status(409).json({error:'Email or SKU already exists.'});
    if(err instanceof HttpError)return res.status(err.status).json({error:err.message});
    if(err.type==='entity.parse.failed')return res.status(400).json({error:'Invalid JSON.'});
    if(err.type==='entity.too.large')return res.status(413).json({error:'Request too large.'});
    console.error('API request failed:',err.name);
    res.status(500).json({error:'Unexpected server error.'});
  });
  return app;
}
module.exports={createApp};
