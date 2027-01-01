import {ownerRequest,noCache} from './api/_audience.js';
import {page} from './_audience-page.js';
export async function onRequest(ctx){
  if (!await ownerRequest(ctx)) return new Response(null,{status:403,headers:noCache});
  return new Response(page,{headers:{...noCache,'Content-Type':'text/html; charset=utf-8',
    'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
    'Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}
