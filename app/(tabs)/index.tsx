import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';

type RecentCase={id:string;title:string;status:string;created_at:string};
const C={bg:'#070C16',panel:'#101A2A',panelAlt:'#142238',line:'#263A53',mint:'#74E0CD',white:'#F4F7FC',muted:'#A8B6C9',amber:'#F4C978',blue:'#8FB8FF'};
export default function HomeScreen(){
 const [cases,setCases]=useState<RecentCase[]>([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [signedIn,setSignedIn]=useState(false);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{
  if(!supabase){setError('خدمة الحساب غير مهيأة / Account service is not configured');setLoading(false);return;}
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  if(sessionError){setError('تعذر التحقق من جلسة الحساب / Could not verify account session');setLoading(false);return;}
  const user=sessionData.session?.user;
  setSignedIn(!!user);
  if(!user){setCases([]);setLoading(false);return;}
  const {data,error:queryError}=await supabase.from('referee_cases').select('id,title,status,created_at').order('created_at',{ascending:false}).limit(5);
  if(queryError)setError('تعذر تحميل الحالات المحفوظة / Could not load saved cases');
  else{setError('');setCases((data??[]) as RecentCase[]);}
  setLoading(false);
 },[]);
 useEffect(()=>{const {data:{subscription}}=supabase?.auth.onAuthStateChange(()=>{load()})??{data:{subscription:{unsubscribe:()=>{}}}};load();return()=>subscription.unsubscribe();},[load]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false)};
 const panel={backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:20,padding:17,gap:10} as const;
 const action=(href:'/(tabs)/case'|'/(tabs)/truth-room'|'/(tabs)/report'|'/(tabs)/account',eyebrow:string,title:string,description:string,accent:string)=> <Link href={href} asChild><TouchableOpacity accessibilityRole="button" style={[panel,{flex:1,minWidth:'46%',borderColor:accent+'66'}]}><Text style={{color:accent,fontSize:10,fontWeight:'900',letterSpacing:1}}>{eyebrow}</Text><Text style={{color:C.white,fontSize:16,fontWeight:'900'}}>{title}</Text><Text style={{color:C.muted,fontSize:12,lineHeight:18}}>{description}</Text></TouchableOpacity></Link>;
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:58,paddingBottom:42,gap:18}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.mint}/>}>
  <View style={{gap:5}}><Text style={{color:C.mint,fontSize:12,letterSpacing:3,fontWeight:'900'}}>NOVA REF · DECISION INTELLIGENCE</Text><Text style={{color:C.white,fontSize:30,fontWeight:'900'}}>غرفة الحقيقة</Text><Text style={{color:C.muted,fontSize:15}}>REFEREE DECISION INTELLIGENCE</Text></View>
  <View style={[panel,{backgroundColor:C.panelAlt,borderColor:'#38675F',padding:20}]}>
   <Text style={{color:C.mint,fontSize:11,fontWeight:'900',letterSpacing:1}}>EVIDENCE FIRST · LAW AWARE · TRANSPARENT</Text>
   <Text style={{color:C.white,fontSize:21,fontWeight:'900',lineHeight:30}}>كل قرار يبدأ بالدليل، وليس بالافتراض.</Text>
   <Text style={{color:C.muted,lineHeight:23}}>ارفع مقطع الواقعة، وراجع الملاحظات المرئية والقيود الفنية والمراجع المتاحة في ملف واحد. لا تُعرض نتيجة حاسمة عندما لا تكفي الأدلة.</Text>
   <Link href="/(tabs)/case" asChild><TouchableOpacity accessibilityRole="button" style={{backgroundColor:C.mint,borderRadius:13,padding:15,alignItems:'center',marginTop:4}}><Text style={{color:'#06131A',fontWeight:'900'}}>＋ إنشاء ملف تحليل جديد / NEW CASE</Text></TouchableOpacity></Link>
  </View>
  <View style={{gap:10}}><Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>مركز العمل / WORKSPACE</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
   {action('/(tabs)/truth-room','01 · REVIEW','غرفة المراجعة','الحالات والأدلة وحالة التحليل',C.mint)}
   {action('/(tabs)/report','02 · REPORTS','استوديو التقارير','التقارير المحفوظة وتصدير PDF',C.blue)}
   {action('/(tabs)/account','03 · IDENTITY','الحساب والأمان','الدخول والجلسة وموافقة المعالجة',C.amber)}
   {action('/(tabs)/case','04 · EVIDENCE','إضافة الأدلة','فيديو أو صور للواقعة',C.mint)}
  </View></View>
  <View style={[panel,{gap:12}]}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>ملفاتك الأخيرة / RECENT CASES</Text><Link href="/(tabs)/truth-room" style={{color:C.mint,fontSize:12,fontWeight:'800'}}>عرض الكل ←</Link></View>
   {!isSupabaseConfigured?<Text style={{color:C.amber,lineHeight:21}}>خدمة البيانات غير مهيأة. لا يمكن تحميل الملفات الآن.</Text>:loading?<ActivityIndicator color={C.mint}/>:error?<Text style={{color:C.amber,lineHeight:21}}>{error}</Text>:!signedIn?<View style={{gap:8}}><Text style={{color:C.muted,lineHeight:21}}>سجّل الدخول لعرض ملفاتك الخاصة ومتابعة تحليلاتك.</Text><Link href="/(tabs)/account" style={{color:C.mint,fontWeight:'900'}}>فتح الحساب وتسجيل الدخول ←</Link></View>:cases.length===0?<Text style={{color:C.muted,lineHeight:21}}>لا توجد ملفات محفوظة حتى الآن. ابدأ بإنشاء ملف واقعة حقيقي وإرفاق الأدلة.</Text>:cases.map(item=><Link key={item.id} href={{pathname:'/case/[id]',params:{id:item.id}}} asChild><TouchableOpacity style={{borderTopWidth:1,borderTopColor:C.line,paddingTop:12,gap:5}}><Text style={{color:C.white,fontWeight:'800'}}>{item.title}</Text><Text style={{color:C.muted,fontSize:12}}>{item.status} · {new Date(item.created_at).toLocaleDateString()}</Text></TouchableOpacity></Link>)}
  </View>
  <View style={{gap:6,paddingHorizontal:3}}><Text style={{color:C.amber,fontSize:12,fontWeight:'900'}}>حدود النزاهة التحكيمية / INTEGRITY NOTICE</Text><Text style={{color:C.muted,fontSize:12,lineHeight:20}}>NOVA REF أداة مساعدة للتحليل وليست جهة تحكيم رسمية. لا تُعد مخرجات الذكاء الاصطناعي قرارًا رسميًا، ولا تُنشأ خطوط تسلل أو قياسات أو إحالات قانونية غير مثبتة.</Text></View>
 </ScrollView>;
}
