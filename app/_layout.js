import 'react-native-gesture-handler';
import { LogBox } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

LogBox.ignoreLogs(['SafeAreaView has been deprecated']);

export default function RootLayout() {
  return (
    <SafeAreaProvider>
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#070c1a',
          },
          headerTintColor: '#e2ecff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: '#070c1a',
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'ListenCraft',
          }}
        />
        <Stack.Screen
          name="builder/[id]"
          options={{
            title: 'Test Builder',
          }}
        />
      </Stack>
    </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
