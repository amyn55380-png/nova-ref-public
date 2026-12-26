import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Linking from 'expo-linking';
import { supabase } from '@/lib/supabase';

const C = { bg: '#070C16', panel: '#101B2B', panel2: '#14243A', line: '#2A405B', mint: '#78E2D0', white: '#F5F8FC', muted: '#A9B8CC', amber: '#F4C879', red: '#FF8D91' };
const AUTH_REDIRECT = Linking.createURL('auth/callback');
type Mode = 'signin' | 'signup';
function friendlyError(message: string) {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'البريد أو كلمة المرور غير صحيحة. راجع البيانات أو استخدم استعادة كلمة المرور.';
  if (m.includes('email not confirmed')) return 'الحساب موجود، لكن البريد لم يُؤكَّد بعد. أعد إرسال رسالة التأكيد.';
  if (m.includes('already registered') || m.includes('user already registered')) return 'هذا البريد مسجل بالفعل. انتقل إلى تسجيل الدخول أو استعادة كلمة المرور.';
  if ((m.includes('email_address_not_authorized') || m.includes('email address not authorized'))) return 'خدمة البريد الافتراضية في Supabase لا تسمح بالإرسال لهذا العنوان. يلزم إعداد SMTP مخصص مجاني/متاح.';
  if (m.includes('over_email_send_rate_limit') || m.includes('rate limit')) return 'تم بلوغ حد إرسال الرسائل مؤقتًا. انتظر قبل إعادة المحاولة؛ لا تضغط الإرسال بشكل متكرر.';
  if (m.includes('network') || m.includes('fetch')) return 'تعذر الاتصال بالخدمة. تحقق من الإنترنت ثم حاول مرة أخرى.';
  if (m.includes('password')) return 'كلمة المرور لا تطابق متطلبات الأمان. استخدم 8 أحرف على الأقل.';
  return message;
}
export default function AccountScreen() {
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [professionalConfirmed, setProfessionalConfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeError, setNoticeError] = useState(false);
  const normalizedEmail = useMemo(() => email.trim().toLowerCase(), [email]);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
  const validPassword = password.length >= 8;

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;
    const apply = (user: any) => {
      if (!mounted) return;
      setUserEmail(user?.email ?? null);
      const metadata = user?.user_metadata ?? {};
      setAgeConfirmed(metadata.age_confirmed_18_plus === true);
      setProfessionalConfirmed(metadata.professional_use_confirmed === true);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user ?? null));
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) setNotice('تعذر استعادة جلسة الدخول. حاول تسجيل الدخول مجددًا.');
      else apply(data.session?.user ?? null);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const setMessage = (message: string, isError = false) => { setNotice(message); setNoticeError(isError); };
  const submitAuth = async () => {
    if (!supabase) return setMessage('خدمة الحساب غير مهيأة. راجع إعدادات Supabase.', true);
    if (!validEmail) return setMessage('أدخل بريدًا إلكترونيًا صحيحًا.', true);
    if (!validPassword) return setMessage('كلمة المرور يجب ألا تقل عن 8 أحرف.', true);
    setBusy(true); setMessage('');
    try {
      const result = mode === 'signup'
        ? await supabase.auth.signUp({ email: normalizedEmail, password, options: { emailRedirectTo: AUTH_REDIRECT } })
        : await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (result.error) { setMessage(friendlyError(result.error.message), true); return; }
      if (mode === 'signup' && !result.data.session) {
        setMessage('تم إنشاء طلب الحساب. افتح أحدث رسالة تأكيد في بريدك واضغط رابط التأكيد للعودة إلى NOVA REF. إذا لم تصل الرسالة، استخدم «إعادة إرسال التأكيد» أدناه.');
      } else {
        setUserEmail(result.data.user?.email ?? normalizedEmail);
        setMessage('تم تسجيل الدخول بنجاح. مرحبًا بك في NOVA REF.');
      }
      setPassword('');
    } catch (e) {
      setMessage(friendlyError(e instanceof Error ? e.message : 'Unknown error'), true);
    } finally { setBusy(false); }
  };

  const resend = async () => {
    if (!supabase) return setMessage('خدمة الحساب غير مهيأة.', true);
    if (!validEmail) return setMessage('اكتب البريد الذي استخدمته عند إنشاء الحساب أولًا.', true);
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.resend({ type: 'signup', email: normalizedEmail, options: { emailRedirectTo: AUTH_REDIRECT } });
      if (error) setMessage(friendlyError(error.message), true);
      else setMessage('تم قبول طلب إعادة الإرسال. افحص Inbox وSpam/Junk، وانتظر قليلًا قبل طلب رسالة أخرى.');
    } catch (e) { setMessage(friendlyError(e instanceof Error ? e.message : 'Unknown error'), true); }
    finally { setBusy(false); }
  };

  const recover = async () => {
    if (!supabase) return setMessage('خدمة الحساب غير مهيأة.', true);
    if (!validEmail) return setMessage('أدخل بريد الحساب أولًا لاستعادة كلمة المرور.', true);
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: AUTH_REDIRECT });
      if (error) setMessage(friendlyError(error.message), true);
      else setMessage('إذا كان البريد مسجلًا، ستصلك رسالة استعادة. افحص Inbox وSpam/Junk ثم افتح الرابط على الهاتف.');
    } catch (e) { setMessage(friendlyError(e instanceof Error ? e.message : 'Unknown error'), true); }
    finally { setBusy(false); }
  };

  const saveAttestation = async (age: boolean, professional: boolean) => {
    setAgeConfirmed(age); setProfessionalConfirmed(professional);
    if (!supabase || !userEmail) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ data: {
      age_confirmed_18_plus: age,
      professional_use_confirmed: professional,
      professional_use_confirmed_at: age && professional ? new Date().toISOString() : null
    }});
    setBusy(false);
    if (error) setMessage(friendlyError(error.message), true);
    else setMessage('تم حفظ إعدادات أهلية ميزات Gemini. لا يؤثر ذلك على تسجيل الدخول أو حسابك.');
  };

  const signOut = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    setBusy(false);
    if (error) setMessage(friendlyError(error.message), true);
    else { setUserEmail(null); setAgeConfirmed(false); setProfessionalConfirmed(false); setMessage('تم تسجيل الخروج بأمان.'); }
  };

  const fieldStyle = { backgroundColor: '#0B1422', borderColor: C.line, borderWidth: 1, borderRadius: 14, color: C.white, paddingHorizontal: 15, paddingVertical: 15, fontSize: 15 } as const;
  const actionStyle = { backgroundColor: C.mint, paddingVertical: 16, borderRadius: 14, alignItems: 'center' as const };
  const secondaryStyle = { backgroundColor: C.panel2, borderColor: C.line, borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' as const };
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 56, paddingBottom: 48, gap: 18 }}>
      <View style={{ gap: 7 }}>
        <Text style={{ color: C.mint, fontWeight: '900', letterSpacing: 3, fontSize: 12 }}>NOVA REF · SECURE IDENTITY</Text>
        <Text style={{ color: C.white, fontSize: 30, fontWeight: '900' }}>مرحبًا بك</Text>
        <Text style={{ color: C.muted, fontSize: 15 }}>حساب واحد للوصول إلى مساحة عملك التحكيمية.</Text>
        <Text style={{ color: C.muted, fontSize: 12, letterSpacing: 1 }}>WELCOME TO YOUR REFEREE INTELLIGENCE WORKSPACE</Text>
      </View>
      <View style={{ backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 22, padding: 18, gap: 15 }}>
        {userEmail ? <>
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 10 }}>
            <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#173B3B', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.mint, fontSize: 25, fontWeight: '900' }}>✓</Text></View>
            <Text style={{ color: C.white, fontSize: 20, fontWeight: '900' }}>تم تسجيل الدخول</Text>
            <Text style={{ color: C.muted }}>{userEmail}</Text>
          </View>
          <View style={{ backgroundColor: '#0B1422', borderRadius: 15, padding: 14, gap: 12 }}>
            <Text style={{ color: C.white, fontWeight: '800' }}>أهلية ميزات Gemini / GEMINI ELIGIBILITY</Text>
            <Text style={{ color: C.muted, fontSize: 12, lineHeight: 19 }}>هذه التأكيدات تخص ميزات Gemini فقط، ولا تمنع إنشاء الحساب أو تسجيل الدخول. لا تُرسل فيديوهاتك إلى Gemini؛ معالجة الفيديو تظل محلية وفق سياسة التطبيق.</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Switch value={ageConfirmed} onValueChange={v => saveAttestation(v, professionalConfirmed)} trackColor={{ false: '#42516A', true: C.mint }} /><Text style={{ color: C.white, flex: 1 }}>أؤكد أن عمري 18 عامًا أو أكثر / I am 18+</Text></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Switch value={professionalConfirmed} onValueChange={v => saveAttestation(ageConfirmed, v)} trackColor={{ false: '#42516A', true: C.mint }} /><Text style={{ color: C.white, flex: 1 }}>استخدام مهني أو تجاري / Professional or business use</Text></View>
          </View>
          <TouchableOpacity disabled={busy} onPress={signOut} style={secondaryStyle}>{busy ? <ActivityIndicator color={C.mint}/> : <Text style={{ color: C.white, fontWeight: '800' }}>تسجيل الخروج / SIGN OUT</Text>}</TouchableOpacity>
        </> : <>
          <View style={{ flexDirection: 'row', backgroundColor: '#0A1422', borderRadius: 13, padding: 4, gap: 4 }}>
            <TouchableOpacity onPress={() => { setMode('signup'); setMessage(''); }} style={{ flex: 1, padding: 12, borderRadius: 10, backgroundColor: mode === 'signup' ? C.mint : 'transparent', alignItems: 'center' }}><Text style={{ color: mode === 'signup' ? '#06151B' : C.muted, fontWeight: '900' }}>إنشاء حساب</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setMode('signin'); setMessage(''); }} style={{ flex: 1, padding: 12, borderRadius: 10, backgroundColor: mode === 'signin' ? C.mint : 'transparent', alignItems: 'center' }}><Text style={{ color: mode === 'signin' ? '#06151B' : C.muted, fontWeight: '900' }}>تسجيل الدخول</Text></TouchableOpacity>
          </View>
          <View style={{ gap: 7 }}>
            <Text style={{ color: C.white, fontWeight: '800' }}>البريد الإلكتروني / EMAIL</Text>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" placeholder="name@example.com" placeholderTextColor="#72839B" style={fieldStyle} editable={!busy}/>
          </View>
          <View style={{ gap: 7 }}>
            <Text style={{ color: C.white, fontWeight: '800' }}>كلمة المرور / PASSWORD</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} textContentType={mode === 'signup' ? 'newPassword' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'password'} placeholder="8 أحرف على الأقل" placeholderTextColor="#72839B" style={[fieldStyle, { flex: 1 }]} editable={!busy}/>
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={{ padding: 12, backgroundColor: C.panel2, borderRadius: 12 }}><Text style={{ color: C.mint, fontWeight: '800' }}>{showPassword ? 'إخفاء' : 'إظهار'}</Text></TouchableOpacity>
            </View>
            <Text style={{ color: C.muted, fontSize: 11 }}>استخدم 8 أحرف على الأقل، ولا تشارك كلمة المرور مع أي شخص.</Text>
          </View>
          <TouchableOpacity disabled={busy} onPress={submitAuth} style={[actionStyle, { opacity: busy ? 0.7 : 1 }]}>{busy ? <ActivityIndicator color="#06151B"/> : <Text style={{ color: '#06151B', fontWeight: '900', fontSize: 15 }}>{mode === 'signup' ? 'إنشاء حساب آمن / CREATE ACCOUNT' : 'دخول إلى حسابي / SIGN IN'}</Text>}</TouchableOpacity>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity disabled={busy} onPress={recover} style={[secondaryStyle, { flex: 1 }]}><Text style={{ color: C.white, fontWeight: '800', fontSize: 12 }}>نسيت كلمة المرور؟</Text></TouchableOpacity>
            <TouchableOpacity disabled={busy} onPress={resend} style={[secondaryStyle, { flex: 1 }]}><Text style={{ color: C.mint, fontWeight: '800', fontSize: 12 }}>إعادة إرسال التأكيد</Text></TouchableOpacity>
          </View>
          <Text style={{ color: C.muted, fontSize: 11, lineHeight: 18 }}>بعد إنشاء الحساب، افتح رسالة التأكيد على هذا الهاتف للعودة تلقائيًا إلى التطبيق. افحص البريد غير الهام إذا لم تجدها.</Text>
        </>}
        {!!notice && <View style={{ backgroundColor: noticeError ? '#3A2028' : '#12332F', borderColor: noticeError ? '#80424A' : '#28675C', borderWidth: 1, borderRadius: 13, padding: 13 }}><Text style={{ color: noticeError ? '#FFC2C4' : C.mint, lineHeight: 21 }}>{notice}</Text></View>}
      </View>
      <View style={{ gap: 7 }}>
        <Text style={{ color: C.amber, fontWeight: '900', fontSize: 12 }}>خصوصيتك أولًا / PRIVACY FIRST</Text>
        <Text style={{ color: C.muted, fontSize: 12, lineHeight: 20 }}>تُستخدم خدمة الحساب لإدارة الهوية والجلسة فقط. فيديوهات المباريات وإطارات الأدلة لا تُرسل إلى خادم المصادقة أو أي خدمة AI خارجية.</Text>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
