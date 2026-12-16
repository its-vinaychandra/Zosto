import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ScrollView,StyleSheet,Alert} from 'react-native';
import {configured,request} from '../api/client';
import {COLORS,formatINR} from '../theme/colors';
import LiveExpiryPanel from './LiveExpiryPanel';
const empty={name:'',sku:'',category:'',quantity:'',price:'',lowStock:'10'};
export default function LiveInventoryScreen(){
  const [token,setToken]=useState(null),[account,setAccount]=useState(null);
  const [register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[storeName,setStoreName]=useState('');
  const [items,setItems]=useState([]),[cursor,setCursor]=useState(null),[summary,setSummary]=useState(null),[suggestions,setSuggestions]=useState(null);
  const [expiry,setExpiry]=useState(null);
  const [form,setForm]=useState(empty),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  function clearSession(){setToken(null);setAccount(null);setItems([]);setCursor(null);setSummary(null);setSuggestions(null);setExpiry(null);setEditing(null);setForm(empty);setPassword('');}
  async function run(action){
    if(busy)return;
    setBusy(true);setError('');
    try{await action();}catch(e){if(e.status===401&&token)clearSession();setError(e.message || 'Request failed.');}finally{setBusy(false);}
  }
  async function refresh(t){
    const [page,totals,recs,batches]=await Promise.all([request('/products',{token:t}),request('/insights/summary',{token:t}),request('/insights/restock',{token:t}),request('/expiry',{token:t})]);
    setItems(page.items);setCursor(page.nextCursor);setSummary(totals);setSuggestions(recs);setExpiry(batches);
  }
  async function signIn(){
    const result=await request('/auth/'+(register?'register':'login'),{method:'POST',body:{email,password,...(register?{storeName}:{})}});
    setToken(result.token);setAccount(result.user);setPassword('');
    await refresh(result.token);
  }
  async function save(){
    if(!form.name.trim()||!form.sku.trim()||!form.quantity.trim()||!form.price.trim()||!form.lowStock.trim())throw new Error('Enter name, SKU, quantity, price and stock threshold.');
    const body={name:form.name,sku:form.sku,category:form.category,quantity:Number(form.quantity),price:Number(form.price),lowStock:Number(form.lowStock)};
    if(!Number.isSafeInteger(body.quantity)||body.quantity<0||!Number.isFinite(body.price)||body.price<0||!Number.isSafeInteger(body.lowStock)||body.lowStock<0)throw new Error('Use valid non-negative numbers; stock must be a whole number.');
    await request(editing?'/products/'+editing.id:'/products',{method:editing?'PUT':'POST',token,body:{...body,...(editing?{revision:editing.revision}:{})}});
    setForm(empty);setEditing(null);await refresh(token);
  }
  function edit(item){setEditing(item);setForm({name:item.name,sku:item.sku,category:item.category,quantity:String(item.quantity),price:String(item.price),lowStock:String(item.lowStock)});}
  function remove(item){Alert.alert('Delete product?',item.name,[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>run(async()=>{await request('/products/'+item.id,{method:'DELETE',token,body:{revision:item.revision}});if(editing?.id===item.id){setEditing(null);setForm(empty);}await refresh(token);})}]);}
  const button=(label,action)=> <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={action} style={[styles.button,busy&&{opacity:0.5}]}><Text style={styles.buttonText}>{label}</Text></TouchableOpacity>;
  const input=(label,value,onChangeText,extra={})=><View key={label}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChangeText} editable={!busy} {...extra}/></View>;
  return <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
    <Text style={styles.title}>Live Inventory</Text>
    <Text style={styles.sub}>Account-scoped inventory stored through the configured API. Separate from the sample-data demo.</Text>
    {!configured?<Text style={styles.error}>Backend not configured. Set EXPO_PUBLIC_API_URL and restart Expo. Use HTTPS outside local development.</Text>:null}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {configured&&!token&&<View style={styles.card}>
      <Text style={styles.heading}>{register?'Create store account':'Sign in to your store'}</Text>
      {register&&input('Store name',storeName,setStoreName)}
      {input('Email',email,setEmail,{autoCapitalize:'none',keyboardType:'email-address'})}
      {input('Password',password,setPassword,{secureTextEntry:true,autoCapitalize:'none'})}
      {button(register?'Register':'Sign in',()=>run(signIn))}
      {button(register?'Use existing account':'Create an account',()=>{setRegister(!register);setError('');})}
    </View>}
    {configured&&token&&<>
      <View style={styles.card}><Text style={styles.heading}>{account?.storeName}</Text>
        {summary&&<Text style={styles.sub}>{summary.products} products · {summary.units} units · {formatINR(summary.stockValue)} stock value · {summary.lowStock} low stock</Text>}
        {button('Refresh',()=>run(()=>refresh(token)))}
        {button('Sign out',()=>run(async()=>{try{await request('/auth/logout',{method:'POST',token});}finally{clearSession();}}))}
      </View>
      <View style={styles.card}><Text style={styles.heading}>{editing?'Edit product':'Add product'}</Text>
      {Object.keys(empty).map(key=>input(({name:'Product name',sku:'SKU',category:'Category',quantity:'Quantity',price:'Selling price',lowStock:'Low-stock threshold'})[key],form[key],value=>setForm(prev=>({...prev,[key]:value})),{keyboardType:['quantity','price','lowStock'].includes(key)?'numeric':'default'}))}
      {button(editing?'Save changes':'Add product',()=>run(save))}
      {editing&&button('Cancel edit',()=>{setEditing(null);setForm(empty);})}
      </View>
      <View style={styles.card}><Text style={styles.heading}>Products</Text>
      {items.length===0&&<Text style={styles.sub}>No products yet.</Text>}
      {items.map(item=><View key={item.id} style={styles.row}><Text style={styles.heading}>{item.name}</Text><Text style={styles.sub}>{item.sku} · {item.quantity} units · {formatINR(item.price)}</Text>{button('Edit',()=>edit(item))}{button('Delete',()=>remove(item))}</View>)}
      {cursor&&button('Load more',()=>run(async()=>{const page=await request('/products?after='+encodeURIComponent(cursor),{token});setItems(prev=>[...prev,...page.items.filter(item=>!prev.some(p=>p.id===item.id))]);setCursor(page.nextCursor);} ))}
      </View>
      <View style={styles.card}><Text style={styles.heading}>Restocking recommendations</Text><Text style={styles.sub}>Calculated from actual stock thresholds, not an AI forecast.</Text>
      {suggestions?.items.map(item=><Text key={item.id} style={styles.sub}>{item.name}: add {item.order} units ({item.reason})</Text>)}
      {suggestions?.items.length===0&&<Text style={styles.sub}>No products need restocking.</Text>}
      {suggestions?.truncated&&<Text style={styles.sub}>Showing the first 100 recommendations.</Text>}
      </View>
      <LiveExpiryPanel token={token} busy={busy} run={run} data={expiry} onRefresh={()=>refresh(token)}/>
    </>}
  </ScrollView>;
}
const styles=StyleSheet.create({
  page:{padding:16,gap:12,paddingBottom:40,backgroundColor:COLORS.surface},title:{fontSize:25,fontWeight:'800',color:COLORS.text},heading:{fontSize:17,fontWeight:'700',color:COLORS.text},sub:{fontSize:14,color:COLORS.textSecondary,lineHeight:21},error:{color:COLORS.danger,padding:12,backgroundColor:COLORS.dangerBg,borderRadius:8},card:{borderWidth:1,borderColor:COLORS.border,borderRadius:12,padding:14,gap:10},label:{fontSize:13,fontWeight:'600',color:COLORS.text,marginBottom:4},input:{borderWidth:1,borderColor:COLORS.border,borderRadius:8,padding:10,color:COLORS.text},button:{padding:11,backgroundColor:COLORS.primary,borderRadius:8,alignItems:'center'},buttonText:{fontWeight:'700',color:'#fff'},row:{borderBottomWidth:1,borderColor:COLORS.border,paddingVertical:10,gap:6}
});
