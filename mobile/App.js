import React,{createElement as el,useEffect,useRef,useState} from 'react'
import {View,Text,ScrollView,Pressable,TextInput,ImageBackground,StatusBar,Image,Platform,Animated,Alert} from 'react-native'
import {Feather} from '@expo/vector-icons'
import Storage from '@react-native-async-storage/async-storage'
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context'
import {clock,slots,rpc,team,services} from './agenda'

const gold='#E6BE78', ink='#0E0E0D', muted='#ACA99F'
const row={flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'}
const card={backgroundColor:'#1C1B19',borderRadius:15,padding:17,gap:9}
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
 return [['Manhã','08:00','12:00'],['Tarde','12:00','18:00'],['Noite','18:00','20:01']]
 .map(([name,start,end])=>[name,hours.filter(h=>h>=start&&h<end)])
 .filter(([,times])=>times.length)
}
const cover=require('./assets/barber-cover.png')
const pic=(id,w=320)=>({uri:'https://images.unsplash.com/photo-'+id+'?auto=format&fit=crop&w='+w+'&q=82'})
const portraits=['1500648767791-00dcc994a43e','1506794778202-cad84cf45f1d','1519085360753-af0119f7cbe7'].map(id=>pic(id,220))
const photos=[pic('1621605815971-fbc98d665033'),cover,pic('1599351431202-1e0f0137899a'),pic('1622286342621-4bd786c2447c')]
const line={flexDirection:'row',alignItems:'center',gap:10}
const split={...line,justifyContent:'space-between'}
const paper='#F7F1E5',border='#302E29'
const serif=Platform.select({ios:'Georgia',android:'serif',default:'Georgia, serif'})
const V=(style,...children)=>el(View,{style},...children)
const T=(label,style)=>el(Text,{style:{color:paper,...style}},label)
const cap=(label,color=gold)=>T(label,{fontSize:10,fontWeight:'800',letterSpacing:1.7,color})
const ico=(name,size=19,color=gold)=>el(Feather,{name,size,color})
const tap=(key,onPress,style,child,disabled=false)=>el(Pressable,{key,onPress,disabled,accessibilityRole:'button',accessibilityLabel:key,accessibilityState:{disabled},style:({pressed})=>({...style,opacity:disabled?.45:pressed?.68:1})},child)
const action=(label,onPress,disabled=false)=>tap(label,onPress,{backgroundColor:gold,borderRadius:15,paddingHorizontal:20,paddingVertical:16},V(split,text(label,16,ink,'800'),ico('arrow-up-right',21,ink)),disabled)
const thumb=(source,width,round=12)=>el(Image,{source,style:{width,height:width,borderRadius:round,backgroundColor:border}})
const heading=label=>T(label,{fontFamily:serif,fontSize:26,letterSpacing:-.5})
const strip=(items)=>el(ScrollView,{horizontal:true,showsHorizontalScrollIndicator:false,style:{flexGrow:0,marginHorizontal:-18},contentContainerStyle:{paddingHorizontal:18,gap:11}},...items)
const price=s=>s.split(' - ')[1]
const cut=s=>s.split(' - ')[0]
function Reveal({children}){
 const fade=useRef(new Animated.Value(0)).current
 useEffect(()=>{const anim=Animated.timing(fade,{toValue:1,duration:260,useNativeDriver:Platform.OS!=='web'});anim.start();return ()=>anim.stop()},[fade])
 return el(Animated.View,{style:{opacity:fade,gap:16,transform:[{translateY:fade.interpolate({inputRange:[0,1],outputRange:[8,0]})}]}},children)
}
function Club(){
 const [other,setOther]=useState({}),[fav,star]=useState(''),[period,filter]=useState('Todos')
 const [page,go]=useState(0),[service,pick]=useState(''),[barber,choose]=useState('')
 const [day,setDay]=useState(clock().slice(0,10)),[hour,time]=useState('')
 const [name,setName]=useState(''),[phone,setPhone]=useState(''),[history,save]=useState([])
 const [ready,init]=useState(false),[loading,lock]=useState(false),[revision,reload]=useState(0)
 const guard=useRef(false)
 useEffect(()=>{Storage.getItem('club-fav').then(v=>{if(team.includes(v))star(v)}).catch(()=>{})},[])
 useEffect(()=>{Storage.getItem('club-v1').then(raw=>{
 if(raw){const p=JSON.parse(raw);setName(p.name);setPhone(p.phone);save(p.history)}
 }).catch(()=>Alert.alert('Perfil local indisponível')).finally(()=>init(true))},[])
 useEffect(()=>{
 if(page!==2)return
 let live=true
 setOther({});time('')
 team.forEach(b=>rpc('get_booked_times',{p_barber:b,p_date:day}).then(rows=>{
 if(live){const free=slots(day,rows);setOther(prev=>({...prev,[b]:free}))}
 }).catch(()=>{if(live)setOther(prev=>({...prev,[b]:false}))}))
 return ()=>{live=false}
 },[page,day,revision])
 const hours=other[barber]??null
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
 setOther({});go(2)
 Alert.alert(e.message==='busy'?'Escolha outro horário':'Confirmação indisponível',e.message==='busy'?'Este horário não está mais disponível.':'Confira com a barbearia antes de tentar novamente.')
 }finally{lock(false);guard.current=false}
 }
 const days=Array.from({length:14},(_,i)=>clock(Date.now()+86400000*i).slice(0,10))
 const home=()=>go(0)
 function repeat(item){
   pick(services.includes(item.service)?item.service:'')
   choose(team.includes(item.barber)?item.barber:'')
   setDay(days[0]);time('');setOther({});go(1)
 }
 function selectDay(d){
   if(day===d)return
   setOther({});time('');setDay(d)
 }
 const currentHours=Array.isArray(hours)?hours.filter(h=>day+'T'+h>clock()):[]
 const dayIndex=days.indexOf(day)
 const nextDay=days[dayIndex+1]
 const start=(s='',b=fav)=>{pick(s);choose(b);setDay(days[0]);time('');setOther({});go(1)}
 const toggle=b=>{const v=fav===b?'':b;star(v);Storage.setItem('club-fav',v).catch(()=>Alert.alert('Favorito salvo apenas nesta sessão'))}
 const logo=V(line,V({width:37,height:37,borderRadius:20,borderWidth:1,borderColor:gold,alignItems:'center',justifyContent:'center'},ico('scissors',19)),
 V({gap:1},T('BARBER CLUB',{fontSize:16,fontWeight:'900',letterSpacing:1.1}),cap('GOIÂNIA  /  GO',muted)))
 const section=(label,more,fn)=>V({...split,marginTop:5},heading(label),more?tap(more,fn,{paddingVertical:9},text(more,13,gold,'700')):null)
 const crew=(selecting)=>team.map((b,i)=>{
 const chosen=selecting&&b===barber
 return el(View,{key:b,style:{...line,borderRadius:18,padding:11,borderWidth:1,borderColor:chosen?gold:border,backgroundColor:chosen?'#282217':'#181816'}},
 tap(b,()=>selecting?choose(b):start('',b),{flex:1},V(line,thumb(portraits[i],49,25),V({flex:1,gap:5},text(b,15,paper,'700'),text(chosen?'Selecionado':selecting?'Selecionar':'Ver agenda →',13,chosen?gold:muted)))),
 tap((fav===b?'Remover favorito ':'Favoritar ')+b,()=>toggle(b),{padding:10},fav===b?text('★',22,gold):ico('star',19,muted)))
 })
 const tiles=services.map((s,i)=>tap(s,()=>start(s),{width:151,backgroundColor:'#1B1A18',borderRadius:17,overflow:'hidden'},
 V({},el(Image,{source:photos[i],style:{height:111,width:'100%',backgroundColor:border}}),
 V({padding:12,gap:8},text(cut(s),14,paper,'700'),V(split,text(price(s),15,gold,'800'),ico('arrow-up-right',16))))))
 const choices=services.map((s,i)=>tap(s,()=>pick(s),{borderRadius:16,padding:10,borderWidth:1,borderColor:s===service?gold:border,backgroundColor:s===service?'#282217':'#181816'},
 V(line,thumb(photos[i],44),V({flex:1,gap:4},text(cut(s),15,paper,'700'),text(price(s),14,gold,'700')),ico(s===service?'check-circle':'circle',19,s===service?gold:muted))))
 const back=()=>{if(page===2)setOther({});go(page===5||page===7||page===4?0:page-1)}
 const progress=V({gap:12},V(split,tap('Voltar',back,{paddingVertical:10,paddingRight:18},ico('arrow-left',23,paper),loading),cap('RESERVA   /   0'+page+' DE 03')),
 V({flexDirection:'row',gap:5},...[1,2,3].map(n=>el(View,{key:n,style:{height:3,flex:1,borderRadius:2,backgroundColor:n<=page?gold:border}}))))
 const ticket=(item,i)=>el(View,{key:i,style:{...card,padding:19,borderColor:border,borderWidth:1,gap:14}},
 V(split,cap('BARBER CLUB'),ico('scissors')),
 V(split,text(date(item.day),19,paper,'700'),text(item.hour,23,gold,'800')),
 V({borderTopWidth:1,borderColor:'#474238',borderStyle:'dashed'}),
 V(split,text(cut(item.service),15),text(price(item.service),15,gold,'800')),
 V(line,thumb(portraits[team.indexOf(item.barber)]||cover,32,16),text(item.barber,14,muted)))
 const nav=(n,label,icon,fn)=>tap(label,fn,{alignItems:'center',gap:5,flex:1,paddingVertical:10},V({alignItems:'center',gap:5},ico(icon,20,page===n?gold:muted),text(label,11,page===n?gold:muted,'700')),loading)
 let body,footer=null
 if(page===6)return el(Admin,{home})
 if(!page)body=[
 V(split,logo,tap('Minhas reservas',()=>go(5),{padding:11,borderRadius:22,backgroundColor:'#23221F'},ico('calendar',18,paper))),
 el(ImageBackground,{source:cover,resizeMode:'cover',style:{width:'100%',aspectRatio:1.03,minHeight:282,borderRadius:23,overflow:'hidden',backgroundColor:'#241B14',justifyContent:'flex-end'}},
 V({padding:20,gap:6},cap('DAS 08H ÀS 20H'),
 T('Seu horário.',{fontSize:35,fontFamily:serif,lineHeight:38,letterSpacing:-1}),
 T('Seu estilo.',{fontSize:39,fontFamily:serif,fontStyle:'italic',color:gold,marginTop:-10,lineHeight:44,letterSpacing:-1}))),
 action('Agendar horário',()=>start(),!ready),
 history.length?tap('Repetir atendimento',()=>repeat(history[0]),{paddingVertical:6},V(line,ico('rotate-ccw',16),text('Repetir último atendimento',14,gold,'700'))):null,
 section('Serviços','Ver todos →',()=>start()),strip(tiles),
 section('Barbeiros','Ver equipe →',()=>go(7)),...crew(false)]
 if(page===7)body=[logo,heading('Nossa equipe'),text('Marque a estrela para deixar seu barbeiro selecionado nas próximas reservas.',14,muted),...crew(false),button('Área do barbeiro',()=>go(6))]
 if(page===1){
 body=[progress,heading('Qual é o seu estilo?'),...choices,section('Com quem?'),...crew(true)]
 footer=action(service?'Ver horários   ·   '+price(service):'Ver horários',()=>{setOther({});filter('Todos');go(2)},!service||!barber)
 }
 if(page===2){
 const groups=periods(currentHours)
 const visibleGroups=period==='Todos'?groups:groups.filter(([p])=>p===period)
 body=[progress,heading('Dia e horário'),text(service,15,gold,'700'),
 strip(days.map((d,i)=>tap(dayLabel(d,i),()=>selectDay(d),{padding:12,borderRadius:15,backgroundColor:day===d?gold:'#22211F'},V({gap:7,alignItems:'center'},text(dayLabel(d,i).split(' · ')[0],12,day===d?ink:muted,'700'),text(date(d).slice(0,5),15,day===d?ink:paper,'800'))))),
 cap('PRÓXIMA VAGA  /  '+date(day).slice(0,5)),
 strip(team.map((b,i)=>{
 const free=other[b],next=free&&free.find(h=>day+'T'+h>clock())
 return tap(b,()=>{choose(b);filter('Todos')},{padding:12,borderRadius:16,borderWidth:1,borderColor:b===barber?gold:border,backgroundColor:b===barber?'#282217':'#191917'},
 V({gap:7,alignItems:'center',minWidth:70},thumb(portraits[i],39,21),text(b.split(' ')[0],13),text(free===false?'Erro':!free?'...':next||'Lotado',15,gold,'800')))
 })),
 V(split,text(barber,16,paper,'700'),tap('Atualizar',()=>reload(x=>x+1),{padding:8},ico('refresh-cw',17))),
 hours===null?text('Consultando a agenda…'):hours===false?button('Tentar novamente',()=>reload(x=>x+1)): 
 V({gap:16},V({...line,gap:4},...['Todos','Manhã','Tarde','Noite'].map(p=>tap(p,()=>filter(p),{flex:1,paddingVertical:13,alignItems:'center',borderRadius:12,backgroundColor:p===period?gold:'#222423'},text(p,13,p===period?ink:paper,'700')))),
 !visibleGroups.length?V(card,text(period==='Manhã'&&day===days[0]&&clock().slice(11)>='12:00'?'A manhã de hoje já terminou.':period==='Todos'?'Sem horários livres neste dia.':'Sem vagas neste período.',15),nextDay?button('Ver '+(period==='Manhã'?'manhã de ':'')+date(nextDay).slice(0,5)+' →',()=>selectDay(nextDay),true):null):null,
 ...visibleGroups.map(([part,times])=>el(View,{key:part,style:{gap:12}},cap(part.toUpperCase()),V(row,...times.map(h=>button(h,()=>{
 if(day+'T'+h<=clock()){reload(x=>x+1);return}
 time(h);go(3)
 })))))),
 text('08:00 às 20:00 · Horário de Brasília',13,muted)]
 }
 if(page===3)body=[progress,heading('Confira sua reserva'),ticket({day,hour,barber,service},0),
 el(View,{pointerEvents:loading?'none':'auto',style:{gap:12}},input('Nome completo',name,setName),input('WhatsApp com DDD',phone,setPhone,true)),
 text('Ao confirmar, seus dados serão enviados à barbearia. Seu perfil e comprovante ficarão neste aparelho.',14,muted),
 action(loading?'Confirmando…':'Confirmar agendamento',confirm,loading||!valid)]
 if(page===4)body=[ico('check-circle',46),heading('Horário confirmado!'),ticket({day,hour,barber,service},0),action('Voltar ao início',home)]
 if(page===5)body=[logo,heading('Minhas reservas'),text('Comprovantes salvos neste aparelho. Cancelamentos posteriores não aparecem aqui.',14,muted),
 ...(history.length?history.map((item,i)=>el(View,{key:i,style:{gap:6}},ticket(item,i),button('Agendar novamente →',()=>repeat(item)))):[V({...card,gap:16},ico('calendar',30),text('Você ainda não tem reservas salvas.'),action('Escolher horário',()=>start()))]),
 button('Apagar dados locais',()=>Alert.alert('Limpar perfil e comprovantes?','As reservas na barbearia serão mantidas.',[{text:'Voltar'},{text:'Apagar',onPress:()=>{setName('');setPhone('');persist([],'','')}}]))]
 const tabs=[0,5,7].includes(page)
 return V({flex:1,width:'100%',maxWidth:580,alignSelf:'center'},
 el(ScrollView,{key:page,keyboardShouldPersistTaps:'handled',showsVerticalScrollIndicator:false,contentContainerStyle:{padding:18,paddingBottom:28}},el(Reveal,null,...body)),
 footer?V({padding:14,borderTopWidth:1,borderColor:border},footer):null,
 tabs?V({...line,gap:0,paddingTop:3,paddingBottom:3,borderTopWidth:1,borderColor:border,backgroundColor:'#171715'},
 nav(0,'Início','home',home),nav(1,'Agendar','scissors',()=>start()),nav(5,'Reservas','calendar',()=>go(5)),nav(7,'Equipe','users',()=>go(7))):null)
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
