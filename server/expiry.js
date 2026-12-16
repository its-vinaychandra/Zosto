'use strict';
const {dateOrdinal,daysUntil}=require('../src/domain/retail');
const {HttpError}=require('./validation');
function batchInput(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw new HttpError(400,'Expected a JSON object.');
  const text=(v,label,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw new HttpError(400,'Invalid '+label+'.');return v.trim();};
  const name=text(value.name,'product name',120),batch=text(value.batch,'batch code',80);
  const expiryDate=value.expiryDate,quantity=value.quantity;
  if(!Number.isFinite(dateOrdinal(expiryDate)))throw new HttpError(400,'Use a valid YYYY-MM-DD expiry date.');
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100000000)throw new HttpError(400,'Batch quantity must be a positive whole number.');
  return {name,batch,expiryDate,quantity};
}
function batchStatus(record,today){
  if(record.closed)return 'Closed';
  const remaining=daysUntil(record.expiryDate,today);
  if(!Number.isFinite(remaining))return 'Invalid Date';
  return remaining<0?'Expired':remaining<=7?'Expiring Soon':'Good';
}
function utcDay(now=new Date()){return now.toISOString().slice(0,10);}
module.exports={batchInput,batchStatus,utcDay};
