import { useCallback } from 'react';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

export function useTestAudioPlayer(audioUri) {
  const player = useAudioPlayer(audioUri ?? null);
  const status = useAudioPlayerStatus(player);

  const togglePlay = useCallback(async () => {
    if (!audioUri) return;

    try {
      if (status.playing) {
        player.pause();
      } else {
        if (status.currentTime >= (status.duration || 0) - 0.05 && status.duration > 0) {
          await player.seekTo(0);
        }
        player.play();
      }
    } catch (error) {
      console.error('Audio playback error:', error);
      throw error;
    }
  }, [audioUri, player, status.currentTime, status.duration, status.playing]);

  const stop = useCallback(() => {
    try {
      player.pause();
      player.seekTo(0);
    } catch (error) {
      console.error('Audio stop error:', error);
    }
  }, [player]);

  return {
    isPlaying: Boolean(status.playing),
    togglePlay,
    stop,
    status,
  };
}
