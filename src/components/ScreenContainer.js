import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive, CONTENT_MAX_WIDTH } from '../utils/responsive';

export function ScreenContainer({
  children,
  scroll = false,
  style,
  contentStyle,
  edges = ['top', 'bottom'],
}) {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, width } = useResponsive();

  const paddingTop = edges.includes('top') ? insets.top : 0;
  const paddingBottom = edges.includes('bottom') ? insets.bottom : 0;

  const containerStyle = [
    styles.root,
    {
      paddingTop,
      paddingBottom,
      paddingLeft: Math.max(horizontalPadding, insets.left),
      paddingRight: Math.max(horizontalPadding, insets.right),
    },
    style,
  ];

  const innerStyle = [
    styles.inner,
    {
      maxWidth: CONTENT_MAX_WIDTH,
      width: Math.min(width, CONTENT_MAX_WIDTH),
    },
    contentStyle,
  ];

  if (scroll) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={containerStyle}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={innerStyle}>{children}</View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.flex, containerStyle]}>
      <View style={innerStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
  },
  inner: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
  },
});
