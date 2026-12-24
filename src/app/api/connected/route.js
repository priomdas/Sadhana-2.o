import { cloud,json,registeredUser,sameOrigin } from '../../../cloud';

async function mentorView(client) {
 const view=await client.rpc('sadhana_mentor_view');
 if(!['PGRST202','42883'].includes(view.error?.code))return view;

 // Older deployments identify outgoing links by display name in the workspace view.
 const legacy=await client.rpc('sadhana_connected',{action:'view'});
 if(legacy.error)return legacy;
 const linkedNames=new Set(legacy.data.links.filter(link=>link.mine).map(link=>link.name));
 return {...legacy,data:{...legacy.data,mentors:legacy.data.mentors.filter(mentor=>!linkedNames.has(mentor.name))}};
}

export async function POST(request) {
 if(!sameOrigin(request))return json({error:'Invalid origin.'},403);
 const client=await cloud();
 if(!client)return json({error:'Cloud connection requires configuration.'},503);
 const {data,error}=await client.auth.getUser();
 if(error||!registeredUser(data.user,request))return json({error:'Sign in to use connected features.'},401);
 const body=await request.json().catch(()=>null);
 if(typeof body?.action!=='string'||body.action.length>30||JSON.stringify(body.args||{}).length>10000)return json({error:'Invalid request.'},400);
 if(body.args?.smart!==undefined){
  const {smart,span,end,id,includeDigital}=body.args;
  if(!['admin-practice-report','mentor-practice-report'].includes(body.action)||smart!==true||
     !Number.isInteger(span)||span<1||span>366||typeof end!=='string'||!/^\d{4}-\d\d-\d\d$/.test(end)||
     !Number.isFinite(Date.parse(end))||new Date(end).toISOString().slice(0,10)!==end||
     typeof id!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)||
     (includeDigital!==undefined&&typeof includeDigital!=='boolean'))return json({error:'Invalid report.'},400);
 }
 const inbox=['notifications','notification-read','notification-all','notification-archive'].includes(body.action);
 const result=inbox
  ?await client.rpc('sadhana_inbox',{action:body.action,notification_id:body.args?.id??null})
  :body.action==='member-directory'
   ?await client.rpc('sadhana_member_directory',{search:body.args?.search??'',page_offset:body.args?.offset??0})
   :body.action==='mentor-view'
    ?await mentorView(client)
    :await client.rpc('sadhana_connected',{action:body.action,args:body.args||{}});
 if(result.error)return json({error:result.error.code==='42501'?'This action requires permission.':'The request could not be completed.'},result.error.code==='42501'?403:400);
 if((!body.args?.smart||body.args?.includeDigital===true)&&['mentor-practice-report','admin-practice-report'].includes(body.action)&&result.data?.from&&result.data.to){
  const {data:shared,error:denied}=await client.rpc('sadhana_digital',{action:'report',args:{
   id:body.args?.id,kind:body.action.startsWith('mentor')?'mentor':'admin',from:result.data.from,to:result.data.to
  }});
  if(!denied&&shared)return json({...result.data,digital:shared});
 }
 return json(result.data);
}
