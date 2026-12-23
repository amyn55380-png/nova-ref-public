import {ScrollView,Text,View} from 'react-native';

export default function ReportScreen(){
 return <ScrollView style={{flex:1,backgroundColor:'#080D18'}} contentContainerStyle={{padding:22,paddingTop:60,paddingBottom:40,gap:16}}>
  <Text style={{color:'#70D6C5',fontSize:13,fontWeight:'900',letterSpacing:2}}>NOVA REF · LOCAL REPORTS</Text>
  <Text style={{color:'white',fontSize:27,fontWeight:'900'}}>التقارير المحلية / Local reports</Text>
  <View style={{backgroundColor:'#2B2418',borderColor:'#8A6A32',borderWidth:1,borderRadius:14,padding:16,gap:9}}>
   <Text style={{color:'#F2C879',fontWeight:'900'}}>تم إيقاف استرجاع التقارير السحابية</Text>
   <Text style={{color:'#F3E8D2',lineHeight:23}}>لن يسترجع هذا الإصدار أي تقرير أو قياس أو إطار أو ملاحظة مشتقة من فيديو محفوظ على الخادم. لم تُحذف البيانات القديمة؛ تم تعطيل قراءتها من التطبيق حفاظًا على وضع الخصوصية المحلي. / This build will not retrieve reports, measurements, frames or observations derived from videos stored on a server. Legacy data has not been deleted; app-side reads are disabled to enforce local-only privacy.</Text>
  </View>
  <Text style={{color:'#DCE6F4',lineHeight:23}}>ستظهر التقارير هنا بعد اكتمال محرك التحليل المحلي والتخزين المحلي الآمن والتحقق من سلسلة الأدلة. لا توجد حاليًا نتائج محلية موثقة يمكن عرضها. / Reports will appear here after the on-device analysis engine, secure local storage and evidence provenance are implemented and verified. There are currently no verified local results to display.</Text>
 </ScrollView>
}
