import { LayoutAnimation, Platform, UIManager } from "react-native";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * A bouncy, tactile spring animation for layout changes.
 * More playful and interesting than the default easeInEaseOut.
 */
export const bouncySpring = {
  duration: 450,
  create: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.scaleXY,
    springDamping: 0.55
  },
  update: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.55
  },
  delete: {
    type: LayoutAnimation.Types.spring,
    property: LayoutAnimation.Properties.scaleXY,
    springDamping: 0.55
  }
};

/**
 * Triggers a layout animation for the next frame using the bouncy spring config.
 */
export function triggerBouncyLayout() {
  LayoutAnimation.configureNext(bouncySpring);
}
