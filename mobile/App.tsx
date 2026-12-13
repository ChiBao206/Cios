import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Image, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { UpdateProvider, useAppUpdate } from './src/components/UpdateChecker';
import { fetchGoogleSessionByToken, preloadCatalogData } from './src/services/api';
import HomeScreen from './src/screens/HomeScreen';
import ProjectsScreen from './src/screens/ProjectsScreen';
import ContactScreen from './src/screens/ContactScreen';
import CartScreen from './src/screens/CartScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AdminScreen from './src/screens/AdminScreen';
import ChatScreen from './src/screens/ChatScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import { getLabels } from './src/i18n/translations';
import type { RootStackParamList, RootTabParamList } from './src/navigation/types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  const { totalCartItems, prefs } = useApp();
  const { availableUpdate } = useAppUpdate();
  const labels = getLabels(prefs.language);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#0284c7',
        tabBarInactiveTintColor: '#64748b',
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          height: 62,
          paddingBottom: 7,
          paddingTop: 5,
          paddingHorizontal: 2,
          backgroundColor: '#ffffff',
          borderTopColor: '#e0f2fe',
        },
        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
        tabBarLabel: ({ color, children }) => (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={{ fontSize: 10, fontWeight: '700', color }}
          >
            {children}
          </Text>
        ),
        tabBarBadgeStyle: {
          fontSize: 10,
          minWidth: 16,
          height: 16,
          lineHeight: 15,
        },
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'ProjectsTab') iconName = focused ? 'construct' : 'construct-outline';
          else if (route.name === 'ContactTab') iconName = focused ? 'headset' : 'headset-outline';
          else if (route.name === 'CartTab') iconName = focused ? 'cart' : 'cart-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person' : 'person-outline';
          else if (route.name === 'SettingsTab') iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={20} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: labels.tabs.home }} />
      <Tab.Screen name="ProjectsTab" component={ProjectsScreen} options={{ title: labels.tabs.projects }} />
      <Tab.Screen name="ContactTab" component={ContactScreen} options={{ title: labels.tabs.contact }} />
      <Tab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: labels.tabs.cart,
          tabBarBadge: totalCartItems > 0 ? (totalCartItems > 99 ? '99+' : totalCartItems) : undefined,
        }}
      />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: labels.tabs.profile }} />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: labels.tabs.settings,
          tabBarBadge: availableUpdate ? '!' : undefined,
        }}
      />
    </Tab.Navigator>
  );
}

function LaunchSplash({ onDone }: { onDone: () => void }) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 7,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => onDone());
    }, 900);

    return () => clearTimeout(timer);
  }, [opacity, scale, onDone]);

  const handleSkip = () => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 220,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => onDone());
  };

  return (
    <Animated.View style={[splashStyles.overlay, { opacity }]}>
      <StatusBar style="light" />
      <View style={splashStyles.topRow}>
        <TouchableOpacity onPress={handleSkip} style={splashStyles.skipBtn}>
          <Text style={splashStyles.skipText}>Bỏ qua</Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={[splashStyles.center, { transform: [{ scale }] }]}>
        <View style={splashStyles.logoWrap}>
          <Image source={require('./assets/icon.png')} style={splashStyles.logo} resizeMode="cover" />
        </View>
        <Text style={splashStyles.title}>CIOs CAMERA</Text>
        <Text style={splashStyles.sub}>IMPOSSIBLE IS NOTHING</Text>
        <View style={splashStyles.badgeHighlight}>
          <Text style={splashStyles.badgeHighlightText}>CAMERA AI 4K • CHÍNH HÃNG 100%</Text>
        </View>
        <View style={splashStyles.badgeSub}>
          <Text style={splashStyles.badgeSubText}>Bảo hành 24 tháng • Lắp đặt hỏa tốc 2H</Text>
        </View>
      </Animated.View>

      <Text style={splashStyles.footer}>Đang khởi động ứng dụng...</Text>
    </Animated.View>
  );
}

function WebGoogleCallbackHandler() {
  const { signIn, isHydrated } = useApp();
  const handledRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || !isHydrated || handledRef.current) return;
    if (typeof window === 'undefined' || !window.location?.search) return;

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const googleError = params.get('google_error');
    if (!token && !googleError) return;

    handledRef.current = true;
    window.history.replaceState({}, '', window.location.pathname || '/');

    if (googleError) {
      Alert.alert(
        'Đăng nhập Google',
        googleError === 'cancelled'
          ? 'Bạn đã hủy đăng nhập bằng Google.'
          : 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.'
      );
      return;
    }

    if (token) {
      fetchGoogleSessionByToken(token)
        .then(async (user) => {
          await signIn(user);
          Alert.alert('Đăng nhập thành công', `Chào mừng ${user.username}!`);
        })
        .catch(() => {
          Alert.alert('Đăng nhập Google', 'Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ.');
        });
    }
  }, [isHydrated, signIn]);

  return null;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    preloadCatalogData();
  }, []);

  return (
    <SafeAreaProvider>
      <AppProvider>
        <WebGoogleCallbackHandler />
        <UpdateProvider>
          <View style={{ flex: 1 }}>
            <NavigationContainer>
              <StatusBar style="dark" />
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="MainTabs" component={MainTabs} />
                <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
                <Stack.Screen name="Notifications" component={NotificationsScreen} />
                <Stack.Screen name="Settings" component={SettingsScreen} />
                <Stack.Screen name="Admin" component={AdminScreen} />
                <Stack.Screen name="Chat" component={ChatScreen} />
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
              </Stack.Navigator>
            </NavigationContainer>
            {showSplash && <LaunchSplash onDone={() => setShowSplash(false)} />}
          </View>
        </UpdateProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const splashStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    backgroundColor: '#0c4a6e',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 54,
    paddingBottom: 42,
    paddingHorizontal: 24,
  },
  topRow: { width: '100%', alignItems: 'flex-end' },
  skipBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  skipText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  center: { alignItems: 'center', width: '100%', maxWidth: 340 },
  logoWrap: {
    width: 132,
    height: 132,
    borderRadius: 30,
    padding: 5,
    backgroundColor: '#38bdf8',
    marginBottom: 20,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
  logo: { width: '100%', height: '100%', borderRadius: 25 },
  title: { fontSize: 28, fontWeight: '900', color: '#ffffff', letterSpacing: 1.2, marginBottom: 4 },
  sub: { fontSize: 12.5, fontWeight: '700', color: '#bae6fd', letterSpacing: 1.4, marginBottom: 20 },
  badgeHighlight: {
    width: '100%',
    backgroundColor: '#fbbf24',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeHighlightText: { color: '#0f172a', fontSize: 13, fontWeight: '800' },
  badgeSub: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(186,230,253,0.35)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  badgeSubText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  footer: { color: '#e0f2fe', fontSize: 12, fontWeight: '600' },
});
