import { Platform, useWindowDimensions } from 'react-native';

export const CONTENT_MAX_WIDTH = 720;

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const isCompact = width < 380;
  const isTablet = width >= 768;
  const isDesktop = Platform.OS === 'web' && width >= 900;

  return {
    width,
    height,
    isCompact,
    isTablet,
    isDesktop,
    contentMaxWidth: CONTENT_MAX_WIDTH,
    horizontalPadding: isCompact ? 12 : isTablet ? 24 : 16,
    sectionGap: isCompact ? 16 : 24,
    titleSize: isCompact ? 24 : isTablet ? 32 : 28,
    bodySize: isCompact ? 14 : 16,
    fabBottom: isCompact ? 20 : 28,
  };
};
