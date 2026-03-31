import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';

export function useLoadFonts() {
  const [fontsLoaded, fontError] = useFonts({
    'Poppins-Regular': require('@expo-google-fonts/poppins/Poppins_400Regular.ttf'),
    'Poppins-Medium': require('@expo-google-fonts/poppins/Poppins_500Medium.ttf'),
    'Poppins-SemiBold': require('@expo-google-fonts/poppins/Poppins_600SemiBold.ttf'),
    'Poppins-Bold': require('@expo-google-fonts/poppins/Poppins_700Bold.ttf'),
    'Urbanist-Regular': require('@expo-google-fonts/urbanist/Urbanist_400Regular.ttf'),
    'Urbanist-Medium': require('@expo-google-fonts/urbanist/Urbanist_500Medium.ttf'),
    'Urbanist-SemiBold': require('@expo-google-fonts/urbanist/Urbanist_600SemiBold.ttf'),
    'Urbanist-Bold': require('@expo-google-fonts/urbanist/Urbanist_700Bold.ttf'),
  });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
      setIsReady(true);
    }
  }, [fontsLoaded, fontError]);

  return { isReady, fontsLoaded, fontError };
}
