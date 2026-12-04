import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { hasSeenOnboarding } from '../src/lib/api';
import { colors } from '../src/theme/colors';

export default function IndexGate() {
  const { initializing, isAuthenticated } = useAuth();
  const [checkedOnboarding, setCheckedOnboarding] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    let active = true;
    hasSeenOnboarding().then((val) => {
      if (active) {
        setSeen(val);
        setCheckedOnboarding(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (initializing || !checkedOnboarding) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  if (!seen && !isAuthenticated) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: '#141A16',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
