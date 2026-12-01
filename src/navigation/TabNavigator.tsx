import React from 'react';
import { Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import BudgetsScreen from '../screens/BudgetsScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { TabParamList } from './types';
import { FONT_SIZE, RADIUS, useColors } from '../constants/theme';

const Tab = createBottomTabNavigator<TabParamList>();

const tabIcon = (symbol: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    const c = useColors();
    return (
      <View
        style={{
          width: 38,
          height: 30,
          borderRadius: RADIUS.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? c.primarySoft : 'transparent',
        }}>
        <Text style={{ fontSize: FONT_SIZE.subtitle }}>{symbol}</Text>
      </View>
    );
  };

export default function TabNavigator() {
  const c = useColors();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginBottom: 4 },
        tabBarItemStyle: { paddingTop: 6 },
        tabBarStyle: {
          paddingBottom: 6,
          paddingTop: 4,
          backgroundColor: c.card,
          borderTopColor: c.border,
          borderTopWidth: 1,
          elevation: 10,
          shadowColor: c.shadow,
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
        },
      }}>
      <Tab.Screen
        name="Ozet"
        component={DashboardScreen}
        options={{ title: 'Özet', tabBarIcon: tabIcon('\u{1F3E0}') }}
      />
      <Tab.Screen
        name="Islemler"
        component={TransactionsScreen}
        options={{ title: 'İşlemler', tabBarIcon: tabIcon('\u{1F4CB}') }}
      />
      <Tab.Screen
        name="Butce"
        component={BudgetsScreen}
        options={{ title: 'Bütçe', tabBarIcon: tabIcon('\u{1F3AF}') }}
      />
      <Tab.Screen
        name="Grafik"
        component={StatsScreen}
        options={{ title: 'Grafik', tabBarIcon: tabIcon('\u{1F4CA}') }}
      />
      <Tab.Screen
        name="Ayarlar"
        component={SettingsScreen}
        options={{ title: 'Ayarlar', tabBarIcon: tabIcon('\u{2699}') }}
      />
    </Tab.Navigator>
  );
}
