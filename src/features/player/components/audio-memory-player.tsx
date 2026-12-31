import { Button } from "@components/button";
import { Pressable } from "@components/pressable";
import { formatBytes, formatMemoryDate } from "@features/memories/format";
import type { MemoryItem } from "@features/memories/types";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, type LayoutChangeEvent, Text, View } from "react-native";

import { formatDurationSeconds } from "../cache";
import { usePlayerStore } from "../store";

interface AudioMemoryPlayerProps {
  item: MemoryItem;
  uri: string;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}

const SKIP_SECONDS = 10;

export const AudioMemoryPlayer = ({
  item,
  uri,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: AudioMemoryPlayerProps) => {
  const [barWidth, setBarWidth] = useState(0);

  const registerStopCallback = usePlayerStore((s) => s.registerStopCallback);
  const unregisterStopCallback = usePlayerStore((s) => s.unregisterStopCallback);
  const setPlayerState = usePlayerStore((s) => s.setState);

  const player = useAudioPlayer(uri, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
  }, []);

  // Register stop handler & enforce cleanup when switching tracks or unmounting
  useEffect(() => {
    const stopPlayback = () => {
      try {
        player.pause();
      } catch {
        // Player may already be released on unmount
      }
    };

    registerStopCallback(item.driveFileId, stopPlayback);
    setPlayerState({ status: "loading", activeFileId: item.driveFileId });

    return () => {
      stopPlayback();
      unregisterStopCallback(item.driveFileId);
      setPlayerState({ status: "idle" });
    };
  }, [item.driveFileId, player, registerStopCallback, unregisterStopCallback, setPlayerState]);

  // Sync live audio status into Zustand player store
  useEffect(() => {
    const positionMillis = Math.floor((status.currentTime || 0) * 1000);
    const durationMillis = Math.floor((status.duration || 0) * 1000);

    if (!status.isLoaded || status.isBuffering) {
      setPlayerState({ status: "loading", activeFileId: item.driveFileId });
    } else if (status.playing) {
      setPlayerState({
        status: "playing",
        activeFileId: item.driveFileId,
        positionMillis,
        durationMillis,
      });
    } else {
      setPlayerState({
        status: "paused",
        activeFileId: item.driveFileId,
        positionMillis,
        durationMillis,
      });
    }
  }, [item.driveFileId, status.isLoaded, status.isBuffering, status.playing, status.currentTime, status.duration, setPlayerState]);

  const duration = status.duration > 0 ? status.duration : 0;
  const currentTime = status.currentTime > 0 ? Math.min(status.currentTime, duration || status.currentTime) : 0;
  const progressRatio = duration > 0 ? Math.min(Math.max(currentTime / duration, 0), 1) : 0;

  const handleTogglePlay = useCallback(() => {
    try {
      if (status.playing) {
        player.pause();
      } else {
        if (duration > 0 && currentTime >= duration - 0.3) {
          void player.seekTo(0);
        }
        player.play();
      }
    } catch {
      setPlayerState({
        status: "error",
        activeFileId: item.driveFileId,
        message: "Không thể phát tệp âm thanh này.",
      });
    }
  }, [status.playing, duration, currentTime, player, item.driveFileId, setPlayerState]);

  const handleSeekRelative = useCallback(
    (deltaSeconds: number) => {
      if (duration <= 0) {
        return;
      }
      const next = Math.min(Math.max(currentTime + deltaSeconds, 0), duration);
      void player.seekTo(next);
    },
    [currentTime, duration, player],
  );

  const handleBarLayout = useCallback((event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  }, []);

  const handleSeekTap = useCallback(
    (locationX: number) => {
      if (barWidth <= 0 || duration <= 0) {
        return;
      }
      const ratio = Math.min(Math.max(locationX / barWidth, 0), 1);
      void player.seekTo(ratio * duration);
    },
    [barWidth, duration, player],
  );

  return (
    <View className="flex-1 items-center justify-center px-6">
      {/* Artwork Card */}
      <View className="mb-8 h-48 w-48 items-center justify-center rounded-3xl border border-emerald-500/30 bg-emerald-950/60">
        <Text className="text-4xl font-bold tracking-widest text-emerald-300">
          AUD
        </Text>
        <Text className="mt-2 text-xs font-medium text-emerald-200/80">
          {status.playing ? "Đang phát..." : status.isLoaded ? "Tạm dừng" : "Đang tải..."}
        </Text>
      </View>

      {/* Track Metadata */}
      <Text
        numberOfLines={2}
        className="text-center text-lg font-bold text-slate-50"
      >
        {item.name}
      </Text>
      <Text className="mt-1.5 text-center text-xs text-slate-400">
        {formatBytes(item.sizeBytes)} • {formatMemoryDate(item.createdTime)} • {item.uploadedBy}
      </Text>

      {/* Progress Bar */}
      <View className="mt-8 w-full max-w-md">
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel="Thanh tua thời gian phát nhạc"
          onLayout={handleBarLayout}
          onPress={(event) => handleSeekTap(event.nativeEvent.locationX)}
          className="justify-center py-3"
        >
          <View className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <View
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${Math.round(progressRatio * 1000) / 10}%` }}
            />
          </View>
        </Pressable>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-medium text-slate-300">
            {formatDurationSeconds(currentTime)}
          </Text>
          <Text className="text-xs font-medium text-slate-400">
            {formatDurationSeconds(duration)}
          </Text>
        </View>
      </View>

      {/* Transport Controls */}
      <View className="mt-8 flex-row items-center justify-center gap-3">
        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          disabled={!hasPrev}
          onPress={onPrev}
          className="h-10 rounded-full border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-slate-100">Trước</Text>
        </Button>

        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          disabled={duration <= 0}
          onPress={() => handleSeekRelative(-SKIP_SECONDS)}
          className="h-10 rounded-full border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-slate-200">-10s</Text>
        </Button>

        <Button
          accessibilityRole="button"
          onPress={handleTogglePlay}
          className="h-14 w-24 rounded-full bg-emerald-500 active:bg-emerald-600"
        >
          {!status.isLoaded || status.isBuffering ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-sm font-bold text-slate-950">
              {status.playing ? "Tạm dừng" : "Phát"}
            </Text>
          )}
        </Button>

        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          disabled={duration <= 0}
          onPress={() => handleSeekRelative(SKIP_SECONDS)}
          className="h-10 rounded-full border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-slate-200">+10s</Text>
        </Button>

        <Button
          accessibilityRole="button"
          variant="outline"
          size="sm"
          disabled={!hasNext}
          onPress={onNext}
          className="h-10 rounded-full border-slate-700 bg-slate-900 px-3"
        >
          <Text className="text-xs font-semibold text-slate-100">Sau</Text>
        </Button>
      </View>

      <Text className="mt-6 text-center text-[11px] text-slate-500">
        Âm thanh sẽ tự dừng khi chuyển bài hoặc đóng trình phát.
      </Text>
    </View>
  );
};
