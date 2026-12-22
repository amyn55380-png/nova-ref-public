import {Tabs} from 'expo-router';
const C={bg:'#07101D',panel:'#0D1928',line:'#26394F',mint:'#72E0CB',muted:'#8498AF'};
export default function TabsLayout(){return <Tabs screenOptions={{headerShown:false,tabBarStyle:{backgroundColor:C.panel,borderTopColor:C.line,borderTopWidth:1,height:66,paddingTop:7,paddingBottom:8,elevation:0},tabBarActiveTintColor:C.mint,tabBarInactiveTintColor:C.muted,tabBarLabelStyle:{fontSize:10,fontWeight:'800',marginTop:2}}}>
 <Tabs.Screen name="index" options={{title:'الرئيسية'}}/>
 <Tabs.Screen name="truth-room" options={{title:'غرفة الحقيقة'}}/>
 <Tabs.Screen name="case" options={{title:'حالة جديدة'}}/>
 <Tabs.Screen name="report" options={{title:'التقارير'}}/>
 <Tabs.Screen name="account" options={{title:'الحساب'}}/>
</Tabs>}