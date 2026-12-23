import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {useFocusEffect,Link} from 'expo-router';
import {listLocalEvidence,verifyLocalEvidence,type SavedEvidenceSummary} from '../../src/evidence/localEvidenceStore';

const C={bg:'#070B14',surface:'#0D1625',panel:'#111E30',line:'#263B56',mint:'#75E2CF',cyan:'#6ABCEB',white:'#F3F7FC',muted:'#9EADC2',amber:'#F0C77A',red:'#F08E8E'};
type AuditState='idle'|'running'|'passed'|'failed';
function Stage({number,title,subtitle,state}:{number:string;title:string;subtitle:string;state:'passed'|'failed'|'blocked'|'pending'}) {
 const color=state==='passed'?C.mint:state==='failed'?C.red:state==='blocked'?C.amber:C.muted;
 const label=state==='passed'?'مكتمل / VERIFIED':state==='failed'?'فشل / FAILED':state==='blocked'?'متوقف بوضوح / BLOCKED':'لم يبدأ / NOT RUN';
 return <View style={{flexDirection:'row',gap:12,paddingVertical:12,borderTopWidth:1,borderTopColor:C.line}}>
  <View style={{width:30,height:30,borderRadius:10,backgroundColor:'#14243A',alignItems:'center',justifyContent:'center'}}><Text style={{color:C.cyan,fontWeight:'900'}}>{number}</Text></View>
  <View style={{flex:1,gap:4}}><Text style={{color:C.white,fontSize:13,fontWeight:'900'}}>{title}</Text><Text style={{color:C.muted,fontSize:11,lineHeight:17}}>{subtitle}</Text></View>
  <Text style={{color,fontSize:9,fontWeight:'900',alignSelf:'center'}}>{label}</Text>
 </View>;
}
export default function AnalysisRoomScreen(){
 const [items,setItems]=useState<SavedEvidenceSummary[]>([]);
 const [selected,setSelected]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [audit,setAudit]=useState<AuditState>('idle');
 const [integrity,setIntegrity]=useState<boolean|null>(null);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{try{const found=await listLocalEvidence();setItems(found);setSelected(current=>current&&found.some(x=>x.id===current)?current:found[0]?.id??null);setError('');}catch(e){setError(e instanceof Error?e.message:'تعذر قراءة أرشيف الأدلة المحلي.');}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const current=items.find(x=>x.id===selected)??null;
 const runAudit=async()=>{if(!current||audit==='running')return;setAudit('running');setIntegrity(null);setError('');try{const valid=await verifyLocalEvidence(current.id);setIntegrity(valid);setAudit(valid?'passed':'failed');}catch(e){setIntegrity(false);setAudit('failed');setError(e instanceof Error?e.message:'تعذر إكمال فحص سلامة الأدلة.');}};
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false);};
 const panel={backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:19,padding:16,gap:11} as const;
 const state=audit==='passed'?'passed':audit==='failed'?'failed':'pending';
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:19,paddingTop:56,paddingBottom:42,gap:16}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.mint}/>}>
  <View style={{gap:5}}><Text style={{color:C.mint,fontSize:10,fontWeight:'900',letterSpacing:2}}>NOVA REF / LOCAL ANALYSIS ROOM</Text><Text style={{color:C.white,fontSize:27,fontWeight:'900'}}>غرفة التحليل المحلية</Text><Text style={{color:C.muted,fontSize:12,lineHeight:20}}>فحص مصدر الأدلة وسلامتها قبل أي محاولة استدلال. لا يغادر الفيديو أو الإطارات هذا الجهاز.</Text></View>
  <View style={{backgroundColor:'#102923',borderColor:'#32645D',borderWidth:1,borderRadius:16,padding:14,gap:5}}><Text style={{color:C.mint,fontWeight:'900'}}>LOCAL-ONLY EVIDENCE BOUNDARY</Text><Text style={{color:C.white,fontSize:11,lineHeight:19}}>هذه الشاشة لا تستدعي Supabase أو Gemini أو أي خدمة شبكية. فحص السلامة محلي. لا يوجد بعد نموذج رؤية كروية معتمد ومثبت داخل التطبيق؛ لذلك لن نصطنع كشفًا أو قرارًا.</Text></View>
  <View style={panel}><Text style={{color:C.white,fontSize:16,fontWeight:'900'}}>اختيار ملف الأدلة / Select evidence</Text>
   {loading?<ActivityIndicator color={C.mint}/>:items.length===0?<View style={{gap:9}}><Text style={{color:C.muted,fontSize:12}}>لا توجد أدلة محلية محفوظة على هذا الجهاز بعد.</Text><Link href="/(tabs)/case" style={{color:C.mint,fontWeight:'900'}}>فتح استوديو الفيديو ←</Link></View>:items.map(item=><TouchableOpacity key={item.id} onPress={()=>{setSelected(item.id);setAudit('idle');setIntegrity(null);}} style={{borderWidth:1,borderColor:selected===item.id?C.mint:C.line,backgroundColor:selected===item.id?'#122A2A':'#0B1422',borderRadius:12,padding:12,gap:5}}><Text style={{color:C.white,fontWeight:'800',fontSize:12}} numberOfLines={1}>{item.originalFileName||item.id}</Text><Text style={{color:C.muted,fontSize:10}}>{new Date(item.createdAt).toLocaleString()} · {item.frameCount} إطارات · {Math.round(item.sizeBytes/1024/1024*10)/10} MB</Text></TouchableOpacity>)}
  </View>
  {current?<><View style={panel}><View style={{gap:4}}><Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1}}>EVIDENCE PREFLIGHT / 01</Text><Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>بوابة التحقق من الأدلة</Text></View>
   <Stage number="01" title="ملف المصدر والبيانات الوصفية" subtitle="تم العثور على سجل محلي وبيانات الفيديو المحفوظة." state="passed"/>
   <Stage number="02" title="سلامة الفيديو والإطارات SHA-256" subtitle="يُعاد حساب بصمة الفيديو وكل إطار محفوظ ومقارنتها بالسجل." state={audit==='running'?'pending':audit==='idle'?'pending':state}/>
   <Stage number="03" title="جاهزية نموذج الرؤية الحاسوبية" subtitle="لا يوجد حتى الآن نموذج كرة قدم محلي تم التحقق من ترخيصه وتوافقه ودقته على Android." state="blocked"/>
   <Stage number="04" title="كشف اللاعبين والكرة وتتبعهم" subtitle="لم يتم تشغيل كاشف أو متتبع؛ لا توجد نتائج رصد يمكن عرضها." state="blocked"/>
   <Stage number="05" title="تصنيف الواقعة والتحليل القانوني" subtitle="متوقف حتى اعتماد النموذج والتحقق من الأدلة ومراجع IFAB المناسبة." state="blocked"/>
   <TouchableOpacity disabled={audit==='running'} onPress={()=>void runAudit()} style={{backgroundColor:C.mint,borderRadius:12,padding:14,alignItems:'center',opacity:audit==='running'?0.6:1}}><Text style={{color:'#06151A',fontWeight:'900'}}>{audit==='running'?'جارٍ التحقق محليًا…':'تشغيل فحص سلامة الأدلة / VERIFY EVIDENCE'}</Text></TouchableOpacity>
   {audit==='passed'?<Text style={{color:C.mint,fontSize:12,fontWeight:'800'}}>نجح فحص سلامة النسخة المحلية. هذا لا يعني أن الواقعة قد تم تحليلها.</Text>:null}
   {audit==='failed'?<Text style={{color:C.red,fontSize:12,fontWeight:'800'}}>فشل فحص سلامة الأدلة. لا تستخدم هذا الملف للتحليل.</Text>:null}
   {!!error?<Text style={{color:C.amber,fontSize:11}}>{error}</Text>:null}
   <Text style={{color:C.muted,fontSize:10,lineHeight:17}}>بصمة المصدر المسجلة: {current.sha256}</Text>
  </View>
  <View style={[panel,{borderColor:'#57452A',backgroundColor:'#211B13'}]}><Text style={{color:C.amber,fontWeight:'900'}}>الحالة الحالية / CURRENT RESULT</Text><Text style={{color:C.white,fontSize:19,fontWeight:'900'}}>أدلة غير كافية للتحليل التحكيمي</Text><Text style={{color:'#D7C8AC',fontSize:11,lineHeight:19}}>يمكن التحقق من سلامة الملف وعينات الإطارات فقط. لا يمكن استنتاج تسلل أو مخالفة أو ركلة جزاء أو صحة هدف قبل تشغيل نموذج موثوق واجتياز اختبارات الدقة.</Text><Text style={{color:C.amber,fontSize:10,fontWeight:'900'}}>INSUFFICIENT_EVIDENCE · MODEL_NOT_VALIDATED</Text></View></>:null}
  <View style={{gap:7}}><Text style={{color:C.muted,fontSize:10,textAlign:'center'}}>NOVA REF · TRUTH IN EVERY DETAIL. FAIRNESS IN EVERY DECISION.</Text><Link href="/(tabs)/case" style={{color:C.mint,textAlign:'center',fontWeight:'900'}}>إضافة فيديو جديد ←</Link></View>
 </ScrollView>;
}
