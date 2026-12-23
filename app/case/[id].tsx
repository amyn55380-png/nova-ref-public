import {useEffect,useState} from 'react';
import {ScrollView,Text,View,ActivityIndicator} from 'react-native';
import {Stack,useLocalSearchParams} from 'expo-router';
import EvidenceVideoPlayer from '../../components/EvidenceVideoPlayer';
import {localMediaVault,type LocalCaseRecord,type LocalEvidenceAsset,type LocalLedgerEvent} from '../../src/native/local-media-vault';

const C={bg:'#080D18',panel:'#111B2B',line:'#293A52',mint:'#70D6C5',white:'#F4F7FC',muted:'#AAB8CC',amber:'#F2C879'};
function parsePayload(raw:string):Record<string,unknown>{try{return JSON.parse(raw) as Record<string,unknown>}catch{return {unreadable:true}}}
function display(value:unknown):string{if(value===null||value===undefined||value==='')return 'غير متاح / N/A';if(typeof value==='string'||typeof value==='number'||typeof value==='boolean')return String(value);return JSON.stringify(value)}
export default function LocalCaseDetails(){
 const params=useLocalSearchParams<{id:string|string[]}>();
 const caseId=Array.isArray(params.id)?params.id[0]:params.id;
 const [record,setRecord]=useState<LocalCaseRecord|null>(null);
 const [events,setEvents]=useState<LocalLedgerEvent[]>([]);
 const [assets,setAssets]=useState<LocalEvidenceAsset[]>([]);
 const [status,setStatus]=useState('جارٍ التحقق من سلسلة الأدلة المحلية… / Verifying local evidence chain…');
 const [busy,setBusy]=useState(true);
 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    if(!caseId)throw new Error('Missing case identifier');
    const integrity=await localMediaVault.verifyLedger();
    if(!integrity.verified)throw new Error('Ledger integrity check failed');
    const [allCases,caseEvents,caseAssets]=await Promise.all([
     localMediaVault.listCases(),localMediaVault.listLedgerEvents(caseId),localMediaVault.listAssets(caseId)
    ]);
    const found=allCases.find(item=>item.caseId===caseId);
    if(!found)throw new Error('Local case not found');
    const verifiedAssets:LocalEvidenceAsset[]=[];
    let rejected=0;
    for(const asset of caseAssets){
     try{
      const check=await localMediaVault.verifyAsset(asset.id);
      if(check.verified&&check.verifiedBytes===asset.sizeBytes&&check.sha256===asset.sha256)verifiedAssets.push(asset);
      else rejected++;
     }catch{rejected++;}
    }
    if(active){
     setRecord(found);setEvents(caseEvents);setAssets(verifiedAssets);
     setStatus('السجل المترابط سليم · '+caseEvents.length+' حدث · '+verifiedAssets.length+' دليل متحقق'+(rejected?' · '+rejected+' غير متحقق':'')+' / Ledger valid · '+caseEvents.length+' events · '+verifiedAssets.length+' verified evidence item(s)'+(rejected?' · '+rejected+' unverified':''));
    }
   }catch(e){
    if(active)setStatus('تعذر التحقق من الحالة أو سلسلة الأدلة. تم إيقاف العرض لمنع الاعتماد على سجل غير موثوق. / Case or evidence-chain verification failed. Display is blocked to avoid relying on untrusted records.');
   }finally{if(active)setBusy(false);}
  })();
  return()=>{active=false};
 },[caseId]);
 const card={backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:14,padding:14,gap:9} as const;
 return <>
  <Stack.Screen options={{title:'Local case · حالة محلية',headerShown:true,headerTintColor:'white',headerStyle:{backgroundColor:C.bg}}}/>
  <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{padding:20,paddingTop:26,paddingBottom:42,gap:15}}>
   <Text style={{color:C.mint,fontWeight:'900',fontSize:12,letterSpacing:2}}>NOVA REF · LOCAL EVIDENCE LEDGER</Text>
   {busy?<View style={[card,{alignItems:'center'}]}><ActivityIndicator color={C.mint}/><Text style={{color:C.muted}}>جارٍ فحص الحالة والأدلة / Checking case and evidence</Text></View>:null}
   <Text style={{color:C.white,fontSize:25,fontWeight:'900'}}>{record?.title||'ملف الحالة / Case file'}</Text>
   <Text style={{color:C.muted,fontSize:12}}>{caseId||'—'}</Text>
   <View style={[card,{borderColor:'#367B6D'}]}>
    <Text style={{color:C.mint,fontWeight:'900'}}>حالة النزاهة / INTEGRITY STATUS</Text>
    <Text style={{color:C.white,lineHeight:22}}>{status}</Text>
    <Text style={{color:C.amber,fontSize:12,lineHeight:19}}>السجل يستخدم HMAC-SHA256 بمفتاح غير قابل للتصدير من Android Keystore وسلسلة تجزئة مترابطة. يكشف التعديل وإعادة الترتيب داخل السجل الحالي، لكنه لا يثبت مقاومة استعادة نسخة احتياطية قديمة بالكامل. / HMAC-SHA256 uses a non-exportable Android Keystore key and a hash-linked chain. It detects edits/reordering in the current ledger but does not prove resistance to full rollback from an older backup.</Text>
   </View>
   {record&&<View style={card}>
    <Text style={{color:C.white,fontWeight:'900'}}>بيانات الواقعة / INCIDENT DETAILS</Text>
    <Text style={{color:C.muted}}>النوع / Type: {record.incidentType}</Text>
    <Text style={{color:C.muted}}>الإنشاء / Created: {new Date(record.createdAt).toLocaleString()}</Text>
    <Text style={{color:C.muted}}>آخر تحديث / Updated: {new Date(record.updatedAt).toLocaleString()}</Text>
    <Text style={{color:C.muted}}>الأحداث / Events: {record.eventCount}</Text>
    <Text style={{color:C.muted}}>آخر حدث / Last event: {record.lastEventType}</Text>
   </View>}
   <View style={{gap:10}}>
    <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>الأدلة المشفرة / ENCRYPTED EVIDENCE</Text>
    {assets.length===0?<View style={card}><Text style={{color:C.muted}}>لا توجد أدلة فيديو متحققة لهذه الحالة / No verified video evidence for this case.</Text></View>:
     assets.map(asset=><View key={asset.id} style={card}>
      <Text style={{color:C.mint,fontWeight:'900'}}>EVIDENCE · {asset.id}</Text>
      <Text style={{color:C.muted,fontSize:12}}>النوع: {asset.mimeType} · الحجم: {(asset.sizeBytes/1024/1024).toFixed(2)} MB</Text>
      <Text style={{color:C.muted,fontSize:11}}>SHA-256: {asset.sha256}</Text>
      <EvidenceVideoPlayer assetId={asset.id} fileName={asset.id+'.nrv2'}/>
      <Text style={{color:C.amber,fontSize:11}}>المعاينة من المخزن المشفر. لم يُجرِ التطبيق تحليل رؤية أو قياسًا هندسيًا لهذا الفيديو. / Preview is served from encrypted storage. No vision analysis or geometric measurement has been performed.</Text>
     </View>)
    }
   </View>
   <View style={{gap:10}}>
    <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>سجل الأحداث / AUDIT TRAIL</Text>
    {events.slice().reverse().map(event=>{
     const payload=parsePayload(event.payloadJson);
     return <View key={event.sequence} style={card}>
      <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}>
       <Text style={{color:C.mint,fontWeight:'900',flex:1}}>{event.eventType}</Text>
       <Text style={{color:C.muted,fontSize:11}}>#{event.sequence}</Text>
      </View>
      <Text style={{color:C.muted,fontSize:11}}>{new Date(event.timestamp).toLocaleString()}</Text>
      {Object.entries(payload).map(([key,value])=><Text key={key} style={{color:C.white,fontSize:12,lineHeight:19}}>{key}: {display(value)}</Text>)}
      <Text style={{color:C.muted,fontSize:10}}>Event hash: {event.eventHash}</Text>
     </View>
    })}
   </View>
   <View style={[card,{borderColor:'#8A6A32'}]}>
    <Text style={{color:C.amber,fontWeight:'900'}}>لا يوجد قرار تحكيمي حتى الآن / NO REFEREEING DECISION</Text>
    <Text style={{color:C.muted,lineHeight:21}}>هذا السجل يوثق البيانات والأدلة المستوردة فقط. محرك اكتشاف اللاعبين والكرة والتتبع وتحديد لحظة لعب الكرة والمعايرة الهندسية لم يكتمل بعد؛ لذلك لا تُعرض نتيجة أو نسبة ثقة أو خط تسلل. / This ledger records case data and imported evidence only. Player/ball detection, tracking, ball-play timing and geometric calibration are not yet implemented; no outcome, confidence score or offside line is shown.</Text>
   </View>
  </ScrollView>
 </>
}
