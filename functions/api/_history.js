import {json} from './_shared.js';
import {noCache} from './_audience.js';
const iso=d=>d.toISOString().slice(0,10);
function firstDay(period,today) {
  if(period==='all')return '0001-01-01';
  const t=new Date(today);
  if(period==='6m'||period==='1y'){
    const day=t.getUTCDate(); t.setUTCDate(1);
    t.setUTCMonth(t.getUTCMonth()-(period==='6m'?6:12));
    t.setUTCDate(Math.min(day,new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate()));
  }else t.setUTCDate(t.getUTCDate()-Number(period)+1);
  return iso(t);
}
export async function historyReport(db,params,now=new Date()){
  const scope=params.get('scope')||'site',period=params.get('days')||'6m';
  if(!['7','30','90','6m','1y','all'].includes(period)||!['site','calculator'].includes(scope))return json({},400,noCache);
  const today=iso(now),since=firstDay(period,today);
  const range=' FROM web_history WHERE day BETWEEN ? AND ?';
  const bind=q=>db.prepare(q).bind(since,today);
  const [meta,rows,groups]=await db.batch([
    db.prepare('SELECT last_ok,last_attempt,issue,requested_start,accessible_start FROM web_history_sync WHERE slot=1'),
    bind(`SELECT day,from_sec,until_sec,json_extract(payload,'$.${scope}.views') AS views,
    json_extract(payload,'$.${scope}.visits') AS visits,json_extract(payload,'$.frames') AS frames`+range+' ORDER BY day'),
    bind(`SELECT section.key AS category,item.key AS label,SUM(item.value) AS n
      FROM web_history h,json_each(h.payload,'$.${scope}') section,json_each(section.value) item
      WHERE day BETWEEN ? AND ? AND section.type='object'
      GROUP BY section.key,item.key ORDER BY n DESC,item.key`)
  ]);
  const sync=meta.results[0]||{};
  const d={sync,visits:0,views:0,frames:0,countries:[],sources:[],pages:[],devices:[],browsers:[],systems:[],daily:[],missing:0};
  for(const {category,label,n} of groups.results)if(['countries','sources','devices','pages','browsers','systems'].includes(category)&&n>0)d[category].push({label,n});
  const byDay=new Map(rows.results.map(row=>[row.day,row]));
  if(byDay.size){
    const first=period==='all'?rows.results[0].day:since;
    for(let t=Date.parse(first);t<=Date.parse(today);t+=86400000){
      const day=iso(new Date(t)),v=byDay.get(day);
      if(v){
        d.visits+=v.visits;d.views+=v.views;d.frames+=v.frames;
        d.daily.push({day,views:v.views,visits:v.visits,partial:v.from_sec>t/1000||v.until_sec<t/1000+86400});
      }else{d.daily.push({day,views:null,visits:null});d.missing++}
    }
    d.start=rows.results[0].from_sec;
    d.end=rows.results.at(-1).until_sec;
  }
  return json(d,200,noCache);
}
