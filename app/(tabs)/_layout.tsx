import { Tabs } from 'expo-router';
import { Text } from 'react-native';

const tabs = [
  { name: 'index', label: 'الرئيسية', glyph: '⌂' },
  { name: 'analysis', label: 'التحليل', glyph: '◎' },
  { name: 'truth-room', label: 'الحقيقة', glyph: '◈' },
  { name: 'case', label: 'فيديو', glyph: '＋' },
  { name: 'report', label: 'التقارير', glyph: '▤' },
  { name: 'account', label: 'الحساب', glyph: '◉' },
] as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0B1422',
          borderTopColor: '#263B56',
          borderTopWidth: 1,
          height: 68,
          paddingTop: 7,
          paddingBottom: 8,
          elevation: 0,
        },
        tabBarActiveTintColor: '#75E2CF',
        tabBarInactiveTintColor: '#8394AA',
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '800',
          marginTop: 1,
        },
        tabBarIconStyle: { marginBottom: 0 },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarLabel: tab.label,
            tabBarIcon: ({ color, focused }) => (
              <Text style={{ color, fontSize: focused ? 21 : 19, fontWeight: '900' }}>
                {tab.glyph}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
