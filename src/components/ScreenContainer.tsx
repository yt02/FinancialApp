import { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { theme } from "../theme";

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
    paddingBottom: 128
  },
  padded: {
    paddingTop: 4
  },
  inner: {
    width: "100%",
    maxWidth: 1220,
    alignSelf: "center",
    gap: 20
  }
});
