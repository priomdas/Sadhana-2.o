import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { cloud, json, requestOrigin, sameOrigin } from '../../../cloud';
const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN==='true';
export async function GET() {
  const client=await cloud();
  if (!client) return json({configured:false,user:null});
  const {data,error}=await client.auth.getUser();
  if (error && ![400,401,403].includes(error.status)) return json({error:'Account service unavailable.'},503);
  return json({configured:true,googleEnabled,user:data.user?{id:data.user.id,email:data.user.email,name:data.user.user_metadata?.name}:null});
}
export async function POST(request) {
  if (!sameOrigin(request)) return json({error:'Invalid origin.'},403);
  const body=await request.json().catch(()=>null);
  if (!body || typeof body.action!=='string') return json({error:'Invalid request.'},400);
  const remember=['login','register','google'].includes(body.action)?body.remember!==false:undefined;
  const client=await cloud(remember);
  if (!client) return json({error:'Cloud accounts require a Supabase configuration.'},503);
  const email=typeof body.email==='string'?body.email.trim().slice(0,320):'';
  const password=typeof body.password==='string'?body.password:'';
  if (password.length>128 || (['register','reset'].includes(body.action) && password.length<8)) return json({error:'Choose a password with 8–128 characters.'},400);
  const origin=requestOrigin(request);
  let result;
  switch(body.action) {
    case 'register': result=await client.auth.signUp({email,password,options:{data:{name:String(body.name||'').trim().slice(0,100)},emailRedirectTo:origin+'/auth/callback?next=setup'}}); break;
    case 'login': result=await client.auth.signInWithPassword({email,password}); break;
    case 'forgot': result=await client.auth.resetPasswordForEmail(email,{redirectTo:origin+'/auth/callback?next=reset'}); break;
    case 'resend': {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({error:'Enter a valid email address.'},400);
      const {error}=await client.auth.resend({type:'signup',email,options:{emailRedirectTo:origin+'/auth/callback?next=setup'}});
      if (error?.status===429) return json({error:'Too many requests. Try again later.'},429);
      if (error&&(!error.status||error.status>=500)) return json({error:'Email service unavailable. Try again later.'},503);
      return json({ok:true});
    }
    case 'reset': result=await client.auth.updateUser({password}); break;
    case 'logout': result=await client.auth.signOut(); break;
    case 'google':
      if (!googleEnabled) return json({error:'Google Sign-In is unavailable.'},400);
      result=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:origin+'/auth/callback',skipBrowserRedirect:true}}); break;
    case 'delete': {
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return json({error:'Account deletion requires server configuration.'},503);
      const {data,error}=await client.auth.getUser();
      if (error || !data.user) return json({error:'Sign in first.'},401);
      const admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
      const deletion=await admin.auth.admin.deleteUser(data.user.id);
      if (deletion.error) return json({error:'Account deletion failed.'},500);
      await client.auth.signOut({scope:'local'});
      return json({ok:true});
    }
    default: return json({error:'Unknown action.'},400);
  }
  if (result.error) return json({error:body.action==='login'?'Sign-in failed. Check your email and password.':result.error.message},result.error.status===429?429:400);
  if (remember!==undefined&&!['forgot','reset'].includes(body.action)) {
    const jar=await cookies();
    jar.set('sadhana-remember',remember?'persistent':'session',{
      path:'/',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'&&!process.env.SADHANA_ALLOW_LOCAL_HTTP,
      ...(remember?{maxAge:31536000}:{}),
    });
  }
  return json({ok:true,authenticated:Boolean(result.data?.session),url:body.action==='google'?result.data?.url:undefined});
}
