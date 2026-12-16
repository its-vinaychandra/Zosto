'use strict';

// Pure retail-domain calculations shared by the UI and tests.
function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function dateOrdinal(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value ? d.getTime()/86400000 : NaN;
}

function daysUntil(value, today = localDate()) {
  return dateOrdinal(value)-dateOrdinal(today);
}

function expiryStatus(item, today = localDate()) {
  if (item.sold) return 'Sold';
  const days = daysUntil(item.expiryDate,today);
  if (!Number.isFinite(days)) return 'Invalid Date';
  if (days < 0) return 'Expired';
  return days <= 7 ? 'Expiring Soon' : 'Good';
}

function nonnegativeNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function stockThreshold(item, fallback=10) {
  const n=nonnegativeNumber(item.lowStock);
  return n !== null ? n : (nonnegativeNumber(fallback) ?? 10);
}

function restockRecommendations(inventory, fallback=10) {
  return inventory.flatMap(item=>{
    const stock=nonnegativeNumber(item.quantity);
    const minimum=stockThreshold(item,fallback);
    if (stock===null || (stock>0 && stock>minimum)) return [];
    const target=Math.max(1,minimum*2);
    return [{id:item.id,name:item.name,emoji:item.emoji || '📦',stock,minimum,order:Math.max(1,Math.ceil(target-stock)),reason:stock===0?'Out of stock':'At or below stock threshold'}];
  }).sort((a,b)=>a.stock-b.stock || String(a.id).localeCompare(String(b.id)));
}

function validateProduct(form, inventory, editingId=null) {
  if (!String(form.name || '').trim()) return 'Product name is required.';
  if (!String(form.sku || '').trim()) return 'SKU is required.';
  const qty=nonnegativeNumber(form.quantity);
  if(qty===null || !Number.isInteger(qty)) return 'Enter a non-negative whole quantity.';
  if(nonnegativeNumber(form.sellingPrice ?? form.price)===null) return 'Enter a valid non-negative selling price.';
  for(const key of ['purchasePrice','mrp','lowStock']){
    if(form[key]!==undefined && String(form[key]).trim()!=='' && nonnegativeNumber(form[key])===null) return `Invalid ${key}.`;
  }
  if(inventory.some(i=>String(i.sku).trim().toLowerCase()===String(form.sku).trim().toLowerCase() && i.id!==editingId)) return 'This SKU already exists.';
  return null;
}

module.exports = { localDate, dateOrdinal, daysUntil, expiryStatus, nonnegativeNumber, stockThreshold, restockRecommendations, validateProduct };
