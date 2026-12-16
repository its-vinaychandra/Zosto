'use strict';
const {MongoClient}=require('mongodb');
const {createApp}=require('./app');
async function main(){
  if(!process.env.MONGODB_URI)throw new Error('MONGODB_URI is required.');
  const client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});
  let server;
  try{
    await client.connect();
    const db=client.db(process.env.MONGODB_DB||'zosto');
    const app=await createApp(db,{origins:(process.env.CORS_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean)});
    server=app.listen(Number(process.env.PORT||4000),process.env.HOST||'127.0.0.1',()=>console.log('Zosto API listening'));
    const stop=()=>server.close(async()=>{await client.close();process.exit(0);});
    process.once('SIGINT',stop);process.once('SIGTERM',stop);
    server.once('error',async()=>{await client.close();process.exitCode=1;});
  }catch(err){await client.close();throw err;}
}
main().catch(err=>{console.error('Startup failed:',err.name);process.exitCode=1;});
