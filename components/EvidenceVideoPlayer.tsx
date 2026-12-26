import { requireNativeView } from 'expo';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Platform, Text, View } from 'react-native';

type EncryptedNativeProps = { assetId: string; style?: object };
const EncryptedNativeView = requireNativeView<EncryptedNativeProps>('NovaRefEncryptedVideoView');

type Props = { uri?: string; assetId?: string; fileName: string };

export default function EvidenceVideoPlayer({ uri, assetId, fileName }: Props) {
  if (assetId) {
    if (Platform.OS !== 'android') {
      return <Text style={{ color: '#F2C879', fontSize: 11 }}>التشغيل المشفّر متاح حاليًا على Android فقط / Encrypted playback is Android-only.</Text>;
    }
    return (
      <View style={{ gap: 7, marginTop: 8 }}>
        <EncryptedNativeView assetId={assetId} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#050A12', borderRadius: 9, overflow: 'hidden' }} />
        <Text style={{ color: '#AAB8CC', fontSize: 11 }}>تشغيل من المخزن المشفّر · مصادقة كل كتلة قبل فكّها / Encrypted vault playback · each chunk authenticated before release</Text>
        <Text style={{ color: '#8796AD', fontSize: 10 }} numberOfLines={1}>{fileName}</Text>
      </View>
    );
  }
  if (!uri) return null;
  return <PreviewPlayer uri={uri} fileName={fileName} />;
}

function PreviewPlayer({ uri, fileName }: { uri: string; fileName: string }) {
  const player = useVideoPlayer(uri, instance => { instance.pause(); });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { status, error } = useEvent(player, 'statusChange', { status: player.status });
  return (
    <View style={{ gap: 7, marginTop: 8 }}>
      <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#050A12', borderRadius: 9 }} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} allowsPictureInPicture={false} />
      <Text style={{ color: '#AAB8CC', fontSize: 11, lineHeight: 17 }}>{isPlaying ? 'قيد التشغيل / Playing' : 'متوقف مؤقتًا / Paused'} · {status === 'readyToPlay' ? 'جاهز / Ready' : status}</Text>
      {!!error && <Text style={{ color: '#F2C879', fontSize: 11 }}>تعذر تشغيل هذا الملف / Playback error: {error.message}</Text>}
      <Text style={{ color: '#8796AD', fontSize: 10 }} numberOfLines={1}>{fileName}</Text>
    </View>
  );
}
