import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

export const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const json = (data, status=200) => NextResponse.json(data, { status, headers:{'Cache-Control':'no-store'} });
export function registeredUser(user,request) {
  const expected=request?.headers.get('x-sadhana-account');
  return user?.id && !user.is_anonymous && (!expected||expected===user.id)?user:null;
}
export function requestOrigin(request) {
  if (process.env.SADHANA_ORIGIN) return new URL(process.env.SADHANA_ORIGIN).origin;
  const requestUrl=new URL(request.url);
  const host=request.headers.get('host');
  return host?new URL(requestUrl.protocol+'//'+host).origin:requestUrl.origin;
}
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return origin===requestOrigin(request);
}
export async function cloud(remember) {
  if (!configured) return null;
  const jar = await cookies();
  const persistent=remember??jar.get('sadhana-remember')?.value!=='session';
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies:{
      getAll:()=>jar.getAll(),
      setAll:(values)=>values.forEach(({name,value,options})=>{
        const settings={...options,httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production' && !process.env.SADHANA_ALLOW_LOCAL_HTTP};
        if (!persistent && value) { delete settings.maxAge; delete settings.expires; }
        jar.set(name,value,settings);
      }),
    },
  });
}
