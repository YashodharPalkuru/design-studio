// Root: loads Monodot fonts (static instances; React Native can't use variable fonts reliably),
// keeps the splash screen up until they load (no unstyled flash), and picks the theme.
import { useEffect, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// Per-weight imports: importing the package root would bundle every weight (~6 MB of fonts).
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono/400Regular';
import { MonodotProvider, tokenSets } from '@studio/monodot-react-native';
import { Dashboard } from './src/components/Dashboard';

SplashScreen.preventAutoHideAsync();

// Font names that Monodot components ask for, mapped to the names useFonts registers.
const fonts = { display: 'SpaceGrotesk_600SemiBold', sans: 'Inter_400Regular', sansMedium: 'Inter_500Medium', mono: 'SpaceMono_400Regular' };

export type ThemePreference = 'system' | 'dark' | 'light';

export default function App() {
  const [loaded, error] = useFonts({ SpaceGrotesk_600SemiBold, Inter_400Regular, Inter_500Medium, SpaceMono_400Regular });
  const system = useColorScheme();
  // Not persisted: add expo-secure-store or AsyncStorage if the choice should survive restarts.
  const [preference, setPreference] = useState<ThemePreference>('system');
  const mode = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;

  const bg = tokenSets[mode].color.bg as string;
  return (
    <SafeAreaProvider>
      <MonodotProvider mode={mode} locale="en-IN" fonts={fonts}>
        <View style={{ flex: 1, backgroundColor: bg }}>
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
            <Dashboard appTitle="__APP_TITLE__" mode={mode} onToggleTheme={() => setPreference(mode === 'dark' ? 'light' : 'dark')} />
          </SafeAreaView>
        </View>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      </MonodotProvider>
    </SafeAreaProvider>
  );
}
