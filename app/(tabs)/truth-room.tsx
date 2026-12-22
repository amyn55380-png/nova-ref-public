import {useCallback,useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {supabase} from '@/lib/supabase';

type CaseRow={id:string;title:string;competition:string|null;minute:number|null;incident_type:string;status:string;created_at:string};
type AnalysisRow={case_id:string;created_at:string;human_review_status:string|null;result:{summary?:string;outcome?:string;confidence?:string;analysis_mode?:string;video_analysis_status?:string;video_observations?:{timestamp:string;observation:string;visibility:string}[];missing_evidence?:string[];citations?:unknown[]}};
type Filter='all'|'review'|'video';
const C={bg:'#080D18',panel:'#111B2B',line:'#293A52',mint:'#70D6C5',white:'#FFFFFF',muted:'#AAB8CC',amber:'#F2C879'};
export default function TruthRoomScreen(){
 const [cases,setCases]=useState<CaseRow[]>([]),[analyses,setAnalyses]=useState<AnalysisRow[]>([]),[loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState(''),[filter,setFilter]=useState<Filter>('all');
 const load=useCallback(async()=>{if(!supabase){setError('Supabase غير مهيأ / Supabase is not configured');setLoading(false);return;}setError('');const {data:sessionData,error:sessionError}=await supabase.auth.getSession();if(sessionError){setCases([]);setAnalyses([]);setError(sessionError.message);setLoading(false);return;}if(!sessionData.session){setCases([]);setAnalyses([]);setError('سجّل الدخول من تبويب الحساب لعرض الحالات / Sign in from Account to view cases.');setLoading(false);return;}const {data:auth,error:authError}=await supabase.auth.getUser();if(authError||!auth.user){setCases([]);setAnalyses([]);setError('انتهت جلسة الدخول. سجّل الدخول مرة أخرى / Session expired. Please sign in again.');setLoading(false);return;}const {data:rows,error:caseError}=await supabase.from('referee_cases').select('id,title,competition,minute,incident_type,status,created_at').eq('created_by',auth.user.id).order('created_at',{ascending:false}).limit(40);if(caseError){setError(caseError.message);setLoading(false);return;}const list=(rows??[]) as CaseRow[];setCases(list);if(list.length){const {data:results,error:analysisError}=await supabase.from('case_analyses').select('case_id,created_at,human_review_status,result').in('case_id',list.map(x=>x.id)).order('created_at',{ascending:false});if(analysisError)setError(analysisError.message);else setAnalyses((results??[]) as AnalysisRow[]);}else setAnalyses([]);setLoading(false);},[]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const latestByCase=useMemo(()=>{const m=new Map<string,AnalysisRow>();for(const a of analyses)if(!m.has(a.case_id))m.set(a.case_id,a);return m;},[analyses]);
 const filtered=useMemo(()=>cases.filter(c=>{const a=latestByCase.get(c.id);if(filter==='review')return !a||a.human_review_status!=='reviewed';if(filter==='video')return a?.result?.video_analysis_status==='video_processed';return true;}),[cases,filter,latestByCase]);
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false)};
 const panel={backgroundColor:C.panel,borderRadius:16,borderWidth:1,borderColor:C.line,padding:15,gap:9} as const;
 const pill=(label:string,active:boolean,onPress:()=>void)=><TouchableOpacity onPress={onPress} style={{paddingVertical:9,paddingHorizontal:13,borderRadius:20,borderWidth:1,borderColor:active?C.mint:C.line,backgroundColor:active?'#15302F':'#111B2B'}}><Text style={{color:active?C.mint:C.muted,fontWeight:'800',fontSize:12}}>{label}</Text></TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:58,paddingBottom:40,gap:16}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.mint}/>}>
  <Text style={{color:C.mint,fontSize:12,fontWeight:'900',letterSpacing:2}}>NOVA REF · INTELLIGENCE DESK</Text>
  <Text style={{color:C.white,fontSize:28,fontWeight:'900'}}>غرفة الحقيقة التحكيمية</Text>
  <Text style={{color:C.muted,lineHeight:22}}>مساحة مراجعة الأدلة والوقائع، لا منصة لإصدار أحكام رسمية. Every conclusion stays linked to the evidence available.</Text>
  <View style={[panel,{borderColor:'#38645E'}]}>
   <Text style={{color:C.mint,fontWeight:'900',fontSize:17}}>مركز مراجعة الأدلة / Evidence Review Hub</Text>
   <Text style={{color:C.white,lineHeight:22}}>1. الوقائع المبلغ عنها — ما كتبه المستخدم.</Text>
   <Text style={{color:C.white,lineHeight:22}}>2. المشاهدات المرئية — ما ظهر فعلياً في المرفق.</Text>
   <Text style={{color:C.white,lineHeight:22}}>3. نقاط النقص — ما لا تسمح الزاوية أو جودة الفيديو بإثباته.</Text>
   <Text style={{color:C.white,lineHeight:22}}>4. المرجع — لا يُعرض كقانون رسمي إلا إذا كان موثقاً ومتاحاً في قاعدة المصادر.</Text>
   <Link href="/(tabs)/case" style={{color:C.mint,fontWeight:'900',paddingTop:5}}>＋ ابدأ ملف واقعة جديد / Start a case</Link>
  </View>
  <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
   {pill('كل الحالات / All',filter==='all',()=>setFilter('all'))}
   {pill('تحتاج مراجعة / Review',filter==='review',()=>setFilter('review'))}
   {pill('فيديو محلل / Video',filter==='video',()=>setFilter('video'))}
  </View>
  <View style={{flexDirection:'row',gap:9}}>
   <View style={[panel,{flex:1}]}><Text style={{color:C.muted,fontSize:11}}>ملفات محملة / Cases</Text><Text style={{color:C.white,fontSize:24,fontWeight:'900'}}>{cases.length}</Text></View>
   <View style={[panel,{flex:1}]}><Text style={{color:C.muted,fontSize:11}}>تحليلات محفوظة / Analyses</Text><Text style={{color:C.white,fontSize:24,fontWeight:'900'}}>{latestByCase.size}</Text></View>
  </View>
  <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>سجل المراجعة / Review Ledger</Text>
  {loading?<ActivityIndicator color={C.mint}/>:error?<Text style={{color:C.amber}}>{error}</Text>:filtered.length===0?<View style={panel}><Text style={{color:C.white,fontWeight:'800'}}>لا توجد نتائج لهذا العرض.</Text><Text style={{color:C.muted}}>لن نعرض حالات أو نتائج تجريبية. أنشئ حالة حقيقية أو غيّر عامل التصفية.</Text></View>:filtered.map(c=>{const a=latestByCase.get(c.id),r=a?.result,observations=r?.video_observations??[];const review=a?.human_review_status==='reviewed';return <Link key={c.id} href={{pathname:'/case/[id]',params:{id:c.id}}} asChild><TouchableOpacity style={panel}>
   <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{color:C.white,fontWeight:'900',flex:1}}>{c.title}</Text><Text style={{color:review?C.mint:C.amber,fontSize:11,fontWeight:'800'}}>{review?'مراجعة بشرية':'بانتظار المراجعة'}</Text></View>
   <Text style={{color:C.muted,fontSize:12}}>{c.competition||'مسابقة غير محددة'} · {c.minute===null?'دقيقة غير محددة':c.minute+'′'} · {c.incident_type}</Text>
   {r?<><Text numberOfLines={3} style={{color:C.white,lineHeight:21}}>{r.summary||r.outcome||'تم حفظ التحليل.'}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Text style={{color:r.analysis_mode==='official_grounded'?C.mint:C.amber,fontSize:11,fontWeight:'800'}}>{r.analysis_mode==='official_grounded'?'مراجع رسمية موثقة':'تحليل أولي غير رسمي'}</Text><Text style={{color:C.muted,fontSize:11}}>الثقة: {r.confidence||'غير محددة'}</Text><Text style={{color:C.muted,fontSize:11}}>ملاحظات الفيديو: {observations.length}</Text></View>{observations.slice(0,2).map((v,i)=><Text key={i} style={{color:C.muted,fontSize:12}}>• {v.timestamp}: {v.observation}</Text>)}{!!r.missing_evidence?.length&&<Text style={{color:C.amber,fontSize:12}}>نواقص الأدلة: {r.missing_evidence.length}</Text>}</>:<Text style={{color:C.amber,fontSize:12}}>لم يُحفظ تحليل لهذه الحالة بعد / No saved analysis</Text>}
   <Text style={{color:C.mint,fontWeight:'800',fontSize:12}}>فتح ملف الواقعة ومراجعة التفاصيل ←</Text>
  </TouchableOpacity></Link>})}
  <View style={panel}><Text style={{color:C.white,fontWeight:'900'}}>مبدأ NOVA REF / Integrity rule</Text><Text style={{color:C.muted,lineHeight:21}}>غياب الدليل ليس دليلاً على وقوع المخالفة أو عدم وقوعها. مستوى الثقة لا يحل محل المراجعة البشرية، ولا تُعامل المخرجات على أنها قرار رسمي.</Text></View>
 </ScrollView>
}
