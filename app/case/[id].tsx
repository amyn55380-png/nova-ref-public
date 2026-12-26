import {ScrollView,Text,View} from 'react-native';
import {Stack} from 'expo-router';

/**
 * Legacy cloud cases are intentionally read-only and disconnected.
 * This screen must not fetch cloud evidence, derived analyses, signed URLs,
 * or invoke a remote analysis worker. New cases are local-only.
 */
export default function CaseDetails(){
 return <>
  <Stack.Screen options={{title:'Legacy case · حالة سابقة',headerShown:true,headerTintColor:'white',headerStyle:{backgroundColor:'#080D18'}}}/>
  <ScrollView style={{flex:1,backgroundColor:'#080D18'}} contentContainerStyle={{padding:22,gap:16}}>
   <Text style={{color:'#70D6C5',fontWeight:'900',fontSize:13}}>NOVA REF · LOCAL-ONLY PRIVACY</Text>
   <Text style={{color:'white',fontSize:25,fontWeight:'900'}}>الحالات السحابية السابقة / Legacy cloud cases</Text>
   <View style={{backgroundColor:'#2B2418',borderColor:'#8A6A32',borderWidth:1,borderRadius:14,padding:16,gap:10}}>
    <Text style={{color:'#F2C879',fontWeight:'900'}}>تم تعطيل الوصول إلى الأدلة والتحليلات السحابية</Text>
    <Text style={{color:'#F3E8D2',lineHeight:23}}>للالتزام بوضع الخصوصية المحلي، لا يسترجع هذا الإصدار ملفات الفيديو أو الصور أو الإطارات أو المشتقات أو التقارير المخزنة سابقًا على الخادم، ولا ينشئ روابط تنزيل ولا يعيد تشغيل التحليل السحابي. لم تُحذف البيانات القديمة من الخادم؛ تم فقط تعطيل وصول التطبيق إليها. / To enforce local-only privacy, this build does not retrieve legacy cloud videos, images, frames, derivatives or reports, create download links, or restart cloud analysis. Existing server data has not been deleted; app access is disabled.</Text>
   </View>
   <Text style={{color:'#DCE6F4',lineHeight:23}}>سيعود عرض الحالة بعد نقلها إلى مخزن محلي آمن والتحقق من أن جميع الأدلة ومشتقاتها لا تغادر الهاتف. لا يصدر هذا الإصدار أي نتيجة تحكيمية من هذه الشاشة. / Case viewing will return after migration to secure local storage and verification that evidence and all derivatives remain on-device. This screen issues no refereeing decision.</Text>
  </ScrollView>
 </>
}
