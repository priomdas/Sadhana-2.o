import {cloud,json,registeredUser,sameOrigin} from '../../../cloud'

export async function POST(request){
 if(!sameOrigin(request))return json({error:'Forbidden'},403)
 const client=await cloud()
 if(!client)return json({error:'Unavailable'},503)
 const {data,error}=await client.auth.getUser()
 if(error||!registeredUser(data.user,request)||!request.headers.get('x-sadhana-account'))return json({error:'Unauthorized'},401)
 const body=await request.json().catch(()=>null)
 if(!['register','remove','preview','announce'].includes(body?.action)||JSON.stringify(body).length>8500)return json({error:'Invalid request'},400)
 const {action,...args}=body
 const result=await client.rpc('sadhana_push',{action,args})
 if(result.error)return json({error:'Unavailable'},result.error.code==='42501'?403:400)
 return json(result.data)
}
