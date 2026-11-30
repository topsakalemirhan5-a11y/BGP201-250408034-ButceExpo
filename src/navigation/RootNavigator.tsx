/* eslint-disable react/display-name */
import React from 'react';
import { Text, StatusBar } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import BudgetsScreen from '../screens/BudgetsScreen';
import StatsScreen from '../screens/StatsScreen';
import RatesScreen from '../screens/RatesScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useColors, useIsDark, FONT_SIZE } from '../constants/theme';

const Tab = createBottomTabNavigator();

const icon = (symbol: string) => () => <Text style={{ fontSize: FONT_SIZE.subtitle }}>{symbol}</Text>;

export default function RootNavigator() {
  const isDark = useIsDark();
  const c = useColors();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: c.bg,
      card: c.card,
      text: c.text,
      border: c.border,
      primary: c.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <Tab.Navigator>
        <Tab.Screen name="Özet" component={DashboardScreen} options={{ tabBarIcon: icon('\u{1F3E0}') }} />
        <Tab.Screen name="İşlemler" component={TransactionsScreen} options={{ tabBarIcon: icon('\u{1F4CB}') }} />
        <Tab.Screen name="Bütçe" component={BudgetsScreen} options={{ tabBarIcon: icon('\u{1F3AF}') }} />
        <Tab.Screen name="Grafik" component={StatsScreen} options={{ tabBarIcon: icon('\u{1F4CA}') }} />
        <Tab.Screen name="Kurlar" component={RatesScreen} options={{ tabBarIcon: icon('\u{1F4B1}') }} />
        <Tab.Screen name="Ayarlar" component={SettingsScreen} options={{ tabBarIcon: icon('\u{2699}') }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}