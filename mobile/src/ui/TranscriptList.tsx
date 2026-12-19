import { Ionicons } from '@expo/vector-icons';
import { FlatList, Text, View } from 'react-native';

import type { Cue } from '@/src/core/types';
import { cueWordTokens } from '@/src/core/srs';
import { normalizeWord, vocabularyKey } from '@/src/core/vocabulary';
import { tr } from '@/src/core/i18n';
import { LoadTimeoutNotice } from '@/src/ui/LoadTimeoutNotice';
import { PopIcon } from '@/src/ui/PopIcon';
import { CueFade, CueTranslationSkeleton, TranscriptSkeleton } from '@/src/ui/playerChrome';
import { formatTime, sentenceFavoriteId } from '@/src/ui/playerHelpers';
import { Pressable } from '@/src/ui/playerRuntime';
import { styles } from '@/src/ui/playerStyles';

type TranscriptListProps = Record<string, any>;

export function TranscriptList(props: TranscriptListProps) {
  const {
    cues,
    activeIndex,
    activeCueIndexRef,
    visibleCueRange,
    transcriptTranslationStyle,
    transcriptTranslationLineHeight,
    settings,
    cueSourceLinesRef,
    sentenceFavorites,
    videoId,
    activeCueRef,
    cueRowRefsRef,
    cueHeightsRef,
    cueHeightStatsRef,
    seekFromTranscript,
    playing,
    showOriginal,
    transcriptOriginalStyle,
    originalFont,
    handleWordLongPress,
    vocabularyWordSet,
    toggleCueFavorite,
    activeKaraokeStates,
    theme,
    translationPlaceholder,
    skeletonColor,
    showTranslation,
    translationFont,
    scrollRef,
    getTranscriptItemLayout,
    fontSize,
    subtitleMode,
    transcriptOffsetRef,
    transcriptBounceClampRef,
    pendingScrollRef,
    followingTranscriptRef,
    setFollowingTranscript,
    maybeResumeTranscriptFollow,
    transcriptContentHeightRef,
    transcriptInitializedRef,
    scrollTranscriptToActive,
    transcriptViewportRef,
    onTranscriptViewableItemsChanged,
    transcriptViewabilityConfig,
    captionLoading,
    captionIssue,
    retryCaptions,
    followingTranscript,
    activeCue,
    resumeTranscriptFollow,
    tokenColorForKaraoke,
    TRANSCRIPT_CONTENT_PADDING_TOP,
  } = props;
  function renderTranscriptOriginalTokens(cue: Cue, cueIndex: number) {
    const tokens = cueWordTokens(cue);
    const active = cueIndex === activeIndex;
    const states =
      active &&
      settings.karaokeHighlight &&
      activeKaraokeStates.length === tokens.length
        ? activeKaraokeStates
        : [];
    const hasTimed = states.length > 0;
    return tokens.map((token: any, index: number) => {
      if (!token.isWord) {
        return (
          <Text key={`cue-token-${index}`}>{token.text}</Text>
        );
      }
      const normalized = normalizeWord(token.text);
      const inVocabulary =
        settings.vocabularyHighlight &&
        Boolean(normalized) &&
        vocabularyWordSet.has(vocabularyKey(normalized));
      const state = hasTimed ? states[index] : undefined;
      return (
        <Text
          key={`cue-token-${index}`}
          suppressHighlighting
          onLongPress={(event) => {
            event?.stopPropagation?.();
            void handleWordLongPress(cue, cueIndex, token.text);
          }}
          style={{
            ...(hasTimed ? { color: tokenColorForKaraoke(state) } : null),
            ...(state === 'current'
              ? {
                  color: theme.colors.primary,
                  backgroundColor: theme.colors.primarySoft,
                  borderRadius: 3,
                }
              : null),
            ...(inVocabulary
              ? {
                  color: theme.colors.warning,
                  fontWeight: '800' as const,
                  textDecorationLine: 'underline' as const,
                }
              : null),
          }}
        >
          {token.text}
        </Text>
      );
    });
  }

  function renderTranscriptCue(cue: Cue, index: number) {
    const active = index === activeIndex;
    const past = index < activeIndex;
    if (active) activeCueIndexRef.current = index;
    const visible =
      index >= visibleCueRange.first && index <= visibleCueRange.last;
    const translationFontSize = transcriptTranslationStyle.fontSize;
    const chineseTarget = settings.targetLang.startsWith('zh');
    // Chinese packs more meaning per line than the English source, so one
    // translated line covers a one-line source and two lines cover longer ones.
    // Reserving that space up front keeps the row height identical when the
    // translation arrives, which is what stops the list from jumping.
    const measuredSourceLines = cueSourceLinesRef.current.get(index);
    const sourceLines =
      measuredSourceLines ??
      Math.min(3, Math.max(1, Math.ceil(cue.text.length / 36)));
    const translationReserveLines = chineseTarget
      ? sourceLines >= 2
        ? 2
        : 1
      : 1;
    const saved = active
      ? sentenceFavorites.some(
          (fav: any) => fav.id === sentenceFavoriteId(videoId, cue.start)
        )
      : false;
    return (
      <View
        ref={(node: any) => {
          if (active) activeCueRef.current = node;
          if (node) {
            cueRowRefsRef.current.set(index, node);
          } else {
            cueRowRefsRef.current.delete(index);
            if (active) activeCueRef.current = null;
          }
        }}
        style={{ marginBottom: 1 }}
        onLayout={(event) => {
          const height = event.nativeEvent.layout.height;
          if (height <= 0) return;
          const heights = cueHeightsRef.current;
          const stats = cueHeightStatsRef.current;
          const previous = heights.get(index);
          if (previous === undefined) {
            stats.count += 1;
            stats.sum += height;
          } else if (Math.abs(previous - height) > 0.5) {
            stats.sum += height - previous;
          } else {
            return;
          }
          heights.set(index, height);
        }}
      >
        <Pressable
          onPress={() => seekFromTranscript(cue, index)}
          feedback="ripple"
          radius={0}
          style={styles.cue}
          accessibilityLabel={tr("跳到 {time}", { time: formatTime(cue.start) })}
        >
          <View style={styles.cueHeader}>
            {active ? (
              <>
                <Text style={[styles.cueTime, { color: theme.colors.textSecondary }]}>
                  {formatTime(cue.start)}
                </Text>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    toggleCueFavorite(cue);
                  }}
                  hitSlop={8}
                  accessibilityLabel={saved ? tr("取消收藏这句") : tr("收藏这句")}
                  style={styles.cueHeart}
                >
                  <PopIcon
                    active={saved}
                    iconOn="heart"
                    iconOff="heart-outline"
                    size={19}
                    colorOn={theme.colors.primary}
                    colorOff={theme.colors.textSecondary}
                  />
                </Pressable>
              </>
            ) : null}
          </View>
          <CueFade
            active={active}
            paused={!playing}
            visible={visible}
            past={past}
          >
            {showOriginal ? (
              <Text
                onTextLayout={(event) => {
                  cueSourceLinesRef.current.set(
                    index,
                    Math.max(1, event.nativeEvent.lines.length)
                  );
                }}
                style={[
                  styles.cueOriginal,
                  {
                    color: active
                      ? activeKaraokeStates.length > 0
                        ? theme.colors.text
                        : theme.colors.primary
                      : theme.colors.text,
                    fontSize: transcriptOriginalStyle.fontSize,
                    lineHeight: transcriptOriginalStyle.lineHeight,
                    fontFamily: originalFont,
                    fontWeight: transcriptOriginalStyle.fontWeight,
                  },
                ]}
              >
                {renderTranscriptOriginalTokens(cue, index)}
              </Text>
            ) : null}
            {showTranslation && (cue.translation || translationPlaceholder) ? (
              <View
                style={{
                  marginTop: showOriginal ? 10 : 0,
                  minHeight: chineseTarget
                    ? transcriptTranslationLineHeight * translationReserveLines
                    : undefined,
                }}
              >
                {cue.translation ? (
                  <Text
                    style={[
                      styles.cueTranslation,
                      {
                        color: theme.colors.textSecondary,
                        fontSize: translationFontSize,
                        lineHeight: transcriptTranslationStyle.lineHeight,
                        fontFamily: translationFont,
                        fontWeight: transcriptTranslationStyle.fontWeight,
                      },
                      active && {
                        color: showOriginal
                          ? theme.colors.text
                          : theme.colors.primary,
                      },
                    ]}
                  >
                    {cue.translation}
                  </Text>
                ) : (
                  <CueTranslationSkeleton
                    text={cue.text}
                    color={skeletonColor}
                    height={translationFontSize}
                    lineHeight={transcriptTranslationLineHeight}
                    lines={chineseTarget ? translationReserveLines : 1}
                    marginTop={0}
                    opacity={active ? 1 : past ? 0.85 : 0.7}
                  />
                )}
              </View>
            ) : null}
          </CueFade>
        </Pressable>
      </View>
    );
  };

  const transcript = (
    <View style={styles.transcriptWrap}>
      <FlatList
        ref={scrollRef}
        style={{ flex: 1 }}
        data={cues}
        keyExtractor={(cue, index) => `${cue.start}-${index}`}
        renderItem={({ item, index }) => renderTranscriptCue(item, index)}
        // Keep the viewable range out of extraData: it is derived from this
        // list itself, so feeding it back made VirtualizedList reset its
        // viewability cache on every callback and loop during font changes.
        extraData={`${activeIndex}|${playing}|${fontSize}|${subtitleMode}|${settings.subtitle.originalWeight}|${settings.subtitle.translationWeight}|${settings.targetLang}`}
        getItemLayout={getTranscriptItemLayout}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={40}
        windowSize={5}
        removeClippedSubviews={false}
        contentContainerStyle={{
          paddingTop: TRANSCRIPT_CONTENT_PADDING_TOP,
          paddingBottom: 240,
          flexGrow: cues.length === 0 ? 1 : 0,
        }}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        bounces={false}
        overScrollMode="never"
        onScroll={(event) => {
          const contentOffset = event.nativeEvent.contentOffset.y;
          transcriptOffsetRef.current = Math.max(0, contentOffset);
          if (contentOffset < -0.5 && !transcriptBounceClampRef.current) {
            transcriptBounceClampRef.current = true;
            scrollRef.current?.scrollToOffset({ offset: 0, animated: false });
            setTimeout(() => {
              transcriptBounceClampRef.current = false;
            }, 120);
          }
        }}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          pendingScrollRef.current = null;
          followingTranscriptRef.current = false;
          setFollowingTranscript(false);
        }}
        onMomentumScrollEnd={() => {
          maybeResumeTranscriptFollow();
        }}
        onContentSizeChange={(_, height) => {
          transcriptContentHeightRef.current = height;
          if (!followingTranscriptRef.current || transcriptInitializedRef.current) return;
          requestAnimationFrame(() => scrollTranscriptToActive(false));
        }}
        onLayout={(event) => {
          transcriptViewportRef.current = event.nativeEvent.layout.height;
          if (!followingTranscriptRef.current) return;
          requestAnimationFrame(() => scrollTranscriptToActive(false));
        }}
        onViewableItemsChanged={onTranscriptViewableItemsChanged}
        viewabilityConfig={transcriptViewabilityConfig}
        ListEmptyComponent={
          captionLoading && !captionIssue ? (
            <TranscriptSkeleton
              originalHeight={transcriptOriginalStyle.fontSize}
              translationHeight={transcriptTranslationStyle.fontSize}
              color={skeletonColor}
            />
          ) : undefined
        }
      />
      {captionIssue ? (
        <View style={styles.captionIssueOverlay} pointerEvents="box-none">
          <LoadTimeoutNotice
            variant="inline"
            title={captionIssue.title}
            message={captionIssue.message}
            onRetry={retryCaptions}
          />
        </View>
      ) : null}
      {!followingTranscript && activeCue ? (
        <Pressable
          onPress={resumeTranscriptFollow}
          style={[
            styles.followCurrentButton,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
          accessibilityLabel={tr("回到当前播放句")}
        >
          <Ionicons name="locate-outline" size={15} color={theme.colors.primary} />
          <Text style={[styles.followCurrentText, { color: theme.colors.primary }]}>
            {tr("回到当前")}</Text>
        </Pressable>
      ) : null}
    </View>
  );

  return transcript;
}