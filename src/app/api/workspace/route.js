import { cloud, json, registeredUser, sameOrigin } from '../../../cloud';
async function authorized(request) {
  const client=await cloud();
  if (!client) return {error:json({error:'Cloud storage is unavailable.'},503)};
  const {data,error}=await client.auth.getUser();
  const user=registeredUser(data.user,request);
  if (error || !user) return {error:json({error:'Sign in to synchronize.'},401)};
  return {client,user};
}
export async function GET(request) {
  const {client,user,error}=await authorized(request);
  if (error) return error;
  const documents=[];
  let after='';
  for (;;) {
    const {data,error:failure}=await client.from('sadhana_documents')
      .select('key,value,revision').eq('user_id',user.id).gt('key',after).order('key').limit(500);
    if (failure) return json({error:'Workspace could not be loaded.'},503);
    documents.push(...data);
    if (data.length<500) return json({documents});
    after=data.at(-1).key;
  }
}
export async function POST(request) {
  if (!sameOrigin(request)) return json({error:'Invalid origin.'},403);
  const {client,error}=await authorized(request);
  if (error) return error;
  const raw=await request.text();
  if (raw.length>400000) return json({error:'Entry is too large.'},413);
  const body=(()=>{try{return JSON.parse(raw);}catch{return null;}})();
  if (!body || typeof body.key!=='string' || !/^[a-z][a-z0-9-]{0,24}:[a-zA-Z0-9_-]{1,80}$/.test(body.key) ||
      !Number.isSafeInteger(body.revision) || body.revision<0 ||
      !(body.value===null || (body.value && typeof body.value==='object' && !Array.isArray(body.value)))) return json({error:'Invalid workspace entry.'},400);
  const {data,error:failure}=await client.rpc('save_sadhana_document',{entry_key:body.key,entry_value:body.value===null?{deleted:true}:body.value,base_revision:body.revision});
  if (failure) return json({error:'Entry could not be synchronized.'},503);
  const result={...data,value:data.value?.deleted?null:data.value};
  return json(result,data.conflict?409:200);
}
