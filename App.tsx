import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { BudgetProvider } from './src/context/BudgetContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <BudgetProvider>
            <AppNavigator />
          </BudgetProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
