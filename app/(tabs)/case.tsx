import {useEffect,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {router} from 'expo-router';
import {Alert,ScrollView,Text,TextInput,TouchableOpacity,View,ActivityIndicator,Platform} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import EvidenceVideoPlayer from '../../components/EvidenceVideoPlayer';
import {localMediaVault, type LocalEvidenceAsset} from '../../src/native/local-media-vault';

type Analysis={video_analysis_status?:string;video_filenames?:string[];video_observations?:{file_name?:string;timestamp:string;observation:string;visibility:string}[];image_analysis_status?:string;image_filenames?:string[];image_observations?:{file_name:string;observation:string;visibility:string}[];evidence_integrity?:{file_name:string;sha256:string;algorithm:string;scope:string}[];analysis_mode?:'official_grounded'|'editorial_preliminary';official_law_status?:string;summary:string;applicable_law:string;facts_assumed:string[];missing_evidence:string[];reasoning:string[];outcome:string;confidence:string;citations:{source_title:string;source_url:string;pinpoint:string;passage_hash:string}[];disclaimer:string};
function guessMime(name:string){const ext=name.toLowerCase().split('.').pop();return ext==='mp4'?'video/mp4':ext==='mov'?'video/quicktime':ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='png'?'image/png':ext==='webp'?'image/webp':''}
function formatDuration(milliseconds?:number|null){if(milliseconds==null||!Number.isFinite(milliseconds)||milliseconds<0)return 'غير متاح / N/A';const total=Math.floor(milliseconds/1000);return Math.floor(total/60)+':'+String(total%60).padStart(2,'0')}
function formatBytes(bytes?:number|null){if(bytes==null||!Number.isFinite(bytes)||bytes<0)return 'غير متاح / N/A';return bytes>=1024*1024?(bytes/1024/1024).toFixed(1)+' MB':(bytes/1024).toFixed(0)+' KB'}
export default function NewCaseScreen(){
 const [title,setTitle]=useState(''),[season,setSeason]=useState('2026/27'),[matchDate,setMatchDate]=useState(''),[incidentType,setIncidentType]=useState('other'),[competition,setCompetition]=useState(''),[minute,setMinute]=useState(''),[context,setContext]=useState(''),[description,setDescription]=useState('');
 const [assets,setAssets]=useState<ImagePicker.ImagePickerAsset[]>([]),[storedAssets,setStoredAssets]=useState<LocalEvidenceAsset[]>([]),[busy,setBusy]=useState(false),[analysis,setAnalysis]=useState<Analysis|null>(null),[evidenceNotice,setEvidenceNotice]=useState(''),[draftReady,setDraftReady]=useState(false);
 const DRAFT_KEY='nova-ref:new-case-draft:v1';
 useEffect(()=>{
  let active=true;
  AsyncStorage.getItem(DRAFT_KEY).then(raw=>{
   if(!active)return;
   if(raw){
    try{const draft=JSON.parse(raw);
     setTitle(typeof draft.title==='string'?draft.title:'');
     setSeason(typeof draft.season==='string'?draft.season:'2026/27');
     setMatchDate(typeof draft.matchDate==='string'?draft.matchDate:'');
     setIncidentType(typeof draft.incidentType==='string'?draft.incidentType:'other');
     setCompetition(typeof draft.competition==='string'?draft.competition:'');
     setMinute(typeof draft.minute==='string'?draft.minute:'');
     setContext(typeof draft.context==='string'?draft.context:'');
     setDescription(typeof draft.description==='string'?draft.description:'');
     if(draft.title||draft.description)setEvidenceNotice('استعدنا مسودة الحالة تلقائيًا. أعد اختيار ملفات الفيديو/الصور بعد العودة إلى الشاشة. / Draft restored. Re-select media files after returning to this screen.');
    }catch{AsyncStorage.removeItem(DRAFT_KEY).catch(()=>{});}
   }
   setDraftReady(true);
  }).catch(()=>setDraftReady(true));
  return()=>{active=false};
 },[]);
 useEffect(()=>{
  if(!draftReady)return;
  AsyncStorage.setItem(DRAFT_KEY,JSON.stringify({title,season,matchDate,incidentType,competition,minute,context,description})).catch(()=>{});
 },[draftReady,title,season,matchDate,incidentType,competition,minute,context,description]);
 useEffect(()=>{
  let active=true;
  const restoreEvidence=async()=>{
   if(Platform.OS!=='android')return;
   try{
    const raw=await AsyncStorage.getItem('nova-ref:local-case-draft:v3');
    if(!raw||!active)return;
    const draft=JSON.parse(raw);
    if(typeof draft.caseId!=='string'||!draft.caseId.trim())return;
    const assets=await localMediaVault.listAssets(draft.caseId);
    const verified:LocalEvidenceAsset[]=[];
    let rejected=0;
    for(const asset of assets){
     if(!active)return;
     try{
      const integrity=await localMediaVault.verifyAsset(asset.id);
      if(integrity.verified&&integrity.verifiedBytes===asset.sizeBytes&&integrity.sha256===asset.sha256)verified.push(asset);
      else rejected++;
     }catch{rejected++;}
    }
    if(!active)return;
    setStoredAssets(verified);
    if(verified.length||rejected){
     setEvidenceNotice(rejected
      ?'استعدنا '+verified.length+' دليلًا سليمًا، وتعذر التحقق من '+rejected+' دليل. لم نحذف أي ملف. / Restored '+verified.length+' verified item(s); '+rejected+' could not be verified. No files were deleted.'
      :'تمت استعادة '+verified.length+' دليلًا من المخزن المحلي والتحقق من سلامتها بعد إعادة فتح التطبيق. / Restored '+verified.length+' local evidence item(s) and verified their integrity after app restart.');
    }
   }catch{
    if(active)setEvidenceNotice('تعذرت استعادة قائمة الأدلة المحلية. لم نحذف أي ملف أو نعدّل المخزن. / Local evidence recovery failed. No files were deleted or modified.');
   }
  };
  restoreEvidence();
  return()=>{active=false};
 },[]);
 const field=(label:string,value:string,set:(v:string)=>void,multiline=false,keyboardType:'default'|'numeric'='default')=><View style={{gap:7}}><Text style={{color:'#DCE6F4',fontWeight:'700'}}>{label}</Text><TextInput value={value} onChangeText={set} keyboardType={keyboardType} multiline={multiline} textAlignVertical={multiline?'top':'center'} placeholderTextColor="#71819A" style={{backgroundColor:'#111B2B',borderColor:'#293A52',borderWidth:1,borderRadius:12,color:'white',padding:13,minHeight:multiline?125:48}}/></View>;
 const chooseEvidence=async()=>{const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('إذن مطلوب','اسمح بالوصول إلى الفيديوهات التي تختارها لإرفاق أدلة الحالة.');return;}const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['videos'],allowsMultipleSelection:true,selectionLimit:4,quality:1});if(!result.canceled){setAssets(result.assets);setEvidenceNotice('تم اختيار الفيديوهات. عند حفظ الحالة ستُنسخ إلى مخزن التطبيق الخاص وتُشفّر محليًا قبل تأكيد الحفظ. / Videos selected. Saving the case will copy them into app-private storage and encrypt them locally.')}};
 const submit=async()=>{
  if(!title.trim()||description.trim().length<30||!season.trim())return Alert.alert('بيانات ناقصة','أدخل عنوان الحالة والموسم ووصفاً لا يقل عن 30 حرفاً.');
  const validIncidentTypes=['penalty','handball','offside','red_card','foul','goal_review','var','misconduct','other'];
  if(!validIncidentTypes.includes(incidentType))return Alert.alert('نوع الواقعة غير صحيح','اختر نوعاً من الأنواع المتاحة.');
  if(minute&&(!Number.isInteger(Number(minute))||Number(minute)<0||Number(minute)>150))return Alert.alert('الدقيقة غير صحيحة','أدخل دقيقة من 0 إلى 150.');
  if(matchDate){const d=new Date(matchDate+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==matchDate)return Alert.alert('تاريخ المباراة غير صحيح','أدخل التاريخ بصيغة YYYY-MM-DD مثل 2024-03-08.');}
  if(Platform.OS!=='android')return Alert.alert('غير متاح على هذا الجهاز','مخزن الأدلة المشفر متاح حاليًا على Android فقط. لم يتم استيراد أي ملف.');
  setBusy(true);setEvidenceNotice('');
  const imported:LocalEvidenceAsset[]=[];
  let ledgerCaseCreated=false;
  try{
   const caseId='case-'+Date.now().toString(36);
   for(const asset of assets){
    const mime=asset.mimeType||guessMime(asset.fileName||asset.uri);
    if(!mime.startsWith('video/'))throw new Error('Only video evidence is supported by the encrypted Android vault in this stage.');
    const saved=await localMediaVault.importVideo(asset.uri,caseId);
    const integrity=await localMediaVault.verifyAsset(saved.id);
    if(!integrity.verified||integrity.verifiedBytes!==saved.sizeBytes||integrity.sha256!==saved.sha256){
     throw new Error("Local evidence integrity verification failed; the case was not saved.");
    }
    imported.push({...saved,importedAt:Date.now()});
   }
   const createdAt=Date.now();
   await localMediaVault.createCase(caseId,title.trim(),incidentType,createdAt);
   ledgerCaseCreated=true;
   await localMediaVault.appendLedgerEvent(caseId,'CASE_METADATA_SAVED',{
    season:season.trim(),competition:competition.trim(),minute:minute?Number(minute):null,
    matchDate:matchDate||null,context:context.trim(),description:description.trim(),
    analysisStatus:'not_started_local_engine_pending'
   });
   for(const evidence of imported){
    await localMediaVault.appendLedgerEvent(caseId,'EVIDENCE_IMPORTED',{
     evidenceId:evidence.id,mimeType:evidence.mimeType,sizeBytes:evidence.sizeBytes,
     sha256:evidence.sha256,encryptedAtRest:true
    });
   }
   const draft={version:4,privacyMode:'local_only',caseId,title:title.trim(),season:season.trim(),incidentType,competition:competition.trim(),minute:minute?Number(minute):null,matchDate:matchDate||null,context:context.trim(),description:description.trim(),evidence:imported,savedAt:new Date(createdAt).toISOString(),analysisStatus:'not_started_local_engine_pending',ledgerStatus:'pending_verification'};
   await AsyncStorage.setItem('nova-ref:local-case-draft:v3',JSON.stringify(draft));
   const ledger=await localMediaVault.verifyLedger();
   if(!ledger.verified)throw new Error('The local evidence ledger did not pass integrity verification.');
   setStoredAssets(imported);
   setEvidenceNotice('تم حفظ الحالة في سجل محلي متعدد الحالات محمي بمفتاح HMAC داخل Android Keystore، وربط أدلتها بسلسلة تحقق. الفيديوهات مشفرة محليًا ولم يُرسل أي محتوى إلى خادم. لا يزال محرك الرؤية واستخراج الإطارات غير متاحين، لذلك لم يصدر حكم. / Case and evidence events were committed to the multi-case local HMAC ledger using an Android Keystore key. Videos remain encrypted on-device; no content was sent to a server. Vision inference and frame extraction are still unavailable, so no decision was issued.');
   router.push({pathname:'/case/[id]',params:{id:caseId}});
  }catch(e){
   if(!ledgerCaseCreated)await Promise.all(imported.map(asset=>localMediaVault.deleteAsset(asset.id).catch(()=>false)));
   Alert.alert(ledgerCaseCreated?'تم إنشاء الحالة لكن تعذر إكمال الحفظ':'تعذر حفظ الحالة محليًا',(e instanceof Error?e.message:'Local save failed')+(ledgerCaseCreated?'\n\nاحتفظنا بالأدلة والسجل ولم نحذف شيئًا. افتح سجل الحالات للتحقق قبل إعادة المحاولة.':''));
  }
  finally{setBusy(false);}
 };
 return <ScrollView style={{flex:1,backgroundColor:'#080D18'}} contentContainerStyle={{padding:22,paddingTop:60,paddingBottom:40,gap:18}}>
  <Text style={{color:'#70D6C5',fontSize:13,letterSpacing:2,fontWeight:'800'}}>CASE INTAKE</Text>
  <Text style={{color:'white',fontSize:27,fontWeight:'900'}}>تسجيل حالة تحكيمية</Text>
  <Text style={{color:'#AAB8CC'}}>أدخل الوقائع كما حدثت، وافصل بين المشاهدة والاستنتاج.</Text>
  <Text style={{color:'#70D6C5',fontSize:11}}>{draftReady?'تُحفظ بيانات النموذج تلقائيًا كمسودة على هذا الهاتف. / Form fields are auto-saved locally.':'جارٍ استعادة المسودة / Restoring draft…'}</Text>
  {field('عنوان الحالة / Case title',title,setTitle)}
  {field('الموسم / Season',season,setSeason)}
  <View style={{gap:9}}>
   <Text style={{color:'#DCE6F4',fontWeight:'700'}}>نوع الواقعة / Incident type</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
    {([
     ['penalty','ركلة جزاء / Penalty'],
     ['handball','لمسة يد / Handball'],
     ['offside','تسلل / Offside'],
     ['red_card','بطاقة حمراء / Red card'],
     ['foul','مخالفة / Foul'],
     ['goal_review','مراجعة هدف / Goal review'],
     ['var','مراجعة VAR / VAR review'],
     ['misconduct','سلوك غير رياضي / Misconduct'],
     ['other','أخرى / Other']
    ] as const).map(([value,label])=><TouchableOpacity key={value} onPress={()=>setIncidentType(value)} style={{paddingVertical:10,paddingHorizontal:12,borderRadius:10,borderWidth:1,borderColor:incidentType===value?'#70D6C5':'#293A52',backgroundColor:incidentType===value?'#173A3B':'#111B2B'}}>
     <Text style={{color:incidentType===value?'#70D6C5':'#DCE6F4',fontWeight:'700',fontSize:12}}>{label}</Text>
    </TouchableOpacity>)}
   </View>
   <Text style={{color:'#8796AD',fontSize:11}}>اختر نوعًا واحدًا من القائمة؛ لا تكتب القيمة يدويًا. / Select one option; manual entry is disabled.</Text>
  </View>
  {field('المسابقة / Competition',competition,setCompetition)}
  {field('تاريخ المباراة / Match date (YYYY-MM-DD) — اختياري، لكنه ضروري لاختيار نسخة IFAB بدقة',matchDate,setMatchDate)}
  {field('الدقيقة / Match minute',minute,setMinute,false,'numeric')}
  {field('سياق المباراة / Match context',context,setContext,true)}
  {field('وصف الواقعة / Incident description',description,setDescription,true)}
  <View style={{backgroundColor:'#111B2B',borderColor:'#293A52',borderWidth:1,borderRadius:14,padding:14,gap:10}}>
   <Text style={{color:'white',fontWeight:'800'}}>أدلة الحالة / Case evidence</Text>
   <Text style={{color:'#AAB8CC',fontSize:12,lineHeight:19}}>يمكن اختيار حتى 4 فيديوهات. عند حفظ الحالة تُنسخ الفيديوهات إلى مساحة التطبيق الخاصة وتُشفّر باستخدام Android Keystore. لا يتم رفع الفيديو أو مشتقاته. الصور الثابتة غير مدعومة في هذا المسار حاليًا.</Text>
   <TouchableOpacity onPress={chooseEvidence} disabled={busy} style={{borderWidth:1,borderColor:'#70D6C5',padding:13,borderRadius:10,alignItems:'center'}}><Text style={{color:'#70D6C5',fontWeight:'800'}}>اختيار فيديوهات / Choose videos</Text></TouchableOpacity>
   {assets.length>0&&<View style={{gap:9}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
     <Text style={{color:'#70D6C5',fontSize:12,fontWeight:'800'}}>ملخص الأدلة المختارة / SELECTED EVIDENCE</Text>
     <Text style={{color:'#AAB8CC',fontSize:11}}>{assets.length}/4 ملفات · {formatBytes(assets.reduce((sum,a)=>sum+(a.fileSize??0),0))}</Text>
    </View>
    {assets.map((asset,index)=>{const mime=asset.mimeType||guessMime(asset.fileName||asset.uri);const isVideo=mime.startsWith('video/');return <View key={asset.assetId||asset.uri} style={{backgroundColor:'#0B1422',borderColor:'#293A52',borderWidth:1,borderRadius:11,padding:11,gap:5}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Text style={{color:'#70D6C5',fontWeight:'900'}}>▶</Text>
      <Text numberOfLines={1} style={{color:'#FFFFFF',fontWeight:'700',flex:1,fontSize:12}}>{index+1}. {asset.fileName||asset.uri.split('/').pop()}</Text>
      <Text style={{color:'#AAB8CC',fontSize:10}}>VIDEO</Text>
     </View>
     <Text style={{color:'#AAB8CC',fontSize:11}}>الحجم: {formatBytes(asset.fileSize)} · الأبعاد: {asset.width||'؟'} × {asset.height||'؟'} · النوع: {mime||'غير معروف'}</Text>
     {isVideo&&<Text style={{color:'#AAB8CC',fontSize:11}}>المدة: {formatDuration(asset.duration)} · لا تعني بيانات الملف أن التحليل اكتمل أو أن التوقيتات دقيقة إطارًا بإطار.</Text>}
     {isVideo&&<EvidenceVideoPlayer uri={asset.uri} fileName={asset.fileName||'evidence video'} />}
    </View>})}
    <Text style={{color:'#F2C879',fontSize:11,lineHeight:18}}>تظهر الفيديوهات المختارة للمعاينة قبل الحفظ. بعد الحفظ سيحتفظ التطبيق بنسخة مشفرة داخل مساحة التطبيق الخاصة. لا تتوفر حتى الآن مراجعة إطارًا بإطار أو استخراج PTS أو تحليل الرؤية.</Text>
   </View>}
  </View>
  {storedAssets.length>0&&<View style={{backgroundColor:'#10221F',borderColor:'#367B6D',borderWidth:1,borderRadius:14,padding:14,gap:9}}>
   <Text style={{color:'#70D6C5',fontWeight:'900'}}>الأدلة المستعادة والمتحقق منها / RESTORED VERIFIED EVIDENCE</Text>
   {storedAssets.map((asset)=><View key={asset.id} style={{gap:3}}>
    <Text style={{color:'#FFFFFF',fontSize:12,fontWeight:'700'}}>ID: {asset.id}</Text>
    <Text style={{color:'#AAB8CC',fontSize:11}}>الحجم: {formatBytes(asset.sizeBytes)} · SHA-256: {asset.sha256.slice(0,16)}…</Text>
    <EvidenceVideoPlayer assetId={asset.id} fileName={asset.id+'.nrv2'} />
   </View>)}
   <Text style={{color:'#AAB8CC',fontSize:11}}>تم التحقق من أصالة AES-GCM وبصمة SHA-256. الفيديوهات بصيغة NRV v2 تُعرض عبر مشغّل Android الأصلي من المخزن المشفّر. / AES-GCM authenticity and SHA-256 verified. NRV v2 videos use the native Android player directly from the encrypted vault.</Text>
  </View>}
  <View style={{backgroundColor:'#2B2418',borderColor:'#8A6A32',borderWidth:1,borderRadius:12,padding:13,gap:7}}><Text style={{color:'#F2C879',fontWeight:'800'}}>وضع الخصوصية المحلي / Local-only privacy mode</Text><Text style={{color:'#F3E8D2',fontSize:12,lineHeight:19}}>لا يوجد مسار لإرسال الوسائط إلى خادم. عند الحفظ تُخزّن الفيديوهات في مساحة التطبيق الخاصة بتشفير AES-256-GCM ومفتاح Android Keystore. لا يزال فك التشفير واستخراج الإطارات ومحرك الرؤية قيد التنفيذ. / No media upload path is provided. On save, videos are stored in app-private storage using AES-256-GCM and an Android Keystore key. Decryption, frame extraction and the vision engine remain pending.</Text></View>\n
  <TouchableOpacity onPress={submit} disabled={busy} style={{backgroundColor:'#70D6C5',padding:16,borderRadius:13,alignItems:'center'}}>{busy?<ActivityIndicator color="#08111D"/>:<Text style={{color:'#08111D',fontWeight:'900'}}>حفظ المسودة محليًا / Save local draft</Text>}</TouchableOpacity>
  {!!evidenceNotice&&<Text style={{color:'#F2C879',lineHeight:21}}>{evidenceNotice}</Text>}
  {analysis&&<View style={{backgroundColor:'#111B2B',borderColor:'#31445F',borderWidth:1,borderRadius:16,padding:16,gap:11}}>
   <Text style={{color:'#70D6C5',fontWeight:'900',fontSize:17}}>نتيجة التحليل الاستشاري / Advisory analysis</Text>
   <Text style={{color:analysis.analysis_mode==='editorial_preliminary'?'#F2C879':'#70D6C5',fontWeight:'800'}}>{analysis.analysis_mode==='editorial_preliminary'?'تحليل تحريري أولي — ليس مرجعاً قانونياً رسمياً / Preliminary editorial analysis — not official law':'تحليل بمقاطع قانونية رسمية موثقة / Verified official-law analysis'}</Text>
   <Text style={{color:'white',fontWeight:'800'}}>الملخص / Summary</Text><Text style={{color:'#DCE6F4',lineHeight:22}}>{analysis.summary}</Text>
   <Text style={{color:'white',fontWeight:'800'}}>المرجع القانوني / Applicable law</Text><Text style={{color:'#DCE6F4',lineHeight:22}}>{analysis.applicable_law}</Text>
   {!!analysis.video_observations?.length&&<><Text style={{color:'white',fontWeight:'800'}}>ملاحظات الفيديو والطوابع الزمنية / Video timeline</Text>{analysis.video_observations.map((v,i)=><Text key={i} style={{color:'#DCE6F4',lineHeight:21}}>• {v.file_name ? v.file_name+' · ' : ''}{v.timestamp} — {v.observation} ({v.visibility})</Text>)}</>}
   {!!analysis.image_observations?.length&&<><Text style={{color:'white',fontWeight:'800'}}>تحليل الصور الثابتة / Still-image observations</Text>{analysis.image_observations.map((v,i)=><Text key={i} style={{color:'#DCE6F4',lineHeight:21}}>• {v.file_name} — {v.observation} ({v.visibility})</Text>)}</>}
   {!!analysis.evidence_integrity?.length&&<><Text style={{color:'white',fontWeight:'800'}}>بصمة سلامة الأدلة / Evidence integrity fingerprints</Text>{analysis.evidence_integrity.map((v,i)=><Text key={i} style={{color:'#70D6C5',fontSize:11,lineHeight:18}}>{v.file_name} · SHA-256: {v.sha256}</Text>)}</>}
   <Text style={{color:'white',fontWeight:'800'}}>الاستنتاج / Outcome</Text><Text style={{color:'#DCE6F4',lineHeight:22}}>{analysis.outcome}</Text>
   <Text style={{color:'#AAB8CC'}}>مستوى الثقة / Confidence: {analysis.confidence}</Text>
   {!!analysis.missing_evidence?.length&&<><Text style={{color:'white',fontWeight:'800'}}>الأدلة الناقصة / Missing evidence</Text>{analysis.missing_evidence.map((item,i)=><Text key={i} style={{color:'#F2C879'}}>• {item}</Text>)}</>}
   {!!analysis.citations?.length&&<><Text style={{color:'white',fontWeight:'800'}}>المراجع المطابقة / Verified references</Text>{analysis.citations.map((item,i)=><Text key={i} style={{color:'#70D6C5',fontSize:12}}>{item.source_title} · {item.pinpoint}</Text>)}</>}
   <Text style={{color:'#8796AD',fontSize:12,lineHeight:19}}>{analysis.disclaimer}</Text>
  </View>}
  <Text style={{color:'#8796AD',fontSize:12,lineHeight:19}}>تنبيه: لا يصدر التطبيق حاليًا نتيجة تحليل؛ محرك الرؤية والهندسة المحلي قيد التطوير والتحقق. لا تعتبر معاينة الفيديو تحليلًا أو حكمًا تحكيميًا.</Text>
 </ScrollView>
}
