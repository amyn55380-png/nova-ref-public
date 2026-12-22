import {useEffect,useState} from 'react';
import {Alert,Text,TextInput,TouchableOpacity,View,ActivityIndicator,Switch} from 'react-native';
import {supabase} from '@/lib/supabase';

export default function AccountScreen(){
 const [email,setEmail]=useState<string|null>(null);
 const [formEmail,setFormEmail]=useState('');
 const [password,setPassword]=useState('');
 const [ageConfirmed,setAgeConfirmed]=useState(false);
 const [attestationSaved,setAttestationSaved]=useState(false);
 const [busy,setBusy]=useState(false);

 useEffect(()=>{
  if(!supabase)return;
  let mounted=true;
  const applyUser=(user:any)=>{
   if(!mounted)return;
   setEmail(user?.email??null);
   const confirmed=user?.user_metadata?.age_confirmed_18_plus===true&&user?.user_metadata?.professional_use_confirmed===true;
   setAgeConfirmed(confirmed);
   setAttestationSaved(confirmed);
  };
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>applyUser(session?.user??null));
  supabase.auth.getSession().then(({data,error})=>{
   if(error){if(mounted)Alert.alert('تعذر التحقق من الجلسة','افتح الحساب وسجّل الدخول مرة أخرى. / Please sign in again.');return;}
   applyUser(data.session?.user??null);
  });
  return ()=>{mounted=false;subscription.unsubscribe();};
 },[]);

 const handleAgeConfirmationChange=async(value:boolean)=>{
  setAgeConfirmed(value);setAttestationSaved(false);
  if(!value&&supabase&&email){
   setBusy(true);
   const {error}=await supabase.auth.updateUser({data:{
    age_confirmed_18_plus:false,
    professional_use_confirmed:false,
    professional_use_confirmed_at:null
   }});
   setBusy(false);
   if(error){setAgeConfirmed(true);setAttestationSaved(true);Alert.alert('تعذر إلغاء التأكيد',error.message);}
   else setAttestationSaved(true);
  }
 };

 const persistAttestation=async()=>{
  if(!supabase||!ageConfirmed)return Alert.alert('تأكيد مطلوب','يجب تأكيد أن عمرك 18 عاماً أو أكثر وأن الاستخدام مهني.');
  setBusy(true);
  const {data,error}=await supabase.auth.updateUser({data:{
   age_confirmed_18_plus:true,
   professional_use_confirmed:true,
   professional_use_confirmed_at:new Date().toISOString()
  }});
  setBusy(false);
  if(error)Alert.alert('تعذر حفظ التأكيد',error.message);
  else{setAttestationSaved(true);setEmail(data.user?.email??email);Alert.alert('تم الحفظ','تم حفظ تأكيد العمر والاستخدام المهني في حسابك.');}
 };

 const auth=async(mode:'in'|'up')=>{
  if(!supabase)return Alert.alert('الإعداد غير مكتمل','Configure Supabase first.');
  if(!ageConfirmed)return Alert.alert('تأكيد العمر والاستخدام','NOVA REF Gemini features require users aged 18+ and professional/business refereeing use.');
  if(!formEmail.trim()||password.length<8)return Alert.alert('بيانات ناقصة','Enter email and password (8+ characters).');
  setBusy(true);
  const metadata={age_confirmed_18_plus:true,professional_use_confirmed:true,professional_use_confirmed_at:new Date().toISOString()};
  const result=mode==='in'
   ?await supabase.auth.signInWithPassword({email:formEmail.trim(),password})
   :await supabase.auth.signUp({email:formEmail.trim(),password,options:{data:metadata}});
  if(!result.error&&result.data.session&&mode==='in'){
   const update=await supabase.auth.updateUser({data:metadata});
   if(update.error){setBusy(false);Alert.alert('تعذر حفظ التأكيد',update.error.message);return;}
  }
  setBusy(false);
  if(result.error)Alert.alert('تعذر إتمام العملية',result.error.message);
  else if(result.data.session){setEmail(result.data.user?.email??null);setAttestationSaved(true);}
  else Alert.alert('تحقق من بريدك','Check your email to confirm your account.');
 };

 const resendConfirmation=async()=>{
  if(!supabase)return Alert.alert('الإعداد غير مكتمل','Supabase is not configured.');
  const target=formEmail.trim();
  if(!target||!target.includes('@'))return Alert.alert('البريد الإلكتروني مطلوب','اكتبي البريد المستخدم عند إنشاء الحساب أولاً. / Enter the email used for signup.');
  setBusy(true);
  const {error}=await supabase.auth.resend({type:'signup',email:target});
  setBusy(false);
  if(error){
   const rateLimited=error.message.toLowerCase().includes('after')||error.message.toLowerCase().includes('rate limit');
   Alert.alert('تعذر إعادة الإرسال',rateLimited?'تم طلب رسالة مؤخرًا. انتظري دقيقة تقريبًا قبل المحاولة مرة أخرى. / A confirmation email was requested recently. Wait about a minute before retrying.':error.message);
  }else Alert.alert('تم طلب رسالة التأكيد','تحققي من Inbox وSpam/Junk. افتحي أحدث رسالة من Supabase واضغطي رابط التأكيد مرة واحدة. / Check Inbox and Spam/Junk, then open the newest Supabase confirmation email.');
 };

 const signOut=async()=>{
  const {error}=await supabase?.auth.signOut()??{};
  if(error)Alert.alert('Error',error.message);
  else{setEmail(null);setAttestationSaved(false);setAgeConfirmed(false);}
 };

 const input={backgroundColor:'#111B2B',borderColor:'#293A52',borderWidth:1,borderRadius:12,color:'white',padding:14};
 return <View style={{flex:1,backgroundColor:'#080D18',padding:24,paddingTop:65,gap:18}}>
  <Text style={{color:'#70D6C5',fontWeight:'800',letterSpacing:2}}>NOVA REF</Text>
  <Text style={{color:'white',fontSize:28,fontWeight:'900'}}>الحساب / Account</Text>
  <View style={{backgroundColor:'#111B2B',borderRadius:12,padding:14,flexDirection:'row',alignItems:'center',gap:10}}>
   <Switch value={ageConfirmed} onValueChange={handleAgeConfirmationChange} trackColor={{false:'#42516A',true:'#70D6C5'}} thumbColor={ageConfirmed?'#08111D':'#DCE6F4'}/>
   <Text style={{color:'#DCE6F4',flex:1,fontSize:12,lineHeight:19}}>أؤكد أن عمري 18 عاماً أو أكثر وأن استخدامي لـ NOVA REF مهني أو تجاري في تحليل التحكيم، وليس استخداماً استهلاكياً عاماً. / I confirm I am 18+ and use NOVA REF for professional or business refereeing analysis, not general consumer use.</Text>
  </View>
  {email?<>
   <Text style={{color:'#AAB8CC'}}>{email}</Text>
   {!attestationSaved&&<TouchableOpacity disabled={busy} onPress={persistAttestation} style={{backgroundColor:'#70D6C5',padding:15,borderRadius:12,alignItems:'center'}}>{busy?<ActivityIndicator/>:<Text style={{color:'#08111D',fontWeight:'900'}}>حفظ تأكيد العمر والاستخدام / Save attestation</Text>}</TouchableOpacity>}
   <TouchableOpacity onPress={signOut} style={{backgroundColor:'#26364C',padding:15,borderRadius:12}}><Text style={{color:'white',textAlign:'center'}}>تسجيل الخروج / Sign out</Text></TouchableOpacity>
  </>:<>
   <TextInput value={formEmail} onChangeText={setFormEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" placeholderTextColor="#71819A" style={input}/>
   <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password (8+ characters)" placeholderTextColor="#71819A" style={input}/>
   <TouchableOpacity disabled={busy} onPress={()=>auth('in')} style={{backgroundColor:'#70D6C5',padding:15,borderRadius:12,alignItems:'center'}}>{busy?<ActivityIndicator/>:<Text style={{color:'#08111D',fontWeight:'900'}}>تسجيل الدخول / Sign in</Text>}</TouchableOpacity>
   <TouchableOpacity disabled={busy} onPress={()=>auth('up')} style={{backgroundColor:'#26364C',padding:15,borderRadius:12,alignItems:'center'}}><Text style={{color:'white',fontWeight:'800'}}>إنشاء حساب / Create account</Text></TouchableOpacity>
   <TouchableOpacity disabled={busy} onPress={resendConfirmation} style={{borderColor:'#70D6C5',borderWidth:1,padding:14,borderRadius:12,alignItems:'center'}}>{busy?<ActivityIndicator/>:<Text style={{color:'#70D6C5',fontWeight:'800'}}>إعادة إرسال رسالة التأكيد / Resend confirmation email</Text>}</TouchableOpacity>
  </>}
  <Text style={{color:'#71819A',lineHeight:22}}>Gemini API use is restricted to adults and professional/business purposes under Google's Additional Terms. Free-tier submissions may be used to improve Google products and may be reviewed by humans. / استخدام Gemini API مقصور على البالغين ولأغراض مهنية أو تجارية وفق شروط Google. قد تستخدم Google مدخلات الخطة المجانية لتحسين منتجاتها وقد يراجعها أشخاص.</Text>
  <Text style={{color:'#71819A',lineHeight:22}}>Supabase Auth. Configure email confirmation and redirect URLs before launch.</Text>
 </View>;
}