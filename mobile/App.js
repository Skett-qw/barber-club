import React,{createElement as el,useEffect,useRef,useState} from 'react'
import {View,Text,ScrollView,Pressable,TextInput,ImageBackground,StatusBar,Linking,Alert} from 'react-native'
import Storage from '@react-native-async-storage/async-storage'
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context'
import {clock,slots,rpc,team,services} from './agenda'

const gold='#E6BE78', ink='#101110', muted='#ACA99F'
const row={flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'}
const card={backgroundColor:'#1C1E1D',borderRadius:15,padding:17,gap:9}
const text=(value,size=16,color='#FAF6EC',weight='500')=>el(Text,{style:{color,fontSize:size,fontWeight:weight}},value)
function button(label,press,active=false,disabled=false){
 return el(Pressable,{key:label,onPress:press,disabled,accessibilityRole:'button',accessibilityState:{disabled,selected:active},
 style:({pressed})=>({padding:14,borderRadius:12,alignItems:'center',backgroundColor:active?gold:'#222423',opacity:disabled?.45:pressed?.7:1})},text(label,15,active?ink:'#EEEAE1','700'))
}
const title=v=>text(v,28,'#FFF9EB','800')
const date=d=>d.split('-').reverse().join('/')
const input=(placeholder,value,onChangeText,phone=false)=>el(TextInput,{placeholder,accessibilityLabel:placeholder,value,onChangeText,keyboardType:phone?'phone-pad':'default',maxLength:phone?18:70,placeholderTextColor:muted,style:{...card,color:'white',fontSize:17}})
export default function App(){
 return el(SafeAreaProvider,null,el(SafeAreaView,{style:{flex:1,backgroundColor:ink}},el(StatusBar,{barStyle:'light-content'}),el(Club)))
}
function dayLabel(day,index){
 const weekday=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][new Date(day+'T12:00:00Z').getUTCDay()]
 return (index===0?'Hoje':index===1?'Amanhã':weekday)+' · '+date(day).slice(0,5)
}
function periods(hours){
 return [['Manhã','08:00','12:00'],['Tarde','12:00','18:00'],['Noite','18:00','21:01']]
 .map(([name,start,end])=>[name,hours.filter(h=>h>=start&&h<end)])
 .filter(([,times])=>times.length)
}
function Club(){
 const [page,go]=useState(0),[service,pick]=useState(''),[barber,choose]=useState('')
 const [day,setDay]=useState(clock().slice(0,10)),[hour,time]=useState(''),[hours,list]=useState(null)
 const [name,setName]=useState(''),[phone,setPhone]=useState(''),[history,save]=useState([])
 const [ready,init]=useState(false),[loading,lock]=useState(false),[revision,reload]=useState(0)
 const guard=useRef(false)
 useEffect(()=>{Storage.getItem('club-v1').then(raw=>{
 if(raw){const p=JSON.parse(raw);setName(p.name);setPhone(p.phone);save(p.history)}
 }).catch(()=>Alert.alert('Perfil local indisponível')).finally(()=>init(true))},[])
 useEffect(()=>{
 if(page!==2)return
 let live=true
 list(null);time('')
 rpc('get_booked_times',{p_barber:barber,p_date:day}).then(rows=>{
 if(live)list(slots(day,rows))
 }).catch(()=>{if(live)list(false)})
 return ()=>{live=false}
 },[page,day,barber,revision])
 async function persist(items,n=name,p=phone){
 save(items)
 try{await Storage.setItem('club-v1',JSON.stringify({name:n,phone:p,history:items}))}
 catch{Alert.alert('Não foi possível salvar neste aparelho.')}
 }
 const digits=phone.replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'')
 const valid=name.trim().length>=2&&/^[1-9]\d{9,10}$/.test(digits)
 async function confirm(){
 if(guard.current||!valid||!hour)return
 guard.current=true;lock(true)
 try{
 const params={p_barber:barber,p_date:day}
 const rows=await rpc('get_booked_times',params)
 if(!slots(day,rows).includes(hour))throw Error('busy')
 await rpc('create_booking',{...params,p_customer_name:name.trim(),p_phone:digits,p_service:service,p_time:hour})
 await persist([{barber,service,day,hour},...history].slice(0,30))
 go(4)
 }catch(e){
 go(2)
 Alert.alert(e.message==='busy'?'Escolha outro horário':'Confirmação indisponível',e.message==='busy'?'Este horário não está mais disponível.':'Confira com a barbearia antes de tentar novamente.')
 }finally{lock(false);guard.current=false}
 }
 const summary=({barber,service,day,hour},i=0)=>el(View,{style:card,key:i},text(date(day)+'  ·  '+hour,20,gold,'800'),text(service),text(barber,15,muted))
 const days=Array.from({length:14},(_,i)=>clock(Date.now()+86400000*i).slice(0,10))
 const home=()=>go(0)
 function repeat(item){
   pick(services.includes(item.service)?item.service:'')
   choose(team.includes(item.barber)?item.barber:'')
   setDay(days[0]);time('');list(null);go(1)
 }
 function selectDay(d){
   if(day===d)return
   list(null);time('');setDay(d)
 }
 const currentHours=Array.isArray(hours)?hours.filter(h=>day+'T'+h>clock()):[]
 const dayIndex=days.indexOf(day)
 const nextDay=days[dayIndex+1]
 let body
 if(page===6)return el(Admin,{home})
 if(!page)body=[
 el(ImageBackground,{
   source:require('./assets/barber-cover.png'),resizeMode:'cover',
   style:{width:'100%',aspectRatio:1,minHeight:280,backgroundColor:'#191510',borderRadius:21,overflow:'hidden',justifyContent:'flex-end'},
   imageStyle:{borderRadius:21}},
   el(View,{style:{paddingHorizontal:20,paddingBottom:20,gap:7}},
     el(Text,{style:{color:'#FFF9ED',fontWeight:'800',fontSize:30,letterSpacing:-1,lineHeight:32,textShadowColor:'#000',textShadowRadius:5,textShadowOffset:{width:0,height:1}}},'Seu horário.\nSeu estilo.'),
     el(Text,{style:{color:gold,fontWeight:'700',fontSize:12,letterSpacing:1.3}},'GOIÂNIA   ·   08H ÀS 21H'))),
 button('Agendar horário  →',()=>{pick('');choose('');setDay(days[0]);go(1)},true,!ready),
 button('Minhas reservas',()=>go(5),false,!ready),
 text('SERVIÇOS',13,gold,'800'),
 ...services.map(s=>button(s,()=>{pick(s);choose('');setDay(days[0]);go(1)},false,!ready)),
 button('Área do barbeiro',()=>go(6))]
 if(page===1)body=[title('Escolha o serviço'),...services.map(s=>button(s,()=>pick(s),s===service)),title('Profissional'),...team.map(b=>button(b,()=>choose(b),barber===b)),button('Ver horários →',()=>{list(null);go(2)},true,!service||!barber)]
 if(page===2)body=[title('Dia e horário'),text(barber+'  ·  '+service,15,gold),
 el(ScrollView,{horizontal:true,contentContainerStyle:{gap:8}},...days.map((d,i)=>button(dayLabel(d,i),()=>selectDay(d),day===d))),
 text(date(day)+'  ·  Horário de Brasília',14,muted),
 hours===null?text('Consultando agenda…'):hours===false?text('Não foi possível consultar a agenda.'):currentHours.length?el(View,{style:{gap:20}},...periods(currentHours).map(([part,times])=>
 el(View,{key:part,style:{gap:10}},
 text(part+'  ·  '+times.length+(times.length===1?' horário':' horários'),16,gold,'700'),
 el(View,{style:row},...times.map(h=>button(h,()=>{
 if(day+'T'+h<=clock()){reload(x=>x+1);return}
 time(h);go(3)
 })))))):el(View,{style:card},text('Sem horários livres neste dia.'),nextDay?button('Ver '+date(nextDay).slice(0,5)+' →',()=>selectDay(nextDay),true):null),
 button('Atualizar horários',()=>reload(x=>x+1))]
 if(page===3)body=[title('Confira a reserva'),summary({barber,service,day,hour}),el(View,{pointerEvents:loading?'none':'auto',style:{gap:12}},input('Nome completo',name,setName),input('WhatsApp com DDD',phone,setPhone,true)),
 text('Ao confirmar, seus dados serão enviados à barbearia. Seu perfil e o comprovante ficarão salvos neste aparelho.',14,muted),
 button(loading?'Confirmando…':'Confirmar agendamento',confirm,true,loading||!valid)]
 if(page===4)body=[text('✓',56,gold),title('Horário confirmado!'),summary({barber,service,day,hour}),button('Voltar ao início',home,true)]
 if(page===5)body=[title('Minhas reservas'),text('Comprovantes deste aparelho. Cancelamentos posteriores não aparecem aqui.',15,muted),...(history.length?history.map((item,i)=>el(View,{key:i,style:{gap:6}},summary(item),button('Agendar novamente →',()=>repeat(item)))):[text('Nenhuma reserva salva.')]),
 button('Apagar dados locais',()=>Alert.alert('Limpar perfil e comprovantes?','As reservas na barbearia serão mantidas.',[{text:'Voltar'},{text:'Apagar',onPress:()=>{setName('');setPhone('');persist([],'','')}}]))]
 return el(ScrollView,{key:page,keyboardShouldPersistTaps:'handled',contentContainerStyle:{padding:20,gap:14,paddingBottom:48,maxWidth:620,width:'100%',alignSelf:'center'}},
 el(View,{style:{...row,justifyContent:'space-between'}},text('BARBER  /  CLUB',19,gold,'900'),page>0&&page!==4?button('← Voltar',()=>go(page===5?0:page-1),false,loading):null),
 ...body)
}
function Admin({home}){
 const [email,E]=useState(''),[password,P]=useState(''),[token,T]=useState('')
 const [items,I]=useState([]),[day,D]=useState(clock().slice(0,10)),[filter,F]=useState('')
 const [busy,B]=useState(false),running=useRef(false)
 async function request(path,key,method='GET',data){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
 try{
 const headers={apikey:'sb_publishable_1VpOqJXqsvrwBqgv6rH8aA_qJ2mY35r','Content-Type':'application/json'}
 if(key)headers.Authorization='Bearer '+key
 if(method==='PATCH')headers.Prefer='return=representation'
 const res=await fetch('https://dfveexkfbiuvvimxkszk.supabase.co/'+path,{headers,method,body:JSON.stringify(data),signal:controller.signal})
 if(!res.ok)throw Error()
 return res.status===204?null:res.json()
 }finally{clearTimeout(timer)}
 }
 async function run(fn){
 if(running.current)return
 running.current=true;B(true)
 try{await fn()}catch{Alert.alert('Não foi possível concluir','Confira a conexão e o acesso de administrador. Se a sessão expirou, entre novamente.')}
 finally{running.current=false;B(false)}
 }
 async function load(key,d){
 const result=await request('rest/v1/bookings?select=id,customer_name,phone,service,barber,appointment_time,status&appointment_date=eq.'+d+'&order=appointment_time.asc',key)
 I(result);D(d)
 }
 async function login(){
 const auth=await request('auth/v1/token?grant_type=password',null,'POST',{email:email.trim(),password})
 P('')
 const allowed=await request('rest/v1/admin_users?select=user_id&user_id=eq.'+encodeURIComponent(auth.user.id),auth.access_token)
 if(!allowed.some(a=>a.user_id===auth.user.id))throw Error()
 await load(auth.access_token,day)
 T(auth.access_token)
 }
 function change(item,status){
 Alert.alert(status==='completed'?'Concluir atendimento?':'Cancelar reserva?',item.customer_name+' · '+date(day)+' · '+item.appointment_time.slice(0,5),[
 {text:'Voltar'},{text:'Confirmar',onPress:()=>run(async()=>{
 const result=await request('rest/v1/bookings?id=eq.'+encodeURIComponent(item.id)+'&status=eq.confirmed&select=id,status',token,'PATCH',{status})
 await load(token,day)
 if(!result.length)Alert.alert('Reserva já alterada ou sem permissão.')
 })}])
 }
 const shift=n=>run(()=>load(token,new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10)))
 const visible=items.filter(i=>!filter||filter===i.barber)
 return el(ScrollView,{keyboardShouldPersistTaps:'handled',contentContainerStyle:{padding:20,gap:14,paddingBottom:55}},
 button(token?'Sair da conta':'← Voltar',()=>{if(token)request('auth/v1/logout?scope=local',token,'POST').catch(()=>{});T('');I([]);home()},false,busy),
 title('Agenda da equipe'),busy?text('Aguarde…',14,gold):null,
 !token?el(View,{style:{gap:14}},input('E-mail',email,E),el(TextInput,{secureTextEntry:true,value:password,onChangeText:P,placeholder:'Senha',placeholderTextColor:muted,autoCapitalize:'none',style:{...card,color:'white'}}),button('Entrar',()=>run(login),true,busy||!email.trim()||!password)):
 el(View,{style:{gap:14}},text(date(day),21,gold),el(View,{style:row},button('Anterior',()=>shift(-1),false,busy),button('Atualizar',()=>shift(0),false,busy),button('Próximo',()=>shift(1),false,busy)),
 el(View,{style:row},...['',...team].map(b=>button(b||'Todos',()=>F(b),filter===b,busy))),
 text(visible.length+' registros · '+visible.filter(i=>i.status==='completed').length+' concluídos'),
 ...visible.map(i=>el(View,{style:card,key:i.id},text(i.appointment_time.slice(0,5)+' · '+i.customer_name,18,gold,'700'),text(i.phone),text(i.service),text(i.barber),text(({confirmed:'Confirmado',cancelled:'Cancelado',completed:'Concluído'})[i.status]||i.status,14,muted),
 i.status==='confirmed'?el(View,{style:row},button('Concluir',()=>change(i,'completed'),true,busy),button('Cancelar',()=>change(i,'cancelled'),false,busy)):null))))
}
