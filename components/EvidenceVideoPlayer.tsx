import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Text, View } from 'react-native';

type Props = {
  uri: string;
  fileName: string;
};

export default function EvidenceVideoPlayer({ uri, fileName }: Props) {
  const player = useVideoPlayer(uri, instance => {
    instance.pause();
  });
  const { isPlaying } = useEvent(player, 'playingChange', {
    isPlaying: player.playing,
  });
  const { status, error } = useEvent(player, 'statusChange', {
    status: player.status,
    error: null,
  });

  return (
    <View style={{ gap: 7, marginTop: 8 }}>
      <VideoView
        player={player}
        style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#050A12', borderRadius: 9 }}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
        allowsPictureInPicture={false}
      />
      <Text style={{ color: '#AAB8CC', fontSize: 11, lineHeight: 17 }}>
        {isPlaying ? 'قيد التشغيل / Playing' : 'متوقف مؤقتًا / Paused'}
        {' · '}
        {status === 'readyToPlay' ? 'جاهز / Ready' : status}
      </Text>
      {!!error && (
        <Text style={{ color: '#F2C879', fontSize: 11 }}>
          تعذر تشغيل هذا الملف / Playback error: {error.message}
        </Text>
      )}
      <Text style={{ color: '#8796AD', fontSize: 10 }} numberOfLines={1}>
        {fileName}
      </Text>
    </View>
  );
}
