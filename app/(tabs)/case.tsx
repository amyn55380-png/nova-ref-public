import { useCallback, useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer, type VideoThumbnail } from 'expo-video';
import { deleteLocalEvidence, listLocalEvidence, saveLocalEvidence, verifyLocalEvidence, type SavedEvidenceSummary } from '../../src/evidence/localEvidenceStore';

const C = {
  bg: '#080D18',
  panel: '#111B2B',
  line: '#293A52',
  mint: '#70D6C5',
  white: '#FFFFFF',
  muted: '#AAB8CC',
  amber: '#F2C879',
};

function formatBytes(bytes?: number | null) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return 'غير متاح / unavailable';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDuration(milliseconds?: number | null) {
  if (typeof milliseconds !== 'number' || !Number.isFinite(milliseconds) || milliseconds < 0) return 'غير متاح / unavailable';
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function formatTimestamp(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

export default function NewCaseScreen() {
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [playerError, setPlayerError] = useState('');
  const [playerDurationSeconds, setPlayerDurationSeconds] = useState<number | null>(null);
  const [frames, setFrames] = useState<VideoThumbnail[]>([]);
  const [frameStatus, setFrameStatus] = useState<'idle' | 'extracting' | 'ready' | 'partial' | 'error'>('idle');
  const [frameError, setFrameError] = useState('');
  const [frameProgress, setFrameProgress] = useState({ completed: 0, total: 0 });
  const [extractionAttempt, setExtractionAttempt] = useState(0);
  const [savedCases, setSavedCases] = useState<SavedEvidenceSummary[]>([]);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [autoSaveAttemptedUri, setAutoSaveAttemptedUri] = useState<string | null>(null);
  const player = useVideoPlayer(null);

  const refreshSavedCases = useCallback(async () => {
    try {
      setSavedCases(await listLocalEvidence());
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : 'تعذر قراءة سجل الأدلة المحلي.');
    }
  }, []);

  useEffect(() => {
    void refreshSavedCases();
  }, []);

  useEffect(() => {
    let active = true;
    setFrames([]);
    setFrameProgress({ completed: 0, total: 0 });
    setFrameError('');
    setPlayerDurationSeconds(null);
    setFrameStatus(asset?.uri ? 'extracting' : 'idle');

    if (!asset?.uri) {
      player.replace(null);
      setPlayerError('');
      return () => { active = false; };
    }

    const sourceSubscription = player.addListener('sourceLoad', async ({ duration }) => {
      if (!active) return;
      if (!Number.isFinite(duration) || duration <= 0) {
        setFrameStatus('error');
        setFrameError('تعذر قراءة مدة الفيديو؛ لم يتم استخراج إطارات.');
        return;
      }
      setPlayerDurationSeconds(duration);

      // Bounded, evenly-spaced temporal coverage across the complete clip.
      // This is still sampling, not exhaustive frame-by-frame decoding.
      const maxSampleFrames = 48;
      const sampleCount = Math.min(maxSampleFrames, Math.max(1, Math.ceil(duration / 2)));
      const times = Array.from(
        { length: sampleCount },
        (_, index) => duration * (index + 0.5) / sampleCount,
      );
      const batchSize = 6;
      const collected: VideoThumbnail[] = [];
      setFrameProgress({ completed: 0, total: sampleCount });

      try {
        for (let offset = 0; offset < times.length; offset += batchSize) {
          if (!active) return;
          const batchTimes = times.slice(offset, offset + batchSize);
          const generated = await player.generateThumbnailsAsync(batchTimes, {
            maxWidth: 640,
            maxHeight: 360,
          });
          if (!active) return;
          collected.push(...generated);
          setFrames([...collected]);
          setFrameProgress({ completed: collected.length, total: sampleCount });
        }
        if (!active) return;
        setFrameStatus(!collected.length ? 'error' : collected.length < sampleCount ? 'partial' : 'ready');
        if (!collected.length) setFrameError('لم يُرجع الجهاز أي إطارات لهذا الفيديو.');
        else if (collected.length < sampleCount) {
          setFrameError(`اكتمل استخراج جزئي: ${collected.length} من ${sampleCount} إطارًا. لن نعتبر العينة كاملة ولن نبدأ التحليل.`);
        }
      } catch (error) {
        if (!active) return;
        setFrameStatus('error');
        setFrameError(error instanceof Error ? error.message : 'تعذر استخراج الإطارات على هذا الجهاز.');
      }
    });

    player.replaceAsync({
      uri: asset.uri,
      metadata: { title: asset.fileName || 'NOVA REF evidence' },
    }).then(() => {
      if (active) setPlayerError('');
    }).catch((error: unknown) => {
      if (active) {
        setPlayerError(error instanceof Error ? error.message : 'تعذر تشغيل هذا الفيديو على الجهاز.');
        setFrameStatus('error');
        setFrameError('لم يكتمل تحميل الفيديو؛ لم يتم استخراج الإطارات.');
      }
    });

    return () => {
      active = false;
      sourceSubscription.remove();
    };
  }, [asset?.uri, asset?.fileName, player, extractionAttempt]);

  const chooseVideo = async () => {
    if (pickerBusy) return;
    setPickerBusy(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'إذن الوصول مطلوب / Permission required',
          'اسمح بالوصول إلى الفيديو الذي تختاره فقط لعرضه محليًا داخل NOVA REF.',
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsMultipleSelection: false,
        selectionLimit: 1,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;
      const selected = result.assets[0];
      if (selected.type !== 'video') {
        Alert.alert('ملف غير مدعوم / Unsupported file', 'اختر ملف فيديو.');
        return;
      }
      setAsset(selected);
      setAutoSaveAttemptedUri(null);
      setPlayerError('');
    } catch (error) {
      Alert.alert(
        'تعذر اختيار الفيديو / Video selection failed',
        error instanceof Error ? error.message : 'حدث خطأ غير معروف.',
      );
    } finally {
      setPickerBusy(false);
    }
  };

  const retryFrameExtraction = useCallback(() => {
    if (!asset?.uri || frameStatus === 'extracting') return;
    setFrames([]);
    setFrameError('');
    setFrameProgress({ completed: 0, total: 0 });
    setAutoSaveAttemptedUri(null);
    setExtractionAttempt((attempt) => attempt + 1);
  }, [asset?.uri, frameStatus]);

  const saveCurrentEvidence = useCallback(async () => {
    if (!asset?.uri || saveBusy || frameStatus !== 'ready') return;
    setSaveBusy(true);
    setSaveMessage('');
    try {
      if (
        frameStatus !== 'ready' ||
        frameProgress.total <= 0 ||
        frameProgress.completed !== frameProgress.total ||
        frames.length !== frameProgress.total ||
        frameError
      ) {
        throw new Error('FRAME_SAMPLE_INCOMPLETE: لا يمكن حفظ عينة إطارات غير مكتملة أو غير متحققة. أعد المحاولة محليًا حتى تكتمل العينة.');
      }
      const frameRecords = frames.map((frame) => ({
        timestampSeconds: typeof frame.actualTime === 'number' ? frame.actualTime : frame.requestedTime,
        timestampBasis: (typeof frame.actualTime === 'number' ? 'actual' : 'requested') as 'actual' | 'requested',
        thumbnail: frame,
      }));
      const saved = await saveLocalEvidence({
        sourceUri: asset.uri,
        originalFileName: asset.fileName,
        mimeType: asset.mimeType,
        durationMs: playerDurationSeconds !== null ? playerDurationSeconds * 1000 : asset.duration,
        sizeBytes: asset.fileSize,
        width: asset.width,
        height: asset.height,
        frames: frameRecords,
      });
      await refreshSavedCases();
      setSaveMessage(`تم حفظ نسخة محلية والتحقق من بصمة SHA-256 · ${saved.id}`);
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : 'تعذر حفظ الأدلة على هذا الجهاز.');
    } finally {
      setSaveBusy(false);
    }
  }, [asset, saveBusy, frameStatus, frames, frameError, frameProgress, playerDurationSeconds, refreshSavedCases]);

  // Save evidence automatically after the device has generated its local frame sample.
  // This removes the extra save-button step while keeping the original video on the phone.
  useEffect(() => {
    if (!asset?.uri || frameStatus !== 'ready' || frames.length === 0 || saveBusy || autoSaveAttemptedUri === asset.uri) return;
    setAutoSaveAttemptedUri(asset.uri);
    void saveCurrentEvidence();
  }, [asset?.uri, frameStatus, frames, saveBusy, autoSaveAttemptedUri, saveCurrentEvidence]);

  const verifySavedEvidence = async (id: string) => {
    try {
      const valid = await verifyLocalEvidence(id);
      setSaveMessage(valid
        ? 'نجح التحقق: بصمة SHA-256 تطابق نسخة الفيديو المحفوظة.'
        : 'فشل التحقق: الملف مفقود أو تغيرت بصمته.');
    } catch (error) {
      setSaveMessage(error instanceof Error ? error.message : 'تعذر التحقق من الأدلة المحلية.');
    }
  };

  const confirmDeleteEvidence = (id: string) => {
    Alert.alert(
      'حذف ملف الأدلة / Delete evidence',
      'سيتم حذف نسخة الفيديو المحلية وسجلها من مساحة NOVA REF الخاصة بهذا الجهاز. لن يُحذف الملف الأصلي من مكتبة الهاتف.',
      [
        { text: 'إلغاء / Cancel', style: 'cancel' },
        {
          text: 'حذف / Delete',
          style: 'destructive',
          onPress: () => {
            try {
              deleteLocalEvidence(id);
              void refreshSavedCases();
              setSaveMessage('تم حذف النسخة المحلية وسجلها من التطبيق.');
            } catch (error) {
              setSaveMessage(error instanceof Error ? error.message : 'تعذر حذف ملف الأدلة.');
            }
          },
        },
      ],
    );
  };

  const panel = {
    backgroundColor: C.panel,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 11,
  } as const;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 20, paddingTop: 58, paddingBottom: 44, gap: 18 }}
    >
      <Text style={{ color: C.mint, fontSize: 12, fontWeight: '900', letterSpacing: 2 }}>
        NOVA REF · VIDEO INTAKE
      </Text>
      <Text style={{ color: C.white, fontSize: 28, fontWeight: '900' }}>
        غرفة تحليل الفيديو
      </Text>
      <Text style={{ color: C.muted, fontSize: 14, lineHeight: 22 }}>
        اختر مقطع الواقعة مباشرة من هاتفك. لا تحتاج إلى تحديد مباراة أو دوري أو كتابة وصف يدوي لبدء رحلة استقبال الفيديو.
      </Text>

      <View style={[panel, { borderColor: '#38645E', backgroundColor: '#102522' }]}>
        <Text style={{ color: C.mint, fontWeight: '900', fontSize: 16 }}>
          قفل خصوصية الأدلة / Evidence Privacy Lock
        </Text>
        <Text style={{ color: C.white, fontSize: 13, lineHeight: 21 }}>
          الفيديو والإطارات المستخرجة تتم معالجتها محليًا داخل التطبيق في هذه المرحلة. لا يوجد رفع إلى Supabase أو Google Gemini، ولا إرسال لإطارات أو صور إلى خادم خارجي.
        </Text>
        <Text style={{ color: C.amber, fontSize: 12, lineHeight: 19 }}>
          استخراج الإطارات هو تجهيز للأدلة فقط، وليس كشفًا تلقائيًا للواقعة أو قرارًا تحكيميًا. لن نعرض نتيجة قبل بناء محرك التحليل واختباره على مقاطع حقيقية.
        </Text>
      </View>

      <View style={panel}>
        <Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>
          ملف الواقعة / Incident video
        </Text>
        <Text style={{ color: C.muted, fontSize: 12, lineHeight: 19 }}>
          اختر فيديو واحدًا. ستظهر معاينة وبيانات الملف التي يوفرها نظام الهاتف؛ لا نخمن البيانات غير المتاحة.
        </Text>
        <TouchableOpacity
          onPress={chooseVideo}
          disabled={pickerBusy}
          style={{
            backgroundColor: '#15302F',
            borderColor: C.mint,
            borderWidth: 1,
            padding: 15,
            borderRadius: 12,
            alignItems: 'center',
            opacity: pickerBusy ? 0.6 : 1,
          }}
        >
          <Text style={{ color: C.mint, fontWeight: '900' }}>
            {pickerBusy ? 'جارٍ فتح مكتبة الفيديو…' : 'اختيار فيديو من الهاتف / Choose video'}
          </Text>
        </TouchableOpacity>

        {asset ? (
          <View style={{ gap: 12 }}>
            <VideoView
              player={player}
              style={{ width: '100%', height: 220, backgroundColor: '#05080F', borderRadius: 12 }}
              nativeControls
              contentFit="contain"
            />
            <Text style={{ color: C.white, fontWeight: '800' }} numberOfLines={2}>
              {asset.fileName || 'اسم الملف غير متاح / filename unavailable'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[
                ['المدة / Duration', formatDuration(asset.duration)],
                ['الحجم / Size', formatBytes(asset.fileSize)],
                ['الدقة / Resolution', asset.width > 0 && asset.height > 0 ? `${asset.width} × ${asset.height}` : 'غير متاحة / unavailable'],
                ['النوع / MIME', asset.mimeType || 'غير متاح / unavailable'],
              ].map(([label, value]) => (
                <View key={label} style={{ backgroundColor: '#0B1321', borderRadius: 10, padding: 10, minWidth: '46%', flexGrow: 1, gap: 4 }}>
                  <Text style={{ color: C.muted, fontSize: 10 }}>{label}</Text>
                  <Text style={{ color: C.white, fontSize: 12, fontWeight: '800' }}>{value}</Text>
                </View>
              ))}
            </View>
            {playerDurationSeconds !== null ? (
              <Text style={{ color: C.muted, fontSize: 11 }}>مدة مشغل الفيديو المقروءة محليًا: {formatDuration(playerDurationSeconds * 1000)} · مدة مكتبة الهاتف: {formatDuration(asset.duration)}</Text>
            ) : null}
            {!!playerError && (
              <Text style={{ color: C.amber, fontSize: 12, lineHeight: 19 }}>
                تعذر تشغيل المعاينة: {playerError}
              </Text>
            )}
            <TouchableOpacity
              onPress={saveCurrentEvidence}
              disabled={saveBusy || frameStatus !== 'ready' || frameProgress.total <= 0 || frames.length !== frameProgress.total}
              style={{
                backgroundColor: '#15302F',
                borderColor: C.mint,
                borderWidth: 1,
                padding: 14,
                borderRadius: 11,
                alignItems: 'center',
                opacity: saveBusy || frameStatus !== 'ready' || frameProgress.total <= 0 || frames.length !== frameProgress.total ? 0.55 : 1,
              }}
            >
              <Text style={{ color: C.mint, fontWeight: '900' }}>
                {saveBusy ? 'جارٍ نسخ الفيديو وحساب البصمة…' : 'حفظ الأدلة على هذا الجهاز / Save locally'}
              </Text>
            </TouchableOpacity>
            {!!saveMessage && (
              <Text style={{ color: C.amber, fontSize: 11, lineHeight: 18 }}>{saveMessage}</Text>
            )}
            <TouchableOpacity
              onPress={() => setAsset(null)}
              style={{ borderColor: C.line, borderWidth: 1, padding: 12, borderRadius: 10, alignItems: 'center' }}
            >
              <Text style={{ color: C.muted, fontWeight: '800' }}>إزالة المقطع المختار / Remove selected clip</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ minHeight: 110, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 6 }}>
            <Text style={{ color: C.muted, fontSize: 14, fontWeight: '800' }}>لم يتم اختيار فيديو بعد</Text>
            <Text style={{ color: C.muted, fontSize: 11 }}>No video selected yet</Text>
          </View>
        )}
      </View>

      {asset ? (
        <View style={panel}>
          <Text style={{ color: C.white, fontWeight: '900' }}>إطارات الدليل / Evidence frames</Text>
          <Text style={{ color: C.muted, fontSize: 12, lineHeight: 19 }}>
            يستخرج الجهاز حتى 48 إطار معاينة على دفعات من 6 إطارات موزعة على مدة الفيديو. في المقاطع الأطول من 96 ثانية تصبح الفواصل أوسع بسبب الحد الأقصى. هذه عينة أولية وليست مسحًا لكل إطار ولا تحدد لحظة المخالفة.
          </Text>
          {frameStatus === 'extracting' ? (
            <Text style={{ color: C.amber, fontSize: 12 }}>جارٍ استخراج الإطارات محليًا… {frameProgress.completed} / {frameProgress.total} · Extracting locally</Text>
          ) : null}
          {frameStatus === 'ready' ? (
            <Text style={{ color: C.mint, fontSize: 12 }}>اكتملت العينة: {frames.length} / {frameProgress.total} إطارًا · Complete sample</Text>
          ) : null}
          {(frameStatus === 'ready' || frameStatus === 'partial') ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {frames.map((frame, index) => {
                const timestamp = typeof frame.actualTime === 'number' ? frame.actualTime : frame.requestedTime;
                return (
                  <View key={index} style={{ width: '48%', flexGrow: 1, gap: 5 }}>
                    <Image
                      source={frame}
                      style={{ width: '100%', height: 112, borderRadius: 9, backgroundColor: '#05080F' }}
                      contentFit="contain"
                    />
                    <Text style={{ color: C.muted, fontSize: 11 }}>
                      إطار {index + 1} · {formatTimestamp(timestamp)}
                      {typeof frame.actualTime === 'number' ? ' · وقت فعلي' : ' · وقت مطلوب'}
                    </Text>
                    <Text style={{ color: C.muted, fontSize: 10 }}>
                      {frame.width} × {frame.height} px
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
          {frameStatus === 'partial' || frameStatus === 'error' ? (
            <>
              <Text style={{ color: C.amber, fontSize: 12, lineHeight: 19 }}>
                {frameError || 'تعذر استخراج الإطارات.'}
              </Text>
              <TouchableOpacity
                onPress={retryFrameExtraction}
                disabled={frameStatus === 'extracting'}
                style={{ borderColor: C.amber, borderWidth: 1, padding: 12, borderRadius: 10, alignItems: 'center' }}
              >
                <Text style={{ color: C.amber, fontWeight: '900' }}>إعادة محاولة استخراج الإطارات محليًا / Retry extraction</Text>
              </TouchableOpacity>
              <Text style={{ color: C.muted, fontSize: 10, lineHeight: 16 }}>تعيد المحاولة استخراج العينة كاملة من البداية؛ لا ترفع الفيديو ولا تستكمل من خادم خارجي.</Text>
            </>
          ) : null}
        </View>
      ) : null}

      <View style={panel}>
        <Text style={{ color: C.white, fontWeight: '900' }}>أرشيف الأدلة المحلي / Local evidence archive</Text>
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 18 }}>
          تُحفظ نسخة الفيديو وصور الإطارات بصيغة PNG داخل مساحة التطبيق الخاصة، مع سجل JSON وبصمات SHA-256 مستقلة للفيديو ولكل صورة. لا تُرفع الملفات. حذف السجل يحذف النسخ المحلية كلها ولا يمس الملف الأصلي في مكتبة الهاتف.
        </Text>
        {savedCases.length === 0 ? (
          <Text style={{ color: C.muted, fontSize: 12 }}>لا توجد ملفات أدلة محفوظة بعد / No saved evidence yet.</Text>
        ) : savedCases.map((saved) => (
          <View key={saved.id} style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, gap: 6 }}>
            <Text style={{ color: C.white, fontSize: 12, fontWeight: '800' }} numberOfLines={1}>
              {saved.originalFileName || saved.id}
            </Text>
            <Text style={{ color: C.muted, fontSize: 10 }}>
              {new Date(saved.createdAt).toLocaleString()} · {formatBytes(saved.sizeBytes)} · {saved.frameCount} إطار مسجل
            </Text>
            <Text style={{ color: C.muted, fontSize: 9 }} numberOfLines={1}>
              SHA-256 للفيديو: {saved.sha256}
            </Text>
            {saved.frames.length > 0 ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: C.mint, fontSize: 11, fontWeight: '800' }}>
                  خط زمني لعينات الإطارات المحفوظة / Saved frame sample timeline
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {saved.frames.map((frame) => (
                    <View key={frame.index} style={{ width: '48%', flexGrow: 1, gap: 4 }}>
                      <Image
                        source={{ uri: frame.uri }}
                        style={{ width: '100%', height: 92, borderRadius: 8, backgroundColor: '#05080F' }}
                        contentFit="contain"
                      />
                      <Text style={{ color: C.muted, fontSize: 10 }}>
                        {formatTimestamp(frame.timestampSeconds)} · {frame.timestampBasis === 'actual' ? 'وقت فعلي' : 'وقت مطلوب'}
                      </Text>
                      <Text style={{ color: C.muted, fontSize: 9 }} numberOfLines={1}>
                        SHA-256: {frame.sha256}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : (
              <Text style={{ color: C.muted, fontSize: 10 }}>
                هذا السجل أقدم من إصدار حفظ الصور أو لا يحتوي صور إطارات محفوظة.
              </Text>
            )}
            <TouchableOpacity
              onPress={() => void verifySavedEvidence(saved.id)}
              style={{ alignSelf: 'flex-start', borderColor: C.mint, borderWidth: 1, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: C.mint, fontSize: 11, fontWeight: '800' }}>التحقق من سلامة الملف / Verify integrity</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => confirmDeleteEvidence(saved.id)}
              style={{ alignSelf: 'flex-start', borderColor: '#70424A', borderWidth: 1, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8 }}
            >
              <Text style={{ color: '#F2A4A9', fontSize: 11, fontWeight: '800' }}>حذف النسخة المحلية / Delete local copy</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={[panel, { borderColor: '#38645E' }]}>
        <Text style={{ color: C.mint, fontWeight: '900', fontSize: 15 }}>غرفة التحليل المحلية / Local Analysis Room</Text>
        <Text style={{ color: C.muted, fontSize: 12, lineHeight: 19 }}>
          بعد حفظ الفيديو محليًا، افتح غرفة التحليل لفحص سلامة الملف والإطارات. كشف الحوادث يحتاج نموذج رؤية موثوقًا لم يُعتمد بعد.
        </Text>
        <Link href="/(tabs)/analysis" style={{ color: C.mint, fontWeight: '900', paddingVertical: 8 }}>
          فتح غرفة التحليل ← / OPEN ANALYSIS ROOM
        </Link>
      </View>

      <View style={panel}>
        <Text style={{ color: C.white, fontWeight: '900' }}>المرحلة التالية / Next stage</Text>
        {[
          'فحص الترميز ومعدل الإطارات والبيانات الفنية محليًا.',
          'بناء خط زمني موثق للإطارات دون اختلاق أحداث.',
          'اختبار نماذج الرؤية الحاسوبية على الجهاز وقياس دقتها.',
          'مطابقة الوقائع مع نصوص قوانين IFAB الرسمية الموثقة.',
        ].map((item, index) => (
          <View key={item} style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}>
            <Text style={{ color: C.mint, fontWeight: '900' }}>{index + 1}.</Text>
            <Text style={{ color: C.muted, flex: 1, fontSize: 12, lineHeight: 19 }}>{item}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        disabled
        style={{ backgroundColor: '#263348', padding: 16, borderRadius: 12, alignItems: 'center', opacity: 0.8 }}
      >
        <Text style={{ color: C.muted, fontWeight: '900' }}>
          التحليل التحكيمي المحلي قيد التطوير / Referee analysis in development
        </Text>
      </TouchableOpacity>
      <Text style={{ color: C.muted, fontSize: 11, lineHeight: 18 }}>
        لا يتم إنشاء حالة أو تقرير وهمي. استخراج صور من الفيديو لا يعني أن القرار التحكيمي قد تم تحليله.
      </Text>
    </ScrollView>
  );
}
