import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import BudgetsScreen from '../screens/BudgetsScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { TabParamList } from './types';
import { FONT_SIZE } from '../constants/theme';

const Tab = createBottomTabNavigator<TabParamList>();

const tabIcon = (symbol: string) => () => (
  <Text style={{ fontSize: FONT_SIZE.subtitle }}>{symbol}</Text>
);

export default function TabNavigator() {
  return (
    <Tab.Navigator>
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
