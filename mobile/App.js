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
 let body
 if(!page)body=[
 el(ImageBackground,{source:{uri:'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=85'},style:{height:285,backgroundColor:'#292622',borderRadius:21,overflow:'hidden',justifyContent:'flex-end'}},
 el(View,{style:{backgroundColor:'#0009',padding:20,gap:7}},text('08H — 21H    /    GOIÂNIA',12,gold,'800'),title('Seu horário.\nSeu estilo.'))),
 button('Agendar horário  →',()=>{pick('');choose('');setDay(days[0]);go(1)},true,!ready),
 button('Minhas reservas',()=>go(5),false,!ready),
 text('SERVIÇOS',13,gold,'800'),
 ...services.map(s=>button(s,()=>{pick(s);choose('');setDay(days[0]);go(1)},false,!ready)),
 button('Área do barbeiro ↗',()=>Linking.openURL('https://barber-club-admin1.vercel.app/').catch(()=>Alert.alert('Painel indisponível')))]
 if(page===1)body=[title('Escolha o serviço'),...services.map(s=>button(s,()=>pick(s),s===service)),title('Profissional'),...team.map(b=>button(b,()=>choose(b),barber===b)),button('Ver horários →',()=>go(2),true,!service||!barber)]
 if(page===2)body=[title('Dia e horário'),text(barber+'  ·  '+service,15,gold),
 el(ScrollView,{horizontal:true,contentContainerStyle:{gap:8}},...days.map((d,i)=>button(i?date(d).slice(0,5):'Hoje',()=>setDay(d),day===d))),
 text('Horário de Brasília',14,muted),
 hours===null?text('Consultando agenda…'):hours===false?text('Não foi possível consultar a agenda.'):hours.length?el(View,{style:row},...hours.map(h=>button(h,()=>{time(h);go(3)}))):text('Sem horários livres neste dia.'),
 button('Atualizar horários',()=>reload(x=>x+1))]
 if(page===3)body=[title('Confira a reserva'),summary({barber,service,day,hour}),el(View,{pointerEvents:loading?'none':'auto',style:{gap:12}},input('Nome completo',name,setName),input('WhatsApp com DDD',phone,setPhone,true)),
 text('Ao confirmar, seus dados serão enviados à barbearia. Seu perfil e o comprovante ficarão salvos neste aparelho.',14,muted),
 button(loading?'Confirmando…':'Confirmar agendamento',confirm,true,loading||!valid)]
 if(page===4)body=[text('✓',56,gold),title('Horário confirmado!'),summary({barber,service,day,hour}),button('Voltar ao início',home,true)]
 if(page===5)body=[title('Minhas reservas'),text('Comprovantes deste aparelho. Cancelamentos posteriores não aparecem aqui.',15,muted),...(history.length?history.map(summary):[text('Nenhuma reserva salva.')]),
 button('Apagar dados locais',()=>Alert.alert('Limpar perfil e comprovantes?','As reservas na barbearia serão mantidas.',[{text:'Voltar'},{text:'Apagar',onPress:()=>{setName('');setPhone('');persist([],'','')}}]))]
 return el(ScrollView,{key:page,keyboardShouldPersistTaps:'handled',contentContainerStyle:{padding:20,gap:14,paddingBottom:48,maxWidth:620,width:'100%',alignSelf:'center'}},
 el(View,{style:{...row,justifyContent:'space-between'}},text('BARBER  /  CLUB',19,gold,'900'),page>0&&page!==4?button('← Voltar',()=>go(page===5?0:page-1),false,loading):null),
 ...body)
}