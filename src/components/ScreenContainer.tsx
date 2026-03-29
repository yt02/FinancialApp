import { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

type Props = PropsWithChildren<{
  padded?: boolean;
}>;

export function ScreenContainer({ children, padded = true }: Props) {
  return (
    <ScrollView
      contentContainerStyle={[styles.content, padded && styles.padded]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inner}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 48
  },
  padded: {
    paddingTop: 8
  },
  inner: {
    gap: 16
  }
});
