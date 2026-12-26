import {ScrollView,Text,View} from 'react-native';

export default function TruthRoomScreen(){
 return <ScrollView style={{flex:1,backgroundColor:'#080D18'}} contentContainerStyle={{padding:22,paddingTop:60,paddingBottom:40,gap:16}}>
  <Text style={{color:'#70D6C5',fontSize:13,fontWeight:'900',letterSpacing:2}}>NOVA REF · THE TRUTH ROOM</Text>
  <Text style={{color:'white',fontSize:27,fontWeight:'900'}}>غرفة الحقيقة / The Truth Room</Text>
  <View style={{backgroundColor:'#2B2418',borderColor:'#8A6A32',borderWidth:1,borderRadius:14,padding:16,gap:9}}>
   <Text style={{color:'#F2C879',fontWeight:'900'}}>التحليلات السحابية السابقة غير متاحة</Text>
   <Text style={{color:'#F3E8D2',lineHeight:23}}>لا يعرض هذا الإصدار أي نتائج أو استنتاجات أو قياسات مشتقة من فيديوهات سبق إرسالها إلى خادم. لن تتم قراءة سجلات التحليل السحابية أو دمجها مع الأدلة المحلية. / This build does not display conclusions or measurements derived from videos previously sent to a server. Legacy cloud analysis records are not read or combined with local evidence.</Text>
  </View>
  <Text style={{color:'#DCE6F4',lineHeight:23}}>ستُفعّل غرفة الحقيقة عند توفر محرك محلي متعدد المراحل، وسجل أدلة محلي، وبوابة ثقة تمنع الحسم عند نقص الأدلة. / The Truth Room will be enabled when the multi-stage on-device engine, local evidence ledger and abstention gate are available.</Text>
 </ScrollView>
}
