import {historyReport} from './_history.js';
import {json} from './_shared.js';
import {day, ownerRequest, noCache} from './_audience.js';
export async function onRequestGet(ctx) {
  if (!await ownerRequest(ctx)) return json({},403,{...noCache,'X-Sow-History':'1'});
  const params=new URL(ctx.request.url).searchParams;
  if(params.get('view')==='history')return historyReport(ctx.env.DB,params);
  const days=Number(params.get('days')||30);
  const scope=params.get('scope')||'site';
  if (![7,30,90].includes(days)||!['site','calculator'].includes(scope)) return json({},400,noCache);
  const now=Date.now(), since=day(days-1,now);
  const predicate=scope==='site'?'1':'(calculator+"cast"+calendar+palaces+elements)>0';
  const db=ctx.env.DB;
  const base=' FROM audience_day WHERE day BETWEEN ? AND ? AND '+predicate;
  const bind=q=>db.prepare(q).bind(since,day(0,now));
  const [,summary,byDay,countries,sources]=await db.batch([
    db.prepare('DELETE FROM audience_day WHERE day < ?').bind(day(89,now)),
    bind(`SELECT COUNT(*) visitors, COUNT(CASE WHEN active>1 THEN 1 END) returningCount,
       COUNT(CASE WHEN opens>0 THEN 1 END) opened, COUNT(CASE WHEN casts>0 THEN 1 END) calculated,
       COALESCE(SUM(casts),0) charts, COALESCE(SUM(cal),0) calendar, COALESCE(SUM(pal),0) palaces, COALESCE(SUM(el),0) elements
       FROM (SELECT browser,COUNT(*) active, SUM(calculator) opens, SUM("cast") casts, MAX(calendar>0) cal,
         MAX(palaces>0) pal,MAX(elements>0) el`+base+' GROUP BY browser)'),
    bind('SELECT day, COUNT(*) visitors, SUM("cast">0) calculated'+base+' GROUP BY day ORDER BY day'),
    ...['country','source'].map(key=>bind('SELECT label,COUNT(*) n FROM (SELECT '+key+' label, ROW_NUMBER() OVER(PARTITION BY browser ORDER BY day) pos'+base+') WHERE pos=1 GROUP BY label ORDER BY n DESC,label'))
  ]);
  const daily=Array.from({length:days},(_,i)=>{
    const d=day(days-1-i,now);
    return byDay.results.find(row=>row.day===d)||{day:d,visitors:0,calculated:0};
  });
  return json({...summary.results[0],daily,countries:countries.results,sources:sources.results},200,noCache);
}
