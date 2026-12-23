import {useCallback,useState} from 'react';
import {ScrollView,Text,TouchableOpacity,View} from 'react-native';
import {Link,useFocusEffect} from 'expo-router';
import {localMediaVault,type LocalCaseRecord} from '../../src/native/local-media-vault';

const C={bg:'#070C16',panel:'#101A2A',panelAlt:'#142238',line:'#263A53',mint:'#74E0CD',white:'#F4F7FC',muted:'#A8B6C9',amber:'#F4C978',blue:'#8FB8FF'};
export default function HomeScreen(){
 const [cases,setCases]=useState<LocalCaseRecord[]>([]);
 const [ledgerStatus,setLedgerStatus]=useState('جارٍ التحقق من سجل الأدلة المحلي… / Verifying local ledger…');
 useFocusEffect(useCallback(()=>{
  let active=true;
  (async()=>{
   try{
    const integrity=await localMediaVault.verifyLedger();
    if(!integrity.verified)throw new Error('Ledger integrity verification failed');
    const records=await localMediaVault.listCases();
    if(active){setCases(records.sort((a,b)=>b.updatedAt-a.updatedAt));setLedgerStatus('سجل الأدلة سليم · '+integrity.eventCount+' حدث موثق / Ledger verified · '+integrity.eventCount+' authenticated events');}
   }catch{
    if(active)setLedgerStatus('تعذر التحقق من السجل المحلي؛ أوقفنا عرض الحالات لحماية الأدلة. / Local ledger verification failed; case listing is blocked.');
   }
  })();
  return()=>{active=false};
 },[]));
 const panel={backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:20,padding:17,gap:10} as const;
 const action=(href:'/(tabs)/case'|'/(tabs)/truth-room'|'/(tabs)/report'|'/(tabs)/account',eyebrow:string,title:string,description:string,accent:string)=><Link href={href} asChild><TouchableOpacity accessibilityRole="button" style={[panel,{flex:1,minWidth:'46%',borderColor:accent+'66'}]}><Text style={{color:accent,fontSize:10,fontWeight:'900',letterSpacing:1}}>{eyebrow}</Text><Text style={{color:C.white,fontSize:16,fontWeight:'900'}}>{title}</Text><Text style={{color:C.muted,fontSize:12,lineHeight:18}}>{description}</Text></TouchableOpacity></Link>;
 return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:58,paddingBottom:42,gap:18}}>
  <View style={{gap:5}}><Text style={{color:C.mint,fontSize:12,letterSpacing:3,fontWeight:'900'}}>NOVA REF · DECISION INTELLIGENCE</Text><Text style={{color:C.white,fontSize:30,fontWeight:'900'}}>غرفة الحقيقة</Text><Text style={{color:C.muted,fontSize:15}}>REFEREE DECISION INTELLIGENCE</Text></View>
  <View style={[panel,{backgroundColor:C.panelAlt,borderColor:'#38675F',padding:20}]}>
   <Text style={{color:C.mint,fontSize:11,fontWeight:'900',letterSpacing:1}}>LOCAL EVIDENCE · LAW AWARE · TRANSPARENT</Text>
   <Text style={{color:C.white,fontSize:21,fontWeight:'900',lineHeight:30}}>كل قرار يبدأ بالدليل، وليس بالافتراض.</Text>
   <Text style={{color:C.muted,lineHeight:23}}>أضف مقطع الواقعة إلى مخزن الأدلة المشفّر على جهاز Android. لن تُرسل الفيديوهات أو الإطارات أو الأدلة المشتقة إلى خادم. ولا يصدر التطبيق حكمًا قبل اكتمال التحليل والتحقق من كفاية الأدلة.</Text>
   <Link href="/(tabs)/case" asChild><TouchableOpacity accessibilityRole="button" style={{backgroundColor:C.mint,borderRadius:13,padding:15,alignItems:'center',marginTop:4}}><Text style={{color:'#06131A',fontWeight:'900'}}>＋ إنشاء ملف واقعة / NEW CASE</Text></TouchableOpacity></Link>
  </View>
  <View style={{gap:10}}><Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>مركز العمل / WORKSPACE</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
   {action('/(tabs)/truth-room','01 · REVIEW','غرفة الحقيقة','حالة جاهزية المحرك المحلي ومراجعة الأدلة',C.mint)}
   {action('/(tabs)/report','02 · REPORTS','استوديو التقارير','التقارير المحلية الموثقة فقط',C.blue)}
   {action('/(tabs)/account','03 · IDENTITY','الحساب والأمان','إعدادات الحساب والجلسة',C.amber)}
   {action('/(tabs)/case','04 · EVIDENCE','إضافة الأدلة','إرفاق فيديو الواقعة وحفظه محليًا',C.mint)}
  </View></View>
  <View style={{gap:10}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
    <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>ملفات الحالات المحلية / LOCAL CASES</Text>
    <Text style={{color:C.mint,fontSize:11,fontWeight:'800'}}>{cases.length} CASES</Text>
   </View>
   <Text style={{color:C.muted,fontSize:11,lineHeight:18}}>{ledgerStatus}</Text>
   {cases.length===0?<View style={[panel,{alignItems:'center'}]}><Text style={{color:C.muted,fontSize:13}}>لا توجد حالات محلية محفوظة بعد / No local cases saved yet.</Text></View>:
    cases.map(item=><Link key={item.caseId} href={{pathname:'/case/[id]',params:{id:item.caseId}}} asChild>
     <TouchableOpacity accessibilityRole="button" style={[panel,{borderColor:'#315D58'}]}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}>
       <Text numberOfLines={1} style={{color:C.white,fontSize:15,fontWeight:'900',flex:1}}>{item.title}</Text>
       <Text style={{color:C.mint,fontSize:10,fontWeight:'900'}}>LOCAL</Text>
      </View>
      <Text style={{color:C.muted,fontSize:12}}>{item.incidentType} · {item.eventCount} ledger events</Text>
      <Text style={{color:C.muted,fontSize:11}}>آخر تحديث / Updated: {new Date(item.updatedAt).toLocaleString()}</Text>
      <Text style={{color:C.mint,fontSize:11,fontWeight:'800'}}>فتح ملف الحالة ومراجعة الأدلة ←</Text>
     </TouchableOpacity>
    </Link>)
   }
  </View>
  <View style={[panel,{gap:9}]}>
   <Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>حالة التطوير / ENGINE STATUS</Text>
   <Text style={{color:C.amber,fontWeight:'800'}}>محرك الرؤية المحلي قيد الاستكمال / On-device vision engine in progress</Text>
   <Text style={{color:C.muted,lineHeight:22}}>مخزن Android المشفّر وسجل الحالات المحلي المترابط متاحان كأساس أولي. اكتشاف اللاعبين والكرة، التتبع، تحديد لحظة لعب الكرة، والمعايرة الهندسية لم تُعتمد بعد. لن نعرض قياسات أو قرارات مصطنعة.</Text>
  </View>
  <View style={{gap:6,paddingHorizontal:3}}><Text style={{color:C.amber,fontSize:12,fontWeight:'900'}}>نزاهة التحليل / ANALYSIS INTEGRITY</Text><Text style={{color:C.muted,fontSize:12,lineHeight:20}}>NOVA REF أداة مساعدة وليست جهة تحكيم رسمية. لا تُعد مخرجاته قرارًا رسميًا. لا تُنشأ خطوط تسلل أو قياسات أو إحالات قانونية غير مثبتة، ويجب الامتناع عن الحسم عند نقص الأدلة.</Text></View>
 </ScrollView>;
}
