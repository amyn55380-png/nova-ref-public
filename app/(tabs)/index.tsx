import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {supabase,isSupabaseConfigured} from '@/lib/supabase';
import {listLocalEvidence} from '../../src/evidence/localEvidenceStore';
import {listLocalAnalyses} from '../../src/evidence/localAnalysisStore';

type RecentCase={id:string;title:string;status:string;created_at:string};
const C={bg:'#070B14',surface:'#0D1625',panel:'#111E30',panel2:'#14243A',line:'#263B56',mint:'#75E2CF',cyan:'#6ABCEB',white:'#F3F7FC',muted:'#9EADC2',amber:'#F0C77A',red:'#F08E8E'};
const panel={backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:22,padding:17,gap:10} as const;
function Eyebrow({children}:{children:string}){return <Text style={{color:C.mint,fontSize:10,fontWeight:'900',letterSpacing:2}}>{children}</Text>}
function ActionTile({href,title,subtitle,tag,accent}:{href:'/(tabs)/case'|'/(tabs)/truth-room'|'/(tabs)/report'|'/(tabs)/account'|'/(tabs)/analysis';title:string;subtitle:string;tag:string;accent:string}){
 return <Link href={href} asChild><TouchableOpacity accessibilityRole="button" activeOpacity={0.82} style={{flex:1,minWidth:'46%',backgroundColor:C.surface,borderColor:C.line,borderWidth:1,borderRadius:18,padding:15,gap:9}}>
  <View style={{width:34,height:4,borderRadius:9,backgroundColor:accent}}/><Text style={{color:accent,fontSize:9,fontWeight:'900',letterSpacing:1.2}}>{tag}</Text><Text style={{color:C.white,fontSize:16,fontWeight:'900'}}>{title}</Text><Text style={{color:C.muted,fontSize:11,lineHeight:18}}>{subtitle}</Text><Text style={{color:accent,fontSize:17,fontWeight:'900',textAlign:'right'}}>↗</Text>
 </TouchableOpacity></Link>;
}
export default function HomeScreen(){
 const [cases,setCases]=useState<RecentCase[]>([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [signedIn,setSignedIn]=useState(false);
 const [error,setError]=useState('');
 const [localStats,setLocalStats]=useState<{evidence:number;analyses:number}|null>(null);
 const loadLocalStats=useCallback(async()=>{try{const [evidence,analyses]=await Promise.all([listLocalEvidence(),listLocalAnalyses()]);setLocalStats({evidence:evidence.length,analyses:analyses.length});}catch{setLocalStats(null);}},[]);
 const load=useCallback(async()=>{
  if(!supabase){setError('خدمة الحساب غير مهيأة / Account service is not configured');setLoading(false);return;}
  const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
  if(sessionError){setError('تعذر التحقق من جلسة الحساب / Could not verify account session');setLoading(false);return;}
  const user=sessionData.session?.user;setSignedIn(!!user);
  if(!user){setCases([]);setLoading(false);setError('');return;}
  const {data,error:queryError}=await supabase.from('referee_cases').select('id,title,status,created_at').order('created_at',{ascending:false}).limit(5);
  if(queryError)setError('تعذر تحميل الحالات المحفوظة / Could not load saved cases');
  else{setError('');setCases((data??[]) as RecentCase[]);}
  setLoading(false);
 },[]);
 useEffect(()=>{const {data:{subscription}}=supabase?.auth.onAuthStateChange(()=>{void load()})??{data:{subscription:{unsubscribe:()=>{}}}};void load();void loadLocalStats();return()=>subscription.unsubscribe();},[load,loadLocalStats]);
 useFocusEffect(useCallback(()=>{void load();void loadLocalStats();},[load,loadLocalStats]));
 const refresh=async()=>{setRefreshing(true);await Promise.all([load(),loadLocalStats()]);setRefreshing(false);};
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:19,paddingTop:58,paddingBottom:42,gap:19}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.mint}/>}>
  <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
   <View style={{gap:5}}><Eyebrow>NOVA REF  /  INTELLIGENCE SUITE</Eyebrow><Text style={{color:C.white,fontSize:13,fontWeight:'800',letterSpacing:2}}>TRUTH IN EVERY DETAIL</Text></View>
   <View style={{borderWidth:1,borderColor:'#32645D',backgroundColor:'#102923',borderRadius:13,paddingHorizontal:11,paddingVertical:8}}><Text style={{color:C.mint,fontSize:9,fontWeight:'900'}}>LOCAL FIRST</Text></View>
  </View>
  <View style={{backgroundColor:'#101E31',borderColor:'#31516C',borderWidth:1,borderRadius:26,padding:21,gap:14,overflow:'hidden'}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Eyebrow>REFEREE DECISION INTELLIGENCE</Eyebrow><Text style={{color:C.cyan,fontSize:23,fontWeight:'900'}}>◈</Text></View>
   <Text style={{color:C.white,fontSize:31,fontWeight:'900',lineHeight:40}}>غرفة الحقيقة{"\n"}والذكاء التحكيمي</Text>
   <Text style={{color:C.muted,fontSize:13,lineHeight:22}}>من الفيديو إلى الدليل. تحليل منضبط، مراجعة شفافة، ونتيجة لا تتجاوز ما تثبته الصورة.</Text>
   <Link href="/(tabs)/case" asChild><TouchableOpacity accessibilityRole="button" activeOpacity={0.85} style={{backgroundColor:C.mint,borderRadius:15,paddingVertical:15,paddingHorizontal:17,alignItems:'center',marginTop:3}}><Text style={{color:'#06151A',fontWeight:'900',fontSize:14}}>＋  ابدأ ملف واقعة جديد</Text><Text style={{color:'#17433F',fontSize:9,fontWeight:'800',marginTop:3,letterSpacing:1}}>START EVIDENCE REVIEW</Text></TouchableOpacity></Link>
   <View style={{flexDirection:'row',gap:8}}>{['خصوصية محلية','دليل قبل القرار','مراجعة بشرية'].map(x=><View key={x} style={{flex:1,backgroundColor:'#0B1727',borderRadius:10,padding:8,borderWidth:1,borderColor:'#263B56'}}><Text style={{color:C.muted,fontSize:9,textAlign:'center',fontWeight:'800'}}>{x}</Text></View>)}</View>
  </View>
  <View style={{flexDirection:'row',gap:9}}>
   <View style={{flex:1,backgroundColor:C.surface,borderWidth:1,borderColor:C.line,borderRadius:16,padding:13,gap:5}}><Text style={{color:C.muted,fontSize:9,fontWeight:'900'}}>LOCAL EVIDENCE</Text><Text style={{color:C.mint,fontSize:25,fontWeight:'900'}}>{localStats?localStats.evidence:'—'}</Text><Text style={{color:C.muted,fontSize:10}}>ملفات أدلة على الجهاز</Text></View>
   <View style={{flex:1,backgroundColor:C.surface,borderWidth:1,borderColor:C.line,borderRadius:16,padding:13,gap:5}}><Text style={{color:C.muted,fontSize:9,fontWeight:'900'}}>LOCAL ANALYSES</Text><Text style={{color:C.cyan,fontSize:25,fontWeight:'900'}}>{localStats?localStats.analyses:'—'}</Text><Text style={{color:C.muted,fontSize:10}}>سجلات رصد محفوظة</Text></View>
  </View>
  <View style={{gap:11}}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'}}><View style={{gap:4}}><Eyebrow>YOUR WORKSPACE</Eyebrow><Text style={{color:C.white,fontSize:20,fontWeight:'900'}}>مركز التحليل</Text></View><Text style={{color:C.muted,fontSize:10}}>04 MODULES</Text></View>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
    <ActionTile href="/(tabs)/analysis" tag="01 / ANALYSIS ROOM" title="غرفة التحليل" subtitle="فحص محلي وسلامة الأدلة" accent={C.mint}/><ActionTile href="/(tabs)/truth-room" tag="02 / CASE REVIEW" title="غرفة المراجعة" subtitle="ملفات الوقائع وحالة الأدلة" accent={C.mint}/>
    <ActionTile href="/(tabs)/case" tag="03 / VIDEO INTAKE" title="استوديو الفيديو" subtitle="معاينة واستخراج وحفظ محلي" accent={C.cyan}/>
    <ActionTile href="/(tabs)/report" tag="04 / REPORTS" title="استوديو التقارير" subtitle="تقارير الحالة وسجل المراجعة" accent="#B6A2FF"/>
    <ActionTile href="/(tabs)/account" tag="05 / SECURITY" title="الحساب والأمان" subtitle="إدارة الجلسة وإعدادات الحساب" accent={C.amber}/>
   </View>
  </View>
  <View style={[panel,{gap:13}]}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><View style={{gap:4}}><Eyebrow>CASE ARCHIVE</Eyebrow><Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>الملفات الأخيرة</Text></View><Link href="/(tabs)/truth-room" style={{color:C.mint,fontSize:11,fontWeight:'900'}}>عرض الكل ←</Link></View>
   {!isSupabaseConfigured?<Text style={{color:C.amber,lineHeight:21}}>خدمة البيانات غير مهيأة. لا يمكن تحميل الملفات الآن.</Text>:loading?<ActivityIndicator color={C.mint}/>:error?<Text style={{color:C.amber,lineHeight:21}}>{error}</Text>:!signedIn?<View style={{gap:8}}><Text style={{color:C.muted,lineHeight:21,fontSize:12}}>يمكنك متابعة ملفاتك المرتبطة بالحساب بعد تسجيل الدخول.</Text><Link href="/(tabs)/account" style={{color:C.mint,fontWeight:'900'}}>فتح الحساب ←</Link></View>:cases.length===0?<Text style={{color:C.muted,lineHeight:21,fontSize:12}}>لا توجد ملفات مرتبطة بالحساب بعد. ابدأ بملف واقعة جديد.</Text>:cases.map(item=><Link key={item.id} href={{pathname:'/case/[id]',params:{id:item.id}}} asChild><TouchableOpacity style={{borderTopWidth:1,borderTopColor:C.line,paddingTop:12,gap:5}}><Text style={{color:C.white,fontWeight:'800'}}>{item.title}</Text><Text style={{color:C.muted,fontSize:11}}>{item.status} · {new Date(item.created_at).toLocaleDateString()}</Text></TouchableOpacity></Link>)}
  </View>
  <View style={{backgroundColor:'#211B13',borderColor:'#57452A',borderWidth:1,borderRadius:17,padding:15,gap:7}}><Text style={{color:C.amber,fontWeight:'900',fontSize:12}}>معيار النزاهة · INTEGRITY STANDARD</Text><Text style={{color:'#D7C8AC',fontSize:11,lineHeight:19}}>التحليل الآلي ليس قرارًا رسميًا. لا نعرض كشفًا أو قياسًا أو خط تسلل أو استنتاجًا قانونيًا قبل توافر الدليل والتحقق من صلاحية النموذج والمصدر.</Text></View>
  <Text style={{color:'#62738A',fontSize:9,textAlign:'center',letterSpacing:1}}>NOVA REF  ·  TRUTH IN EVERY DETAIL. FAIRNESS IN EVERY DECISION.</Text>
 </ScrollView>;
}
