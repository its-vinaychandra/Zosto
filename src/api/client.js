const BASE=(process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/,'');
export const configured=Boolean(BASE && (/^https:\/\//i.test(BASE) || (__DEV__ && /^http:\/\//i.test(BASE))));
export async function request(path,{method='GET',token,body}={}){
  if(!configured)throw new Error('Configure EXPO_PUBLIC_API_URL. HTTPS is required for release builds.');
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(BASE+'/api'+path,{
      method,signal:controller.signal,headers:{Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
      ...(body!==undefined?{body:JSON.stringify(body)}:{})
    });
    if(response.status===204)return null;
    const data=await response.json().catch(()=>null);
    if(!response.ok){const error=new Error(data?.error || 'Request failed ('+response.status+').');error.status=response.status;throw error;}
    if(!data)throw new Error('Unexpected response from server.');
    return data;
  }catch(error){if(error.name==='AbortError')throw new Error('Request timed out. Refresh before retrying a write.');throw error;}
  finally{clearTimeout(timeout);}
}
