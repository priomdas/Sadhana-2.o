import { NextResponse } from 'next/server';
import { cloud,requestOrigin } from '../../../cloud';
export async function GET(request) {
  const url=new URL(request.url);
  const client=await cloud();
  const code=url.searchParams.get('code');
  const token_hash=url.searchParams.get('token_hash');
  const type=url.searchParams.get('type');
  const reset=url.searchParams.get('next')==='reset' || type==='recovery';
  const setup=url.searchParams.get('next')==='setup' || type==='email';
  const result=client && (code?await client.auth.exchangeCodeForSession(code):
    token_hash && ['email','recovery'].includes(type)?await client.auth.verifyOtp({token_hash,type}):null);
  const target=result && !result.error?(reset?'/#reset':setup?'/#onboarding':'/'):'/#verification';
  const response=NextResponse.redirect(new URL(target,requestOrigin(request)));
  response.headers.set('Cache-Control','no-store');
  return response;
}
