import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';

const C = { bg: '#070C16', panel: '#101B2B', line: '#2A405B', mint: '#78E2D0', white: '#F5F8FC', muted: '#A9B8CC', red: '#FF9A9E' };
export default function AuthCallbackScreen() {
  const [state, setState] = useState<'working' | 'success' | 'recovery' | 'error'>('working');
  const [message, setMessage] = useState('جارٍ التحقق من رابط البريد بأمان…');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const handleUrl = async (url: string) => {
      try {
        const parsed = new URL(url);
        const query = new URLSearchParams(parsed.search);
        const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
        const errorDescription = hash.get('error_description') ?? query.get('error_description');
        if (errorDescription) throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, ' ')));
        const accessToken = hash.get('access_token') ?? query.get('access_token');
        const refreshToken = hash.get('refresh_token') ?? query.get('refresh_token');
        const type = hash.get('type') ?? query.get('type');
        if (!accessToken || !refreshToken) throw new Error('الرابط غير مكتمل أو انتهت صلاحيته. اطلب رسالة جديدة ثم افتح أحدث رابط.');
        if (!supabase) throw new Error('خدمة الحساب غير مهيأة.');
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (error) throw error;
        if (!active) return;
        if (type === 'recovery') {
          setState('recovery');
          setMessage('تم التحقق من هويتك. أدخل كلمة مرور جديدة.');
        } else {
          setState('success');
          setMessage('تم تأكيد البريد وتفعيل جلستك. يمكنك العودة إلى NOVA REF.');
        }
      } catch (e) {
        if (!active) return;
        setState('error');
        setMessage(e instanceof Error ? e.message : 'تعذر التحقق من الرابط.');
      }
    };
    const sub = Linking.addEventListener('url', ({ url }) => { void handleUrl(url); });
    Linking.getInitialURL().then(url => {
      if (url) void handleUrl(url);
      else if (active) { setState('error'); setMessage('لم يصل رابط تأكيد. افتح رابط الرسالة من الهاتف أو اطلب إرساله مجددًا.'); }
    }).catch(() => { if (active) { setState('error'); setMessage('تعذر فتح رابط التأكيد.'); } });
    return () => { active = false; sub.remove(); };
  }, []);

  const savePassword = async () => {
    if (password.length < 8) { setMessage('استخدم كلمة مرور من 8 أحرف على الأقل.'); return; }
    if (!supabase) { setState('error'); setMessage('خدمة الحساب غير مهيأة.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    setPassword('');
    setState('success');
    setMessage('تم تحديث كلمة المرور بنجاح. يمكنك العودة إلى NOVA REF.');
  };

  return <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: C.bg }}>
    <View style={{ backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 22, padding: 22, gap: 17 }}>
      <Text style={{ color: C.mint, fontWeight: '900', letterSpacing: 3 }}>NOVA REF · SECURE LINK</Text>
      <Text style={{ color: C.white, fontSize: 26, fontWeight: '900' }}>{state === 'recovery' ? 'تعيين كلمة مرور جديدة' : state === 'success' ? 'تم التحقق بنجاح' : state === 'error' ? 'تعذر إكمال التحقق' : 'التحقق من البريد'}</Text>
      {state === 'working' && <ActivityIndicator color={C.mint} size="large"/>}
      <Text style={{ color: state === 'error' ? C.red : C.muted, lineHeight: 24 }}>{message}</Text>
      {state === 'recovery' && <>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="كلمة المرور الجديدة (8+)" placeholderTextColor="#71839A" style={{ backgroundColor: '#0B1422', borderColor: C.line, borderWidth: 1, borderRadius: 13, color: C.white, padding: 15 }}/>
        <TouchableOpacity disabled={busy} onPress={savePassword} style={{ backgroundColor: C.mint, borderRadius: 13, padding: 15, alignItems: 'center' }}>{busy ? <ActivityIndicator color="#06151B"/> : <Text style={{ color: '#06151B', fontWeight: '900' }}>حفظ كلمة المرور</Text>}</TouchableOpacity>
      </>}
      <Link href="/(tabs)/account" style={{ color: C.mint, fontWeight: '900', textAlign: 'center', padding: 12 }}>العودة إلى الحساب / BACK TO ACCOUNT</Link>
    </View>
  </ScrollView>;
}
