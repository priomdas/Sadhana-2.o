import {cloud,json,registeredUser,sameOrigin} from '../../../cloud';

const actions=new Set(['state','status','register','ingest','enable','sync','options','erase','disconnect','revoke','preview','grant','days']);
export async function POST(request){
 if(!sameOrigin(request)||!request.headers.get('x-sadhana-account'))return json({error:'Forbidden'},403);
 if(Number(request.headers.get('content-length'))>98304)return json({error:'Invalid request'},413);
 const client=await cloud();
 if(!client)return json({error:'Unavailable'},503);
 const {data,error}=await client.auth.getUser();
 if(error||!registeredUser(data.user,request))return json({error:'Forbidden'},403);
 const body=await request.json().catch(()=>null);
 if(!actions.has(body?.action)||JSON.stringify(body).length>98304)return json({error:'Invalid request'},400);
 const result=await client.rpc('sadhana_digital',{action:body.action,args:body.args||{}});
 return result.error?json({error:'Unavailable'},result.error.code==='42501'?403:400):json(result.data);
}
