import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './src/navigation/types';
import AppErrorBoundary from './src/components/AppErrorBoundary';
import BreedExplorerScreen from './src/screens/BreedExplorerScreen';
import BreedDetailsScreen from './src/screens/BreedDetailsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function App() {
  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="BreedExplorer"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen
              name="BreedExplorer"
              component={BreedExplorerScreen}
            />
            <Stack.Screen name="BreedDetails" component={BreedDetailsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}

export default App;
