import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { children: ReactNode };
type State = { hasError: boolean };

class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the details available to the native development console.
    console.error(
      'Tripare AI screen failed to render',
      error,
      info.componentStack,
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>This screen ran into a problem.</Text>
          <Text style={styles.copy}>Try loading the app again.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => this.setState({ hasError: false })}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#F6F5F0',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#22251F',
    textAlign: 'center',
  },
  copy: { fontSize: 14, color: '#77796F', marginTop: 8 },
  button: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 20,
    backgroundColor: '#55745B',
  },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
});

export default AppErrorBoundary;
