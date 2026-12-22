import {useEffect,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {router} from 'expo-router';
import {Alert,ScrollView,Text,TextInput,TouchableOpacity,View,ActivityIndicator,Switch} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import EvidenceVideoPlayer from '../../components/EvidenceVideoPlayer';
import {supabase} from '@/lib/supabase';

type Analysis={video_analysis_status?:string;video_filenames?:string[];video_observations?:{file_name?:string;timestamp:string;observation:string;visibility:string}[];image_analysis_status?:string;image_filenames?:string[];image_observations?:{file_name:string;observation:string;visibility:string}[];evidence_integrity?:{file_name:string;sha256:string;algorithm:string;scope:string}[];analysis_mode?:'official_grounded'|'editorial_preliminary';official_law_status?:string;summary:string;applicable_law:string;facts_assumed:string[];missing_evidence:string[];reasoning:string[];outcome:string;confidence:string;citations:{source_title:string;source_url:string;pinpoint:string;passage_hash:string}[];disclaimer:string};
const MAX_FILE_BYTES=50*1024*1024;
const allowedMime=['video/mp4','video/quicktime','image/jpeg','image/png','image/webp'];
function guessMime(name:string){const ext=name.toLowerCase().split('.').pop();return ext==='mp4'?'video/mp4':ext==='mov'?'video/quicktime':ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='png'?'image/png':ext==='webp'?'image/webp':''}
function formatDuration(milliseconds?:number|null){if(milliseconds==null||!Number.isFinite(milliseconds)||milliseconds<0)return 'غير متاح / N/A';const total=Math.floor(milliseconds/1000);return Math.floor(total/60)+':'+String(total%60).padStart(2,'0')}
function formatBytes(bytes?:number|null){if(bytes==null||!Number.isFinite(bytes)||bytes<0)return 'غير متاح / N/A';return bytes>=1024*1024?(bytes/1024/1024).toFixed(1)+' MB':(bytes/1024).toFixed(0)+' KB'}
export default function NewCaseScreen(){
 const [title,setTitle]=useState(''),[season,setSeason]=useState('2026/27'),[matchDate,setMatchDate]=useState(''),[incidentType,setIncidentType]=useState('other'),[competition,setCompetition]=useState(''),[minute,setMinute]=useState(''),[context,setContext]=useState(''),[description,setDescription]=useState('');
 const [assets,setAssets]=useState<ImagePicker.ImagePickerAsset[]>([]),[busy,setBusy]=useState(false),[analysis,setAnalysis]=useState<Analysis|null>(null),[evidenceNotice,setEvidenceNotice]=useState(''),[consentToAI,setConsentToAI]=useState(false),[draftReady,setDraftReady]=useState(false);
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
 const field=(label:string,value:string,set:(v:string)=>void,multiline=false,keyboardType:'default'|'numeric'='default')=><View style={{gap:7}}><Text style={{color:'#DCE6F4',fontWeight:'700'}}>{label}</Text><TextInput value={value} onChangeText={set} keyboardType={keyboardType} multiline={multiline} textAlignVertical={multiline?'top':'center'} placeholderTextColor="#71819A" style={{backgroundColor:'#111B2B',borderColor:'#293A52',borderWidth:1,borderRadius:12,color:'white',padding:13,minHeight:multiline?125:48}}/></View>;
 const chooseEvidence=async()=>{const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('إذن مطلوب','اسمح بالوصول إلى الصور والفيديوهات التي تختارها لإرفاق أدلة الحالة.');return;}const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images','videos'],allowsMultipleSelection:true,selectionLimit:4,quality:0.8});if(!result.canceled)setAssets(result.assets)};
 const submit=async()=>{
  if(!supabase)return Alert.alert('الإعداد غير مكتمل','Configure Supabase first.');
  if(!title.trim()||description.trim().length<30||!season.trim())return Alert.alert('بيانات ناقصة','أدخل عنوان الحالة والموسم ووصفاً لا يقل عن 30 حرفاً.');
  const validIncidentTypes=['penalty','handball','offside','red_card','foul','goal_review','var','misconduct','other'];if(!validIncidentTypes.includes(incidentType))return Alert.alert('نوع الواقعة غير صحيح','اختر نوعاً من الأنواع المتاحة.');
  if(minute&&(!Number.isInteger(Number(minute))||Number(minute)<0||Number(minute)>150))return Alert.alert('الدقيقة غير صحيحة','أدخل دقيقة من 0 إلى 150.');if(matchDate){const d=new Date(matchDate+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==matchDate)return Alert.alert('تاريخ المباراة غير صحيح','أدخل التاريخ بصيغة YYYY-MM-DD مثل 2024-03-08.');}
  const selectedTotalBytes=assets.reduce((sum,asset)=>sum+(asset.fileSize??0),0);if(selectedTotalBytes>MAX_FILE_BYTES)return Alert.alert('حجم الأدلة كبير','الحد الإجمالي للملفات المرسلة للتحليل هو 50 ميجابايت.');
  setBusy(true);setAnalysis(null);setEvidenceNotice('');
  try{
   // Read the persisted session first, refresh it once if it has expired, then
   // validate the access token with Supabase Auth before creating any database rows.
   let {data:sessionData,error:sessionError}=await supabase.auth.getSession();
   let session=sessionData.session;
   if(!session){
    const refreshed=await supabase.auth.refreshSession();
    session=refreshed.data.session;
    sessionError=refreshed.error;
   }
   if(!session?.access_token)throw new Error('AUTH_REQUIRED');
   const {data:auth,error:authError}=await supabase.auth.getUser(session.access_token);
   if(authError||!auth.user){
    if(authError)throw new Error('AUTH_SESSION_INVALID: '+authError.message);
    throw new Error('AUTH_REQUIRED');
   }
   // Do not run a separate Gemini readiness probe here. A probe failure previously returned
   // before the case and its evidence were saved, which made the user's real upload disappear.
   // Persist the case and selected evidence first; the actual analysis request will report
   // provider errors against a durable case that can be retried from its detail screen.
   const {data:caseRow,error:caseError}=await supabase.from('referee_cases').insert({title:title.trim(),season:season.trim(),incident_type:incidentType,competition:competition.trim()||null,minute:minute?Number(minute):null,match_date:matchDate||null,match_context:context.trim()||null,incident_description:description.trim(),user_id:auth.user.id,created_by:auth.user.id,ai_processing_consent_at:consentToAI?new Date().toISOString():null,ai_processing_consent_version:consentToAI?"nova-ref-google-gemini-evidence-v3":null}).select('id').single();
   if(caseError)throw caseError;
   const uploadProblems:string[]=[];let uploaded=0,totalUploadedBytes=0;
   for(const asset of assets){
    const filename=(asset.fileName||asset.uri.split('/').pop()||'evidence').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,100);
    const mime=asset.mimeType||guessMime(filename);
    if(!allowedMime.includes(mime)){uploadProblems.push(filename+': نوع الملف غير مدعوم');continue;}
    try{
     const response=await fetch(asset.uri);if(!response.ok)throw new Error('تعذر قراءة الملف من الهاتف');
     const blob=await response.blob();const size=blob.size;
     if(size<1||size>MAX_FILE_BYTES)throw new Error('حجم الملف غير صالح أو يتجاوز حد 50 ميجابايت');
     totalUploadedBytes+=size;if(totalUploadedBytes>MAX_FILE_BYTES)throw new Error('تجاوز إجمالي الأدلة حد 50 ميجابايت للتحليل');
     const path=auth.user.id+'/'+caseRow.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'-'+filename;
     const {error:storageError}=await supabase.storage.from('case-evidence').upload(path,blob,{contentType:mime,upsert:false});
     if(storageError)throw storageError;
     const {error:recordError}=await supabase.from('case_evidence').insert({case_id:caseRow.id,user_id:auth.user.id,created_by:auth.user.id,storage_path:path,media_type:mime.startsWith('video/')?'video':'image',original_filename:filename,mime_type:mime,file_size_bytes:size,size_bytes:size});
     if(recordError){await supabase.storage.from('case-evidence').remove([path]);throw recordError;}
     uploaded++;
    }catch(e){uploadProblems.push(filename+': '+(e instanceof Error?e.message:'فشل الرفع'))}
   }
   let analysisData:any=null,invokeError:any=null,analysisRunStatus:string|null=null;
    if(consentToAI&&assets.length>0&&!uploadProblems.length){
     const invoked=await supabase.functions.invoke('analyze-case',{body:{case_id:caseRow.id,consent_to_google_gemini:true,age_confirmed_18_plus:true,professional_use_confirmed:true}});
     analysisData=invoked.data;invokeError=invoked.error;
     if(!invokeError&&analysisData?.queued&&analysisData?.run_id){
      let finalStatus="queued";
      for(let attempt=0;attempt<30;attempt++){
       await new Promise(resolve=>setTimeout(resolve,4000));
       const {data:run,error:runError}=await supabase.from('analysis_runs').select('status,error_code').eq('id',analysisData.run_id).eq('user_id',auth.user.id).maybeSingle();
       if(runError)break;
       finalStatus=run?.status??finalStatus;
       if(finalStatus==='succeeded'){
        const {data:latest}=await supabase.from('case_analyses').select('result').eq('case_id',caseRow.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
        if(latest?.result)setAnalysis(latest.result as Analysis);
        break;
       }
       if(finalStatus==='failed')break;
      }
      analysisRunStatus=finalStatus;
      if(finalStatus==='failed')setEvidenceNotice('تعذر إكمال التحليل. افتح سجل الحالة لمعرفة حالة المحاولة وإعادة المحاولة بأمان.');
      else if(finalStatus!=='succeeded')setEvidenceNotice('تم وضع التحليل في قائمة الانتظار أو ما زال قيد التنفيذ. افتح الحالة لمتابعة حالته؛ لن تُعرض نتيجة قبل اكتمالها.');
     }else if(!invokeError&&analysisData?.analysis)setAnalysis(analysisData.analysis as Analysis);
    }
    if(!consentToAI)setEvidenceNotice('تم حفظ الحالة ومرفقاتها دون إرسال وصفها إلى خدمة ذكاء اصطناعي؛ لم يتم منح موافقة الإرسال الخارجي.');
    else if(uploadProblems.length)setEvidenceNotice('لم نرسل الحالة للتحليل حتى لا نحلل مجموعة أدلة ناقصة. أصلح رفع المرفقات ثم أعد إنشاء الحالة: '+uploadProblems.join('؛ '));
    else if(!assets.length)setEvidenceNotice('تم حفظ الحالة دون تشغيل الذكاء الاصطناعي؛ أرفق صورة أو فيديو مدعومًا لبدء التحليل. / Case saved without AI analysis. Attach at least one supported image or video to start analysis.');
    else if(invokeError)setEvidenceNotice('تعذر إرسال مهمة التحليل: '+invokeError.message);
    else if(analysisData?.queued&&analysisRunStatus==='succeeded')setEvidenceNotice('اكتمل التحليل وحُفظ التقرير في سجل الحالة.');
    else if(analysisData?.queued&&analysisRunStatus==='failed')setEvidenceNotice('فشل التحليل. افتح سجل الحالة لمراجعة سبب الفشل وإعادة المحاولة.');
    else if(analysisData?.queued)setEvidenceNotice('تم تسجيل مهمة التحليل. حالة المهمة محفوظة ويمكن متابعتها من سجل الحالة.');
    else if(analysisData?.evidence_processed_count>0)setEvidenceNotice('تم تحليل '+analysisData.evidence_processed_count+' ملف/ملفات أدلة. راجع الملاحظات وبصمات سلامة الملفات في التقرير.');
    else if(uploaded)setEvidenceNotice('تم حفظ '+uploaded+' مرفقاً، لكن الخادم لم يؤكد تحليل أي ملف.');
    else setEvidenceNotice('لم يتم إرفاق ملفات. التحليل يعتمد على وصف الواقعة النصي فقط.');
    if(invokeError)Alert.alert('تم حفظ الحالة','تعذر تشغيل التحليل حالياً: '+invokeError.message);
    await AsyncStorage.removeItem(DRAFT_KEY).catch(()=>{});
    setTitle('');setCompetition('');setMatchDate('');setMinute('');setContext('');setDescription('');setAssets([]);
  }catch(e){
   const message=e instanceof Error?e.message:'Unknown error';
   if(message==='AUTH_REQUIRED'||message.startsWith('AUTH_SESSION_INVALID')){
    Alert.alert('يلزم تسجيل الدخول / Sign in required','انتهت جلسة الدخول أو لم يتم العثور عليها. بيانات الحالة التي أدخلتها ما زالت ظاهرة هنا؛ افتح الحساب وسجّل الدخول ثم ارجع واضغط الحفظ مرة أخرى. / Your entered form is still on this screen. Sign in, return here, and save again.',[
     {text:'لاحقًا / Later',style:'cancel'},
     {text:'فتح الحساب / Open account',onPress:()=>router.push('/(tabs)/account')}
    ]);
   }else Alert.alert('تعذر حفظ الحالة',message);
  }
  finally{setBusy(false)}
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
   <Text style={{color:'#AAB8CC',fontSize:12,lineHeight:19}}>يمكن إرفاق حتى 4 صور أو فيديوهات مدعومة. الحد الإجمالي للملفات المرسلة للتحليل 50 ميجابايت. يحلل النظام الصور ومقاطع MP4/MOV المدعومة معًا، ويقارن الزوايا عند إمكان مطابقة الحدث. تُسجل بصمة SHA-256 للملفات التي تمت معالجتها.</Text>
   <TouchableOpacity onPress={chooseEvidence} disabled={busy} style={{borderWidth:1,borderColor:'#70D6C5',padding:13,borderRadius:10,alignItems:'center'}}><Text style={{color:'#70D6C5',fontWeight:'800'}}>اختيار صور أو فيديو / Choose media</Text></TouchableOpacity>
   {assets.length>0&&<View style={{gap:9}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
     <Text style={{color:'#70D6C5',fontSize:12,fontWeight:'800'}}>ملخص الأدلة المختارة / SELECTED EVIDENCE</Text>
     <Text style={{color:'#AAB8CC',fontSize:11}}>{assets.length}/4 ملفات · {formatBytes(assets.reduce((sum,a)=>sum+(a.fileSize??0),0))} / 50 MB</Text>
    </View>
    {assets.map((asset,index)=>{const mime=asset.mimeType||guessMime(asset.fileName||asset.uri);const isVideo=mime.startsWith('video/');return <View key={asset.assetId||asset.uri} style={{backgroundColor:'#0B1422',borderColor:'#293A52',borderWidth:1,borderRadius:11,padding:11,gap:5}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Text style={{color:'#70D6C5',fontWeight:'900'}}>{isVideo?'▶':'▧'}</Text>
      <Text numberOfLines={1} style={{color:'#FFFFFF',fontWeight:'700',flex:1,fontSize:12}}>{index+1}. {asset.fileName||asset.uri.split('/').pop()}</Text>
      <Text style={{color:'#AAB8CC',fontSize:10}}>{isVideo?'VIDEO':'IMAGE'}</Text>
     </View>
     <Text style={{color:'#AAB8CC',fontSize:11}}>الحجم: {formatBytes(asset.fileSize)} · الأبعاد: {asset.width||'؟'} × {asset.height||'؟'} · النوع: {mime||'غير معروف'}</Text>
     {isVideo&&<Text style={{color:'#AAB8CC',fontSize:11}}>المدة: {formatDuration(asset.duration)} · لا تعني بيانات الملف أن التحليل اكتمل أو أن التوقيتات دقيقة إطارًا بإطار.</Text>}
     {isVideo&&<EvidenceVideoPlayer uri={asset.uri} fileName={asset.fileName||'evidence video'} />}
    </View>})}
    <Text style={{color:'#F2C879',fontSize:11,lineHeight:18}}>يمكن تشغيل الفيديو ومراجعته باستخدام أدوات المشغل، بما فيها التقديم والإيقاف والملء الكامل للشاشة. لا تتوفر حتى الآن مراجعة إطارًا بإطار أو قصّ المقطع؛ ولا يعني تشغيل الفيديو أن التحليل قد اكتمل.</Text>
   </View>}
  </View>
  <View style={{backgroundColor:'#111B2B',borderRadius:12,padding:13,flexDirection:'row',alignItems:'center',gap:10}}><Switch value={consentToAI} onValueChange={setConsentToAI} trackColor={{false:'#42516A',true:'#70D6C5'}} thumbColor={consentToAI?'#08111D':'#DCE6F4'}/><Text style={{color:'#DCE6F4',flex:1,fontSize:12,lineHeight:19}}>أؤكد أن عمري 18 عاماً أو أكثر وأنني أستخدم NOVA REF لأغراض مهنية أو تجارية في تحليل التحكيم، وليس لاستخدام استهلاكي عام. وأوافق صراحةً على إرسال وصف الحالة والملفات المختارة إلى Google Gemini. تنبيه خصوصية: عند استخدام Gemini API المجاني، قد تستخدم Google المدخلات والمخرجات لتحسين منتجاتها، وقد يراجعها أشخاص. لا ترسل بيانات شخصية أو سرية أو لقطات لا تملك حق استخدامها. حفظ الملفات الأصلية في مساحة NOVA REF الخاصة لا يمنع Google من معالجة النسخة المرسلة. / I confirm I am 18 or older and use NOVA REF for professional or business refereeing analysis, not general consumer use. I explicitly consent to sending this case description and selected media to Google Gemini. Privacy notice: on the unpaid Gemini API tier, Google may use inputs and outputs to improve products and human reviewers may process them. Do not submit personal or confidential data or footage you do not have rights to use. Private NOVA REF storage does not prevent Google from processing the copy sent to Gemini.</Text></View>
  <TouchableOpacity onPress={submit} disabled={busy} style={{backgroundColor:'#70D6C5',padding:16,borderRadius:13,alignItems:'center'}}>{busy?<ActivityIndicator color="#08111D"/>:<Text style={{color:'#08111D',fontWeight:'900'}}>حفظ وإرسال للتحليل / Save & analyze</Text>}</TouchableOpacity>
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
  <Text style={{color:'#8796AD',fontSize:12,lineHeight:19}}>تنبيه: تحليل الفيديو استشاري ويعتمد على ما يظهر في المقطع وزواياه ومعدل أخذ العينات. لا يضمن اكتشاف كل لمسة أو تحديد التسلل بدقة هندسية، ويلزم تحقق بشري. يلزم تحقق بشري من أي نتيجة.</Text>
 </ScrollView>
}
