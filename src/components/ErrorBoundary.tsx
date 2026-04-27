import { Component, ErrorInfo, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  children: ReactNode;
  /** Optional custom fallback. Defaults to the built-in CrashScreen. */
  fallback?: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

/**
 * Top-level error boundary.
 *
 * Catches any unhandled render/effect errors in the component tree and shows
 * a readable crash screen instead of a blank white screen. Users can tap
 * "Try again" to reset the boundary without restarting the app.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // In production you would forward to a crash reporter (e.g. Sentry) here.
    if (__DEV__) {
      console.error("[ErrorBoundary] Unhandled render error:", error, info.componentStack);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.emoji}>⚠️</Text>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.message}>
              {this.state.error?.message ?? "An unexpected error occurred."}
            </Text>
            <Pressable
              onPress={this.handleReset}
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            >
              <Text style={styles.buttonLabel}>Try again</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#F7F9FF"
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 14,
    shadowColor: "#465E90",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6
  },
  emoji: {
    fontSize: 40
  },
  title: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 20,
    fontWeight: "800",
    color: "#1A2340",
    textAlign: "center"
  },
  message: {
    fontFamily: "IBMPlexSans_400Regular",
    fontSize: 14,
    lineHeight: 21,
    color: "#6B7A99",
    textAlign: "center"
  },
  button: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: "#465E90"
  },
  buttonPressed: {
    opacity: 0.75
  },
  buttonLabel: {
    fontFamily: "IBMPlexSans_700Bold",
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF"
  }
});
