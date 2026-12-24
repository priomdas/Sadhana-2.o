import {createClient} from '@supabase/supabase-js'
import {GoogleAuth} from 'google-auth-library'
import {timingSafeEqual} from 'node:crypto'
import {sendOne} from '../../../../push-send.mjs'
import {json} from '../../../../cloud'
export const runtime='nodejs'
export const maxDuration=60
export async function POST(request){
 const secret=process.env.CRON_SECRET
 const actual=Buffer.from(request.headers.get('authorization')||'')
 const expected=Buffer.from('Bearer '+secret)
 if(!secret||secret.length<32||actual.length!==expected.length||!timingSafeEqual(actual,expected))return json({error:'Unauthorized'},401)
 try{
  const credentials=JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON)
  if(credentials.type!=='service_account'||!credentials.project_id||!credentials.private_key||!credentials.client_email)throw Error()
  const auth=new GoogleAuth({credentials:{type:'service_account',private_key:credentials.private_key,client_email:credentials.client_email},scopes:['https://www.googleapis.com/auth/firebase.messaging']})
  const bearer=await auth.getAccessToken()
  if(!bearer)throw Error()
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
  async function run(action,args={}){
   const {data,error}=await db.rpc('sadhana_dispatch',{action,args})
   if(error)throw Error()
   return data
  }
  const jobs=await run('claim')
  const result={claimed:jobs.length,accepted:0,retry:0,failed:0,invalid:0,skipped:0}
  for(let i=0;i<jobs.length;i+=5)await Promise.all(jobs.slice(i,i+5).map(async lease=>{
   const job=await run('get',lease)
   if(!job){result.skipped++;return}
   const outcome=await sendOne(job,credentials.project_id,bearer)
   await run('finish',{...lease,outcome,...(outcome==='invalid'?{token:job.token}:{})})
   result[outcome]++
  }))
  return json(result)
 }catch{return json({error:'Dispatcher unavailable'},503)}
}
export const GET=POST
