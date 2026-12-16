import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,Alert} from 'react-native';
import {request} from '../api/client';
import {COLORS} from '../theme/colors';

const empty={name:'',batch:'',expiryDate:'',quantity:''};
export default function LiveExpiryPanel({token,run,busy,data,onRefresh}){
  const [form,setForm]=useState(empty);
  const [more,setMore]=useState(null);
  const page=data;
  const extra=more?.base===page?more.items:[];
  const cursor=more?.base===page?more.cursor:page?.nextCursor;
  const items=[...(page?.items||[]),...extra];
  const button=(label,onPress)=><TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onPress} style={[styles.button,busy&&{opacity:0.5}]}><Text style={styles.buttonText}>{label}</Text></TouchableOpacity>;
  async function save(){
    if(!form.name.trim()||!form.batch.trim()||!form.expiryDate.trim()||!form.quantity.trim())throw new Error('Complete all batch fields.');
    const quantity=Number(form.quantity);
    if(!Number.isSafeInteger(quantity)||quantity<1)throw new Error('Quantity must be a positive whole number.');
    await request('/expiry',{method:'POST',token,body:{...form,quantity}});
    setForm(empty);setMore(null);await onRefresh();
  }
  function close(item){
    Alert.alert('Close this expiry batch?','This stops alerts for the batch. It does not change product inventory.',[{text:'Cancel',style:'cancel'},{text:'Close batch',onPress:()=>run(async()=>{
      await request('/expiry/'+item.id+'/close',{method:'PATCH',token,body:{revision:item.revision}});
      setMore(null);await onRefresh();
    })}]);
  }
  return <View style={styles.card}>
    <Text style={styles.heading}>Live expiry tracking</Text>
    <Text style={styles.sub}>Track batches independently of product stock. Dates are evaluated by the API using UTC.</Text>
    {page&&<Text style={styles.sub}>{page.summary.active} active · {page.summary.expired} expired · {page.summary.soon} due within 7 days · as of {page.asOf}</Text>}
    {Object.keys(empty).map(key=>{
      const label=({name:'Product name',batch:'Batch code',expiryDate:'Expiry (YYYY-MM-DD)',quantity:'Batch quantity'})[key];
      return <View key={key}><Text style={styles.sub}>{label}</Text><TextInput accessibilityLabel={label} style={styles.input} value={form[key]} editable={!busy} onChangeText={v=>setForm(prev=>({...prev,[key]:v}))} keyboardType={key==='quantity'?'numeric':'default'}/></View>;
    })}
    {button('Add batch',()=>run(save))}
    {items.length===0&&<Text style={styles.sub}>No expiry batches to display.</Text>}
    {items.map(item=><View key={item.id} style={styles.row}><Text style={styles.heading}>{item.name} · {item.batch}</Text><Text style={styles.sub}>{item.quantity} units · {item.expiryDate} · {item.status}</Text>{!item.closed&&button('Close batch',()=>close(item))}</View>)}
    {cursor&&button('Load more batches',()=>run(async()=>{
      const next=await request('/expiry?after='+encodeURIComponent(cursor),{token});
      setMore({base:page,items:[...extra,...next.items.filter(item=>!items.some(existing=>existing.id===item.id))],cursor:next.nextCursor});
    }))}
  </View>;
}
const styles=StyleSheet.create({card:{borderWidth:1,borderColor:COLORS.border,borderRadius:12,padding:14,gap:10},heading:{fontSize:17,fontWeight:'700',color:COLORS.text},sub:{fontSize:14,color:COLORS.textSecondary,lineHeight:21},input:{borderWidth:1,borderColor:COLORS.border,borderRadius:8,padding:10,color:COLORS.text},button:{padding:11,backgroundColor:COLORS.primary,borderRadius:8,alignItems:'center'},buttonText:{fontWeight:'700',color:'#fff'},row:{borderBottomWidth:1,borderColor:COLORS.border,paddingVertical:10,gap:6}});
