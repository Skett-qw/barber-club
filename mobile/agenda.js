export const services=['Corte masculino - R$ 45','Corte + Barba - R$ 75','Barba completa - R$ 35','Acabamento - R$ 20']
export const team=['Gabriel Martins','Lucas Ferreira','Rafael Costa']
export function clock(ms=Date.now()){
 return new Date(ms-10800000).toISOString().slice(0,16)
}
export function slots(day,rows,now=clock()){
 const busy=new Set(rows.map(r=>r.appointment_time.slice(0,5)))
 return Array.from({length:53},(_,i)=>new Date((480+15*i)*60000).toISOString().slice(11,16))
 .filter(h=>day+'T'+h>now&&!busy.has(h))
}
export async function rpc(name,args){
 const ctrl=new AbortController()
 const timer=setTimeout(()=>ctrl.abort(),15000)
 try{
 const res=await fetch('https://dfveexkfbiuvvimxkszk.supabase.co/rest/v1/rpc/'+name,{
 method:'POST',signal:ctrl.signal,headers:{apikey:'sb_publishable_1VpOqJXqsvrwBqgv6rH8aA_qJ2mY35r','Content-Type':'application/json'},body:JSON.stringify(args)})
 const raw=await res.text()
 if(!res.ok)throw Error(/já foi reservado|23505/i.test(raw)?'busy':'failed')
 const data=raw?JSON.parse(raw):null
 if(data===false||data?.success===false)throw Error('failed')
 return data
 }finally{clearTimeout(timer)}
}