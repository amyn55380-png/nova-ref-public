import {useCallback,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';

type CaseRow={id:string;title:string;status:string;incident_type:string;created_at:string};
const C={bg:'#07101D',panel:'#101D2D',line:'#26394F',mint:'#72E0CB',white:'#F4F7FC',muted:'#9BAEC4',amber:'#F2C879'};
function ActionCard({title,subtitle,href,mark}:{title:string;subtitle:string;href:any;mark:string}){return <Link href={href} asChild><TouchableOpacity activeOpacity={0.82} style={{flex:1,minWidth:145,backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:17,padding:16,gap:12,minHeight:116}}><Text style={{color:C.mint,fontSize:22,fontWeight:'900'}}>{mark}</Text><View style={{gap:4}}><Text style={{color:C.white,fontSize:15,fontWeight:'900'}}>{title}</Text><Text style={{color:C.muted,fontSize:11,lineHeight:17}}>{subtitle}</Text></View></TouchableOpacity></Link>}
export default function HomeScreen(){
 const [cases,setCases]=useState<CaseRow[]>([]),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState('');
 const load=useCallback(async()=>{if(!supabase){setError('إعداد الاتصال بالخادم غير مكتمل / Backend is not configured');setLoading(false);return;}setError('');try{const {data:sessionData,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;if(!sessionData.session){setCases([]);setError('سجّل الدخول من تبويب الحساب لعرض الحالات المحفوظة / Sign in from Account to view saved cases.');setLoading(false);return;}const {data:auth,error:authError}=await supabase.auth.getUser();if(authError)throw authError;if(!auth.user){setCases([]);setError('انتهت جلسة الدخول. سجّل الدخول مرة أخرى / Session expired. Please sign in again.');setLoading(false);return;}const {data,error:queryError}=await supabase.from('referee_cases').select('id,title,status,incident_type,created_at').eq('created_by',auth.user.id).order('created_at',{ascending:false}).limit(4);if(queryError)throw queryError;setCases((data??[]) as CaseRow[]);}catch(e){setError(e instanceof Error?e.message:'تعذر تحميل الحالات');}finally{setLoading(false);setRefreshing(false);}},[]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const panel={backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:18,padding:17,gap:10} as const;
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:58,paddingBottom:34,gap:18}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load()}} tintColor={C.mint}/>}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
   <View style={{gap:3}}><Text style={{color:C.mint,fontSize:12,fontWeight:'900',letterSpacing:3}}>NOVA REF</Text><Text style={{color:C.muted,fontSize:10,letterSpacing:1.5}}>REFEREE DECISION INTELLIGENCE</Text></View>
   <View style={{borderWidth:1,borderColor:'#38645E',borderRadius:20,paddingHorizontal:11,paddingVertical:7}}><Text style={{color:C.mint,fontSize:10,fontWeight:'900'}}>V3.0 · EVIDENCE FIRST</Text></View>
  </View>
  <View style={{backgroundColor:'#102638',borderColor:'#28566A',borderWidth:1,borderRadius:22,padding:20,gap:12,overflow:'hidden'}}>
   <Text style={{color:C.mint,fontSize:11,fontWeight:'900',letterSpacing:2}}>THE TRUTH ROOM</Text>
   <Text style={{color:C.white,fontSize:29,fontWeight:'900',lineHeight:37}}>كل قرار يبدأ من الدليل.</Text>
   <Text style={{color:'#C0D0DF',fontSize:14,lineHeight:23}}>منصة لمراجعة لقطات التحكيم، توثيق المشاهدات، وربط الاستنتاجات بالمصادر القانونية المتاحة.</Text>
   <Text style={{color:'#91B5C5',fontSize:11,lineHeight:18}}>Every conclusion must be traceable to visible evidence and verified law.</Text>
   <Link href="/(tabs)/case" asChild><TouchableOpacity style={{backgroundColor:C.mint,borderRadius:12,padding:14,alignItems:'center',marginTop:3}}><Text style={{color:'#06151A',fontWeight:'900',fontSize:14}}>＋  ابدأ تحليل واقعة جديدة / New case</Text></TouchableOpacity></Link>
  </View>
  <View style={{gap:11}}><Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>مساحة العمل / Workspace</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:11}}>
   <ActionCard mark="◉" title="غرفة الحقيقة" subtitle="مراجعة الحالات والأدلة" href="/(tabs)/truth-room"/>
   <ActionCard mark="▤" title="التقارير" subtitle="التقارير المحفوظة وتصدير PDF" href="/(tabs)/report"/>
   <ActionCard mark="＋" title="حالة جديدة" subtitle="إرفاق فيديو أو صور الواقعة" href="/(tabs)/case"/>
   <ActionCard mark="◎" title="الحساب" subtitle="الدخول وإعدادات الاستخدام" href="/(tabs)/account"/>
  </View></View>
  <View style={{gap:10}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>آخر الحالات / Recent cases</Text><Link href="/(tabs)/truth-room" style={{color:C.mint,fontSize:12,fontWeight:'800'}}>عرض الكل ←</Link></View>
   {!isSupabaseConfigured?<View style={panel}><Text style={{color:C.amber,fontWeight:'800'}}>الخادم غير مهيأ</Text><Text style={{color:C.muted,lineHeight:21}}>لا يمكن عرض سجل حقيقي حتى يكتمل إعداد Supabase. لن نعرض بيانات تجريبية.</Text></View>:loading?<ActivityIndicator color={C.mint}/>:error?<View style={panel}><Text style={{color:C.amber,fontWeight:'800'}}>تعذر تحميل السجل</Text><Text style={{color:C.muted}}>{error}</Text></View>:cases.length===0?<View style={panel}><Text style={{color:C.white,fontWeight:'800'}}>مساحة العمل جاهزة لاستقبال أول حالة.</Text><Text style={{color:C.muted,lineHeight:21}}>لا توجد حالات محفوظة لهذا الحساب حتى الآن. ابدأ برفع مقطع حقيقي لإضافة أول ملف.</Text></View>:cases.map(item=><Link key={item.id} href={{pathname:'/case/[id]',params:{id:item.id}}} asChild><TouchableOpacity style={panel}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text numberOfLines={1} style={{color:C.white,fontWeight:'900',flex:1}}>{item.title}</Text><Text style={{color:C.mint,fontSize:10}}>{item.status}</Text></View><Text style={{color:C.muted,fontSize:11}}>{item.incident_type} · {new Date(item.created_at).toLocaleDateString()}</Text><Text style={{color:C.mint,fontSize:11,fontWeight:'800'}}>فتح ملف الواقعة ←</Text></TouchableOpacity></Link>)}
  </View>
  <View style={{borderTopWidth:1,borderTopColor:C.line,paddingTop:13,gap:5}}><Text style={{color:C.muted,fontSize:10,lineHeight:17}}>تنبيه مهني: NOVA REF أداة مساعدة للمراجعة وليست جهة تحكيم رسمية. لا يُعرض استنتاج حاسم عند نقص الأدلة أو غياب نص قانوني موثق.</Text><Text style={{color:'#6F8298',fontSize:10}}>Advisory decision support · Human review required</Text></View>
 </ScrollView>
}