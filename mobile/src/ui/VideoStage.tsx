import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { WebViewMessageEvent } from 'react-native-webview';

import { tr } from '@/src/core/i18n';
import { LoadTimeoutNotice } from '@/src/ui/LoadTimeoutNotice';
import { PlayPauseIcon } from '@/src/ui/playerChrome';
import type { LoadIssueCopy } from '@/src/ui/playerHelpers';
import { AnyWebView, Pressable, WATCH_ORIGIN_WHITELIST, WATCH_UA } from '@/src/ui/playerRuntime';
import { styles } from '@/src/ui/playerStyles';
import { useAppTheme } from '@/src/ui/theme';

type VideoStageProps = {
  videoId: string;
  landscape: boolean;
  hideVideo: boolean;
  windowSize: { width: number; height: number };
  setVideoStageSize: React.Dispatch<React.SetStateAction<{ width: number; height: number }>>;
  nativeVideo: boolean;
  webRef: React.RefObject<any>;
  webUrl: string;
  injectedJavaScript: string;
  handleMessage: (event: WebViewMessageEvent) => void;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onError: () => void;
  onShouldStartLoadWithRequest: (request: any) => boolean;
  videoTappable: boolean;
  videoStageSize: { width: number; height: number };
  handleVideoStageTap: (event: any, width: number, height: number) => void;
  gestureEnabled: boolean;
  onGestureSeek: (side: 'left' | 'right') => void;
  onGestureRateHoldStart: () => void;
  onGestureRateHoldEnd: () => void;
  videoLoading: boolean;
  posterFailed: boolean;
  setPosterFailed: (failed: boolean) => void;
  controlsVisible: boolean;
  showVideoBuffering: boolean;
  togglePlay: () => void;
  playing: boolean;
  qualityChipLabel: string;
  openQualitySheet: () => void;
  handleFullscreen: () => void;
  videoProblem: string;
  retry: () => void;
  videoIssue: LoadIssueCopy | null;
  blindMode: boolean;
  adShowing: boolean;
  videoLoadIssue: unknown;
};

export function VideoStage({
  videoId,
  landscape,
  hideVideo,
  windowSize,
  setVideoStageSize,
  nativeVideo,
  webRef,
  webUrl,
  injectedJavaScript,
  handleMessage,
  onLoadStart,
  onLoadEnd,
  onError,
  onShouldStartLoadWithRequest,
  videoTappable,
  videoStageSize,
  handleVideoStageTap,
  gestureEnabled,
  onGestureSeek,
  onGestureRateHoldStart,
  onGestureRateHoldEnd,
  videoLoading,
  posterFailed,
  setPosterFailed,
  controlsVisible,
  showVideoBuffering,
  togglePlay,
  playing,
  qualityChipLabel,
  openQualitySheet,
  handleFullscreen,
  videoProblem,
  retry,
  videoIssue,
  blindMode,
  adShowing,
  videoLoadIssue,
}: VideoStageProps) {
  const theme = useAppTheme();
  const gestureLongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureLongActiveRef = useRef(false);
  const gestureStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const gestureLastTapRef = useRef<{ at: number; side: 'left' | 'right' | 'center' }>({
    at: 0,
    side: 'center',
  });
  const gestureHoldEndRef = useRef(onGestureRateHoldEnd);
  gestureHoldEndRef.current = onGestureRateHoldEnd;

  const clearGestureLong = () => {
    if (gestureLongTimerRef.current) {
      clearTimeout(gestureLongTimerRef.current);
      gestureLongTimerRef.current = null;
    }
  };
  const clearGestureTap = () => {
    if (gestureTapTimerRef.current) {
      clearTimeout(gestureTapTimerRef.current);
      gestureTapTimerRef.current = null;
    }
  };
  useEffect(() => {
    return () => {
      if (gestureLongTimerRef.current) clearTimeout(gestureLongTimerRef.current);
      if (gestureTapTimerRef.current) clearTimeout(gestureTapTimerRef.current);
      if (gestureLongActiveRef.current) {
        gestureLongActiveRef.current = false;
        gestureHoldEndRef.current();
      }
    };
  }, []);

  const handleGestureGrant = (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    gestureStartRef.current = {
      x: Number(locationX ?? 0),
      y: Number(locationY ?? 0),
      width: videoStageSize.width || windowSize.width,
      height: videoStageSize.height || Math.round(windowSize.width * 9 / 16),
    };
    gestureLongActiveRef.current = false;
    if (!gestureEnabled || !playing) return;
    clearGestureLong();
    gestureLongTimerRef.current = setTimeout(() => {
      gestureLongTimerRef.current = null;
      if (gestureLongActiveRef.current) return;
      gestureLongActiveRef.current = true;
      onGestureRateHoldStart();
    }, 460);
  };

  const handleGestureMove = (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    const dx = Math.abs(Number(locationX ?? 0) - gestureStartRef.current.x);
    const dy = Math.abs(Number(locationY ?? 0) - gestureStartRef.current.y);
    if (dx > 12 || dy > 12) clearGestureLong();
  };

  const handleGestureEnd = (event: any) => {
    clearGestureLong();
    if (gestureLongActiveRef.current) {
      gestureLongActiveRef.current = false;
      onGestureRateHoldEnd();
      return;
    }
    const start = gestureStartRef.current;
    const width = start.width || windowSize.width;
    const endX = Number(event?.nativeEvent?.locationX ?? start.x);
    const side: 'left' | 'right' | 'center' =
      endX < width / 3 ? 'left' : endX > (width * 2) / 3 ? 'right' : 'center';
    const now = Date.now();
    const last = gestureLastTapRef.current;
    if (
      gestureEnabled &&
      side !== 'center' &&
      now - last.at < 320 &&
      last.side === side
    ) {
      gestureLastTapRef.current = { at: 0, side: 'center' };
      onGestureSeek(side);
      return;
    }
    gestureLastTapRef.current = { at: now, side };
    const tapEvent = {
      nativeEvent: { locationX: start.x, locationY: start.y },
    };
    if (!gestureEnabled || side === 'center') {
      handleVideoStageTap(tapEvent, videoStageSize.width, videoStageSize.height);
      return;
    }
    clearGestureTap();
    gestureTapTimerRef.current = setTimeout(() => {
      gestureTapTimerRef.current = null;
      handleVideoStageTap(tapEvent, videoStageSize.width, videoStageSize.height);
    }, 260);
  };

  const handleGestureCancel = () => {
    clearGestureLong();
    clearGestureTap();
    if (gestureLongActiveRef.current) {
      gestureLongActiveRef.current = false;
      onGestureRateHoldEnd();
    }
  };

  return (
    <View
      key="video-stage"
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setVideoStageSize((current) =>
          current.width === width && current.height === height
            ? current
            : { width, height }
        );
      }}
      style={
        landscape
          ? styles.landscapeVideo
          : hideVideo
            ? styles.videoFrameHidden
            : [styles.videoFrame, { aspectRatio: 16 / 9 }]
      }
    >
      {nativeVideo ? (
          <AnyWebView
            key="watch"
            ref={webRef}
            source={{ uri: webUrl }}
            style={
              hideVideo && !landscape
                ? [
                    styles.hiddenWebview,
                    {
                      width: windowSize.width,
                      height: Math.round(windowSize.width * 9 / 16),
                    },
                  ]
                : styles.webview
            }
            originWhitelist={WATCH_ORIGIN_WHITELIST}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            allowsFullscreenVideo={false}
          setSupportMultipleWindows={false}
          cacheEnabled
          javaScriptCanOpenWindowsAutomatically={false}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          userAgent={WATCH_UA}
          injectedJavaScript={injectedJavaScript}
          injectedJavaScriptForMainFrameOnly
          onMessage={handleMessage}
          onLoadStart={onLoadStart}
          onLoadEnd={onLoadEnd}
          onError={onError}
          onOpenWindow={() => {
            // Ads frequently call window.open() for their landing page.
            // Keep all navigation inside the watch WebView.
          }}
          onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        />
      ) : (
        <View style={styles.webVideoFallback}>
          <View style={styles.webVideoFallbackIcon}>
            <Ionicons name="videocam-off-outline" size={25} color="#D8CFEA" />
          </View>
          <Text style={styles.webVideoFallbackTitle}>{tr("网页预览不支持 YouTube 视频")}</Text>
          <Text style={styles.webVideoFallbackText}>{tr("请在 Kissly 手机 App 内播放")}</Text>
        </View>
      )}
      {!landscape && videoTappable ? (
        <View
          style={[StyleSheet.absoluteFill, { zIndex: 2 }]}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={handleGestureGrant}
          onResponderMove={handleGestureMove}
          onResponderRelease={handleGestureEnd}
          onResponderTerminate={handleGestureCancel}
          onResponderTerminationRequest={() => false}
        />
      ) : null}
      {videoLoading && !hideVideo && nativeVideo ? (
        <View style={styles.videoLoading} pointerEvents="none">
          {!posterFailed ? (
            <View style={styles.videoLoadingPoster}>
              <Image
                source={{ uri: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` }}
                style={styles.videoLoadingPosterImage}
                resizeMode="cover"
                fadeDuration={160}
                onError={() => setPosterFailed(true)}
              />
            </View>
          ) : null}
          <View style={styles.videoLoadingScrim} />
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : null}
      {!landscape && videoTappable && (controlsVisible || showVideoBuffering) ? (
        <Pressable
          style={styles.centerPlay}
          tone="onColor"
          onPress={togglePlay}
          accessibilityRole="button"
          accessibilityLabel={showVideoBuffering ? tr("正在缓冲") : playing ? tr("暂停") : tr("播放")}
        >
          {showVideoBuffering ? (
            <ActivityIndicator size="large" color="#FFFFFF" />
          ) : (
            <PlayPauseIcon playing={playing} size={34} />
          )}
        </Pressable>
      ) : null}
      {!landscape && !hideVideo && !blindMode && !adShowing && nativeVideo ? (
        <Pressable
          onPress={openQualitySheet}
          hitSlop={8}
          style={({ pressed }) => [styles.qualityChip, pressed && { opacity: 0.75 }]}
          accessibilityRole="button"
          accessibilityLabel={tr("画质 {quality}", { quality: qualityChipLabel })}
        >
          <Text style={styles.qualityChipText}>{qualityChipLabel.toUpperCase()}</Text>
        </Pressable>
      ) : null}
      {!landscape &&
      !hideVideo &&
      !blindMode &&
      !adShowing &&
      !videoProblem &&
      !videoLoadIssue &&
      nativeVideo &&
      controlsVisible ? (
        <Pressable
          onPress={handleFullscreen}
          hitSlop={10}
          style={styles.videoFullscreen}
          tone="onColor"
        >
          <Ionicons name="resize-outline" size={20} color="#FFFFFF" />
        </Pressable>
      ) : null}
      {videoProblem && !hideVideo && nativeVideo ? (
        <View style={styles.problemOverlay}>
          <Ionicons name="alert-circle-outline" size={30} color="#FCA5A5" />
          <Text style={styles.problemTitle}>{tr("YouTube 未能播放这个视频")}</Text>
          <Text style={styles.problemText}>{videoProblem}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable style={styles.problemButton} tone="onColor" onPress={retry}>
              <Text style={styles.problemButtonText}>{tr("重试")}</Text>
            </Pressable>
            <Pressable
              style={[styles.problemButton, styles.problemButtonGhost]}
              tone="onColor"
              onPress={() => router.push('/youtube-account' as any)}
            >
              <Text style={styles.problemButtonText}>{tr("登录 YouTube")}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {videoIssue && !hideVideo && nativeVideo ? (
        <LoadTimeoutNotice
          variant="video"
          icon={videoIssue.icon}
          title={videoIssue.title}
          message={videoIssue.message}
          onRetry={retry}
        />
      ) : null}
    </View>
  );
}
