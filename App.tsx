import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { BudgetProvider } from './src/context/BudgetContext';
import { ThemeProvider } from './src/context/ThemeContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <BudgetProvider>
          <RootNavigator />
        </BudgetProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}