// Supabase Edge Function. Test-only: no customer data or destination from requests.
// Schedule every minute with Supabase Cron, using a private x-cron-secret.
// WA_TEST_START = simulated booking creation (ISO timestamp with timezone).
// WA_TEST_VISIT = simulated appointment (ISO timestamp with timezone).
// Optional WA_FAST_TEST=true uses +1, +3, +5 minutes after creation.
// Reuse the same start for retries. Change start for a new test.
const env = key => Deno.env.get(key)
const offsets = [2880,1440,30]
function due(start,visit,now,fast) {
  return offsets.flatMap((minutes,i)=>{
    const at = fast ? start+[1,3,5][i]*60000 : visit-minutes*60000
    return at>=start && at<visit && now>=at && now<Math.min(visit,at+120000)
      ? [{minutes,at}] : []
  })
}
function payload(to,minutes,visit,template) {
  const when = new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(visit)
  const label = minutes===30?'30 minutos':(minutes/60)+' horas'
  const data = {name:template||'hello_world',language:{code:template?'pt_BR':'en_US'}}
  // Optional approved template: two body parameters, interval and date/time.
  if(template)data.components=[{type:'body',parameters:[label,when].map(text=>({type:'text',text}))}]
  return {messaging_product:'whatsapp',to,type:'template',template:data}
}
Deno.serve(async req=>{
  const secret=env('WA_CRON_SECRET')
  if(req.method!=='POST'||!secret||secret.length<32||req.headers.get('x-cron-secret')!==secret)
    return new Response(null,{status:403})
  if(env('WA_TEST_CANCELLED')==='true')return Response.json({state:'cancelled'})
  const start=Date.parse(env('WA_TEST_START')),visit=Date.parse(env('WA_TEST_VISIT'))
  if(!(visit>start))return Response.json({error:'invalid dates'},{status:400})
  const jobs=due(start,visit,Date.now(),env('WA_FAST_TEST')==='true')
  if(env('WA_TEST_SEND')!=='true'||!jobs.length)return Response.json({state:'preview',jobs})
  const to=env('WA_TEST_TO')||'', id=env('WA_TEST_PHONE_ID')||'', v=env('WA_GRAPH_VERSION')||''
  const token=env('WA_TEST_TOKEN'),base=env('SUPABASE_URL'),key=env('SUPABASE_SERVICE_ROLE_KEY')
  if(!/^55[1-9]\d{9,10}$/.test(to)||!/^\d+$/.test(id)||!/^v\d+\.0$/.test(v)||!token||!base||!key)
    return Response.json({error:'missing test configuration'},{status:400})
  const db=base+'/rest/v1/barber_test_dispatch'
  const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'}
  const results=[]
  for(const job of jobs){
    const event_id=start+'-'+job.minutes
    const claim=await fetch(db,{method:'POST',headers,body:JSON.stringify({event_id})})
    if(claim.status===409){results.push('already claimed');continue}
    if(!claim.ok)return Response.json({error:'claim failed'},{status:503})
    // At most one attempt. Inspect ambiguous results before manual retry.
    let state='unknown'
    try{
      const res=await fetch('https://graph.facebook.com/'+v+'/'+id+'/messages',{
        method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify(payload(to,job.minutes,visit,env('WA_TEST_TEMPLATE'))),
        signal:AbortSignal.timeout(10000)})
      state=res.ok?'accepted':'rejected'
    }catch{}
    const updated=await fetch(db+'?event_id=eq.'+event_id,{method:'PATCH',headers,body:JSON.stringify({state})})
    results.push(updated.ok?state:'check log')
  }
  return Response.json({results})
})