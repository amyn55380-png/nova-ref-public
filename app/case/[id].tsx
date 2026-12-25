import { useEffect, useState } from 'react';
import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { listLocalEvidence, type SavedEvidenceSummary } from '../../src/evidence/localEvidenceStore';
import { listLocalAnalyses, type LocalAnalysisRecord } from '../../src/evidence/localAnalysisStore';

const C = { bg: '#080D18', panel: '#111B2B', line: '#293A52', mint: '#70D6C5', white: '#FFFFFF', muted: '#AAB8CC', amber: '#F2C879' };

export default function LocalCaseDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [evidence, setEvidence] = useState<SavedEvidenceSummary | null>(null);
  const [analysis, setAnalysis] = useState<LocalAnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [items, records] = await Promise.all([listLocalEvidence(), listLocalAnalyses()]);
        if (!active) return;
        const found = items.find(item => item.id === id) ?? null;
        setEvidence(found);
        setAnalysis(records.find(record => record.evidenceId === id) ?? null);
        if (!found) setError('لم نعثر على هذه الحالة في مساحة الأدلة المحلية على هذا الجهاز.');
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'تعذر قراءة السجل المحلي.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id]);

  return <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingTop: 56, gap: 16 }}>
    <Stack.Screen options={{ title: 'Local evidence / الأدلة المحلية', headerShown: true, headerStyle: { backgroundColor: C.bg }, headerTintColor: C.white }} />
    <Text style={{ color: C.mint, fontWeight: '900', letterSpacing: 1 }}>NOVA REF / LOCAL CASE</Text>
    <Text style={{ color: C.white, fontSize: 25, fontWeight: '900' }}>تفاصيل الأدلة المحلية</Text>
    <View style={{ backgroundColor: '#102923', borderColor: '#32645D', borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 }}>
      <Text style={{ color: C.mint, fontWeight: '900' }}>LOCAL-ONLY PRIVACY LOCK</Text>
      <Text style={{ color: C.white, lineHeight: 21 }}>الفيديو والإطارات وسجلات الرصد محفوظة على هذا الجهاز. هذه الشاشة لا تتصل بـ Supabase أو Gemini ولا تنشئ روابط تنزيل خارجية.</Text>
    </View>
    {loading ? <ActivityIndicator color={C.mint} /> : error ? <Text style={{ color: C.amber }}>{error}</Text> : evidence ? <View style={{ backgroundColor: C.panel, borderColor: C.line, borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 }}>
      <Text style={{ color: C.white, fontWeight: '800' }}>{evidence.originalFileName ?? 'Video evidence'}</Text>
      <Text style={{ color: C.muted }}>الحجم: {(evidence.sizeBytes / 1048576).toFixed(2)} MB</Text>
      <Text style={{ color: C.muted }}>عدد الإطارات المحفوظة: {evidence.frameCount}</Text>
      <Text selectable style={{ color: C.muted, fontSize: 11 }}>SHA-256: {evidence.sha256}</Text>
      <Text style={{ color: C.white, fontWeight: '800', marginTop: 8 }}>حالة الرصد المحلي</Text>
      <Text style={{ color: C.muted }}>{analysis ? analysis.status : 'لم يُشغّل الرصد المحلي لهذه الحالة بعد.'}</Text>
      {analysis ? <Text style={{ color: C.amber }}>رصد عام للأشخاص والكرة فقط؛ ليس قرارًا تحكيميًا معتمدًا.</Text> : null}
    </View> : null}
    <Link href="/(tabs)/analysis" style={{ color: C.mint, fontWeight: '900' }}>فتح غرفة التحليل المحلية ←</Link>
    <Link href="/(tabs)/truth-room" style={{ color: C.mint }}>العودة إلى غرفة الحقيقة ←</Link>
  </ScrollView>;
}
