'use strict';
const { validateProduct } = require('../src/domain/retail');
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Expected a JSON object.');
  return value;
}
function field(value, label, max, required = true) {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) throw new HttpError(400, 'Invalid ' + label + '.');
  return value.trim();
}
function credentials(input, register = false) {
  const b = requireObject(input);
  const email = field(b.email, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400,'Invalid email.');
  const password = b.password;
  if (typeof password !== 'string' || Buffer.byteLength(password,'utf8') > 128 || (register ? password.length < 12 : !password.length)) throw new HttpError(400, register ? 'Use a password of at least 12 characters (maximum 128 bytes).' : 'Invalid credentials.');
  return {email,password,...(register ? {storeName:field(b.storeName,'store name',100)} : {})};
}
function productInput(input) {
  const b = requireObject(input);
  const name = field(b.name,'product name',120);
  const sku = field(b.sku,'SKU',80);
  const category = field(b.category,'category',80,false) || 'Other';
  const {quantity,price} = b;
  const lowStock = b.lowStock === undefined ? 10 : b.lowStock;
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 100000000 || typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > 100000000 || !Number.isSafeInteger(lowStock) || lowStock < 0 || lowStock > 100000000) throw new HttpError(400,'Invalid quantity, price or stock threshold.');
  const error=validateProduct({name,sku,quantity,price,lowStock},[]);
  if(error) throw new HttpError(400,error);
  return {name,sku,skuKey:sku.toLowerCase(),category,quantity,price,lowStock};
}
function revision(value) {
  if (!Number.isSafeInteger(value) || value < 1) throw new HttpError(400,'A valid revision is required.');
  return value;
}
module.exports={HttpError,credentials,productInput,revision};
