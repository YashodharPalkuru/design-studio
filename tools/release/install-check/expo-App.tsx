import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import { MonodotProvider, ToastProvider, useToast, Text, Button, Card, Toggle, AmountInput, PhoneInput, Calendar, Sparkline, Alert, useMonodot } from '@studio/monodot-react-native';

function Screen() {
  const toast = useToast();
  const { c } = useMonodot();
  const [on, setOn] = useState(false);
  const [amt, setAmt] = useState('');
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text variant="display-m">₹1,24,500</Text>
      <Alert title="Installed from the registry">Expo + React Native</Alert>
      <Card label="Balance" value="₹45 L" />
      <Sparkline data={[1, 3, 2, 5, 4]} label="Trend" />
      <Toggle label="Alerts" value={on} onChange={setOn} />
      <AmountInput label="Amount" value={amt} onChange={setAmt} />
      <PhoneInput label="Mobile" optional />
      <Calendar today="2026-12-10" />
      <Button variant="primary" onPress={() => toast('Saved')}>Save</Button>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

export default function App() {
  const [loaded] = useFonts({ 'SpaceGrotesk-SemiBold': SpaceGrotesk_600SemiBold, 'Inter-Regular': Inter_400Regular, 'Inter-Medium': Inter_500Medium, 'SpaceMono-Regular': SpaceMono_400Regular });
  if (!loaded) return null;
  return <MonodotProvider mode="dark" fonts={{ display: 'SpaceGrotesk-SemiBold' }}><ToastProvider><Screen /></ToastProvider></MonodotProvider>;
}
