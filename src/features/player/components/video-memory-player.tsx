import { Button } from "@components/button";
import { VideoView, useVideoPlayer } from "expo-video";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { usePlayerStore } from "../store";

interface VideoMemoryPlayerProps {
  driveFileId: string;
  uri: string;
  onRetry?: () => void;
}

export const VideoMemoryPlayer = ({
  driveFileId,
  uri,
  onRetry,
}: VideoMemoryPlayerProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const registerStopCallback = usePlayerStore((s) => s.registerStopCallback);
  const unregisterStopCallback = usePlayerStore((s) => s.unregisterStopCallback);
  const setPlayerState = usePlayerStore((s) => s.setState);

  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.play();
  });

  useEffect(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setPlayerState({ status: "loading", activeFileId: driveFileId });

    const stopPlayback = () => {
      try {
        player.pause();
      } catch {
        // Player may already be released on unmount
      }
    };

    registerStopCallback(driveFileId, stopPlayback);

    const statusSub = player.addListener("statusChange", (payload) => {
      if (payload.status === "loading") {
        setIsLoading(true);
        setErrorMessage(null);
        setPlayerState({ status: "loading", activeFileId: driveFileId });
      } else if (payload.status === "readyToPlay") {
        setIsLoading(false);
        setErrorMessage(null);
        setPlayerState({
          status: player.playing ? "playing" : "paused",
          activeFileId: driveFileId,
          positionMillis: Math.floor(player.currentTime * 1000),
          durationMillis: Math.floor(player.duration * 1000),
        });
      } else if (payload.status === "error") {
        const message =
          payload.error?.message || "Không thể phát video này. Vui lòng thử lại.";
        setIsLoading(false);
        setErrorMessage(message);
        setPlayerState({
          status: "error",
          activeFileId: driveFileId,
          message,
        });
      }
    });

    const playingSub = player.addListener("playingChange", (payload) => {
      setPlayerState({
        status: payload.isPlaying ? "playing" : "paused",
        activeFileId: driveFileId,
        positionMillis: Math.floor(player.currentTime * 1000),
        durationMillis: Math.floor(player.duration * 1000),
      });
    });

    return () => {
      statusSub.remove();
      playingSub.remove();
      stopPlayback();
      unregisterStopCallback(driveFileId);
      setPlayerState({ status: "idle" });
    };
  }, [driveFileId, player, registerStopCallback, unregisterStopCallback, setPlayerState]);

  if (errorMessage) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-6">
        <Text className="text-center text-sm font-semibold text-red-400">
          Không phát được video
        </Text>
        <Text className="text-center text-xs leading-5 text-slate-300">
          {errorMessage}
        </Text>
        {onRetry ? (
          <Button
            accessibilityRole="button"
            onPress={onRetry}
            className="mt-1 h-10 rounded-xl bg-blue-600 px-5 active:bg-blue-700"
          >
            <Text className="text-xs font-semibold text-white">Thử lại</Text>
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="contain"
        nativeControls
        allowsFullscreen
      />
      {isLoading ? (
        <View pointerEvents="none" style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#60a5fa" />
          <Text className="mt-2 text-xs text-slate-300">Đang chuẩn bị phát video...</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#020617",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(2, 6, 23, 0.55)",
  },
});
