# FindIt KU (Expo + Supabase)
1. Supabase: run `supabase/schema.sql` in the SQL editor. Under Auth, turn off "Confirm email" for testing.
2. `cp .env.example .env` and fill in your URL and anon key.
3. Install and run:

    npm i expo
    npx expo install react react-native @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context expo-font expo-image-picker @expo/vector-icons @expo-google-fonts/instrument-sans @expo-google-fonts/alata @expo-google-fonts/spline-sans-mono
    npx expo start

Inset shadows need the New Architecture (the default in current Expo).
