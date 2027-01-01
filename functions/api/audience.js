import {rejectCrossSite,sha256hex,getSessionCustomer} from './_shared.js';
import {day, audienceConfig, noCache} from './_audience.js';
const metrics = ['site','calculator','cast','calendar','palaces','elements'];
const sources = ['direct','internal','google','telegram','facebook','instagram','youtube','yandex','other'];
const response = status => new Response(null,{status,headers:noCache});
export async function onRequestPost(ctx){
  const {env,request:r}=ctx;
  const denied=rejectCrossSite(r);
  if (denied) return denied;
  if (r.headers.get('Sec-Fetch-Site') && r.headers.get('Sec-Fetch-Site') !== 'same-origin' ||
      new URL(r.url).hostname!=='secretsofwisdom.org' ||
      r.headers.get('Sec-GPC')==='1' || r.headers.get('DNT')==='1' ||
      /bot|crawler|spider|headless|preview|lighthouse/i.test(r.headers.get('User-Agent')||'') ||
      r.cf?.botManagement?.verifiedBot) return response(204);
  if (Number(r.headers.get('content-length'))>256) return response(413);
  const raw=await r.text();
  if (raw.length>256) return response(413);
  let body;
  try {body=JSON.parse(raw)} catch {return response(400)}
  if (!body || Object.keys(body).sort().join(',')!=='event,id,source' ||
      typeof body.id!=='string' || !/^[a-f0-9]{32}$/.test(body.id) ||
      !metrics.includes(body.event) || !sources.includes(body.source)) return response(400);
  const config=await audienceConfig(ctx);
  if (config?.enabled!==1) return response(204);
  const customer=await getSessionCustomer(env,r);
  if (customer && customer.id===config.customer_id) return response(204);
  const country=/^[A-Z]{2}$/.test(r.cf?.country||'') && r.cf.country!=='XX' ? r.cf.country:'ZZ';
  const id=await sha256hex(body.id);
  const now=Date.now();
  // The column name is exclusively from the fixed list above.
  const column=body.event;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM audience_day WHERE day < ?').bind(day(89,now)),
    env.DB.prepare(`INSERT INTO audience_day(day,browser,country,source,"${column}") VALUES(?,?,?,?,1)
      ON CONFLICT(day,browser) DO UPDATE SET "${column}"="${column}"+1
      WHERE "${column}" < ${column==='cast'?250:1}`)
      .bind(day(0,now),id,country,body.source)
  ]);
  return response(204);
}
