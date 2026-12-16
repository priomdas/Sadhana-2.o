import { cloud,json,registeredUser,sameOrigin } from '../../../cloud';
export async function POST(request) {
 if(!sameOrigin(request))return json({error:'Invalid origin.'},403);
 const client=await cloud();
 if(!client)return json({error:'Cloud connection requires configuration.'},503);
 const {data,error}=await client.auth.getUser();
 if(error||!registeredUser(data.user,request))return json({error:'Sign in to use connected features.'},401);
 const body=await request.json().catch(()=>null);
 if(typeof body?.action!=='string'||body.action.length>30||JSON.stringify(body.args||{}).length>10000)return json({error:'Invalid request.'},400);
 const inbox=['notifications','notification-read'].includes(body.action);
 const result=inbox
  ?await client.rpc('sadhana_inbox',{action:body.action,notification_id:body.args?.id??null})
  :body.action==='member-directory'
   ?await client.rpc('sadhana_member_directory',{search:body.args?.search??'',page_offset:body.args?.offset??0})
   :await client.rpc('sadhana_connected',{action:body.action,args:body.args||{}});
 if(result.error)return json({error:result.error.code==='42501'?'This action requires permission.':'The request could not be completed.'},result.error.code==='42501'?403:400);
 return json(result.data);
}
