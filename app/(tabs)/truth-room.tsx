import {useCallback,useMemo,useState} from 'react';
import {ActivityIndicator,RefreshControl,ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {listLocalEvidence,type SavedEvidenceSummary} from '../../src/evidence/localEvidenceStore';
import {listLocalAnalyses,type LocalAnalysisRecord} from '../../src/evidence/localAnalysisStore';

type Filter='all'|'analyzed'|'review';
const C={bg:'#080D18',panel:'#111B2B',line:'#293A52',mint:'#70D6C5',white:'#FFFFFF',muted:'#AAB8CC',amber:'#F2C879'};
export default function TruthRoomScreen(){
 const [evidence,setEvidence]=useState<SavedEvidenceSummary[]>([]);
 const [analyses,setAnalyses]=useState<LocalAnalysisRecord[]>([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState('');
 const [filter,setFilter]=useState<Filter>('all');
 const load=useCallback(async()=>{try{const [localEvidence,localAnalyses]=await Promise.all([listLocalEvidence(),listLocalAnalyses()]);setEvidence(localEvidence);setAnalyses(localAnalyses);setError('');}catch(e){setError(e instanceof Error?e.message:'تعذر قراءة الأرشيف المحلي.');}finally{setLoading(false);}},[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const latestByEvidence=useMemo(()=>{const map=new Map<string,LocalAnalysisRecord>();for(const record of analyses)if(!map.has(record.evidenceId))map.set(record.evidenceId,record);return map;},[analyses]);
 const filtered=useMemo(()=>evidence.filter(item=>{const record=latestByEvidence.get(item.id);if(filter==='analyzed')return !!record;if(filter==='review')return !record;return true;}),[evidence,filter,latestByEvidence]);
 const refresh=async()=>{setRefreshing(true);await load();setRefreshing(false);};
 const panel={backgroundColor:C.panel,borderRadius:16,borderWidth:1,borderColor:C.line,padding:15,gap:9} as const;
 const pill=(label:string,active:boolean,onPress:()=>void)=><TouchableOpacity onPress={onPress} style={{paddingVertical:9,paddingHorizontal:13,borderRadius:20,borderWidth:1,borderColor:active?C.mint:C.line,backgroundColor:active?'#15302F':'#111B2B'}}><Text style={{color:active?C.mint:C.muted,fontWeight:'800',fontSize:12}}>{label}</Text></TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:58,paddingBottom:40,gap:16}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.mint}/>}>
  <Text style={{color:C.mint,fontSize:12,fontWeight:'900',letterSpacing:2}}>NOVA REF · LOCAL EVIDENCE DESK</Text>
  <Text style={{color:C.white,fontSize:28,fontWeight:'900'}}>غرفة الحقيقة التحكيمية</Text>
  <Text style={{color:C.muted,lineHeight:22}}>أرشيف الأدلة وسجل الرصد على هذا الجهاز فقط. لا تُحمّل هذه الشاشة ملفات أو نتائج من خادم خارجي.</Text>
  <View style={[panel,{borderColor:'#38645E'}]}>
   <Text style={{color:C.mint,fontWeight:'900',fontSize:17}}>مركز مراجعة الأدلة المحلي</Text>
   <Text style={{color:C.white,lineHeight:22}}>1. ملف الفيديو الأصلي وبصمته الرقمية.</Text>
   <Text style={{color:C.white,lineHeight:22}}>2. الإطارات المحفوظة وتوقيتاتها وبصماتها.</Text>
   <Text style={{color:C.white,lineHeight:22}}>3. نتائج الرصد العام التي أُنجزت محليًا.</Text>
   <Text style={{color:C.white,lineHeight:22}}>4. نواقص الأدلة وحدود النموذج؛ لا يصدر قرار تحكيمي غير متحقق منه.</Text>
   <Link href="/(tabs)/case" style={{color:C.mint,fontWeight:'900',paddingTop:5}}>＋ إضافة فيديو جديد / Add video</Link>
  </View>
  <View style={{flexDirection:'row',gap:9}}>
   <View style={[panel,{flex:1}]}><Text style={{color:C.muted,fontSize:11}}>الأدلة المحلية</Text><Text style={{color:C.white,fontSize:24,fontWeight:'900'}}>{evidence.length}</Text></View>
   <View style={[panel,{flex:1}]}><Text style={{color:C.muted,fontSize:11}}>سجلات الرصد</Text><Text style={{color:C.white,fontSize:24,fontWeight:'900'}}>{analyses.length}</Text></View>
  </View>
  <View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>
   {pill('كل الأدلة / All',filter==='all',()=>setFilter('all'))}
   {pill('تم الرصد / Analyzed',filter==='analyzed',()=>setFilter('analyzed'))}
   {pill('تحتاج تحليل / Review',filter==='review',()=>setFilter('review'))}
  </View>
  <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>سجل الأدلة / Local Evidence Ledger</Text>
  {loading?<ActivityIndicator color={C.mint}/>:error?<Text style={{color:C.amber}}>{error}</Text>:filtered.length===0?<View style={panel}><Text style={{color:C.white,fontWeight:'800'}}>لا توجد نتائج لهذا العرض.</Text><Text style={{color:C.muted}}>لن نعرض حالات أو نتائج تجريبية. أضف فيديو من استوديو الفيديو أو غيّر عامل التصفية.</Text></View>:filtered.map(item=>{const record=latestByEvidence.get(item.id);return <View key={item.id} style={panel}>
   <Text style={{color:C.white,fontWeight:'900'}}>{item.originalFileName||item.id}</Text>
   <Text style={{color:C.muted,fontSize:11}}>{new Date(item.createdAt).toLocaleString()} · {item.frameCount} إطارات محفوظة · {(item.sizeBytes/1048576).toFixed(1)} MB</Text>
   <Text numberOfLines={2} style={{color:C.muted,fontSize:10}}>SHA-256: {item.sha256}</Text>
   {record?<><Text style={{color:C.mint,fontSize:11,fontWeight:'900'}}>رصد محلي محفوظ · {record.detectionCount} عناصر عامة · {record.frameCount} إطارات</Text><Text style={{color:C.amber,fontSize:10,fontWeight:'900'}}>لا يوجد قرار تحكيمي · REFEREE_MODEL_NOT_VALIDATED</Text><Text style={{color:C.muted,fontSize:10}}>آخر رصد: {new Date(record.createdAt).toLocaleString()}</Text><Link href="/(tabs)/report" style={{color:C.mint,fontWeight:'900'}}>فتح سجل الرصد والتقرير ←</Link></>:<Text style={{color:C.amber,fontSize:11,fontWeight:'800'}}>لم يُنفذ الرصد المحلي بعد / Awaiting local detection</Text>}
   <Link href="/(tabs)/analysis" style={{color:C.mint,fontWeight:'900'}}>فتح غرفة التحليل ←</Link>
  </View>})}
  <View style={panel}><Text style={{color:C.white,fontWeight:'900'}}>مبدأ النزاهة / Integrity rule</Text><Text style={{color:C.muted,lineHeight:21}}>غياب الدليل ليس دليلاً على وقوع المخالفة أو عدم وقوعها. الرصد العام لا يثبت التلامس أو النية أو المخالفة، ولا يحل محل المراجعة البشرية أو القوانين الرسمية.</Text></View>
 </ScrollView>;
}
