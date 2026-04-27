/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, SafeAreaView } from 'react-native';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  LineChart as ChartIcon, 
  Target, 
  Bell, 
  User,
  Sparkles,
  X
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import Dashboard from './components/Dashboard';
import Ledger from './components/Ledger';
import Analytics from './components/Analytics';
import Goals from './components/Goals';

type Tab = 'dashboard' | 'ledger' | 'analytics' | 'goals';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [showToast, setShowToast] = useState(true);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ledger', label: 'Ledger', icon: ReceiptText },
    { id: 'analytics', label: 'Analytics', icon: ChartIcon },
    { id: 'goals', label: 'Goals', icon: Target },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f7f9ff' }}>
      <View className="flex-1 bg-surface">
        {/* Top Header */}
        <View className="fixed top-0 z-50 w-full h-16 glass-card shadow-executive flex flex-row items-center justify-between px-6">
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm flex-shrink-0">
              <Image 
                source={{ uri: "https://img.freepik.com/free-photo/portrait-successful-businessman-wearing-suit_23-2148762584.jpg" }} 
                className="w-full h-full"
              />
            </View>
            <Text className="text-lg font-extrabold tracking-tight text-on-surface font-sans hidden sm:flex">
              WealthConcierge
            </Text>
          </View>

          {/* Desktop Nav */}
          <View className="hidden md:flex flex-row items-center gap-8">
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id as Tab)}
                className="relative py-2"
              >
                <Text className={cn(
                  "font-sans text-sm font-bold tracking-tight transition-all duration-300",
                  activeTab === tab.id ? "text-primary" : "text-on-surface-variant hover:text-primary/70"
                )}>
                  {tab.label}
                </Text>
                {activeTab === tab.id && (
                  <motion.div 
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"
                  />
                )}
              </TouchableOpacity>
            ))}
          </View>

          <View className="flex flex-row items-center gap-4">
            <TouchableOpacity className="p-2 rounded-full hover:bg-surface-container relative">
              <Bell size={20} color="#44474f" />
              <View className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full border-2 border-white" />
            </TouchableOpacity>
            <TouchableOpacity className="md:hidden p-2 rounded-full hover:bg-surface-container">
              <User size={20} color="#44474f" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Content */}
        <ScrollView 
          className="flex-1"
          contentContainerStyle={{ paddingTop: 96, paddingBottom: 120, paddingHorizontal: 24, maxWidth: 1280, marginLeft: 'auto', marginRight: 'auto', width: '100%' }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'dashboard' && <Dashboard />}
              {activeTab === 'ledger' && <Ledger />}
              {activeTab === 'analytics' && <Analytics />}
              {activeTab === 'goals' && <Goals />}
            </motion.div>
          </AnimatePresence>
        </ScrollView>

        {/* Concierge Insight Toast */}
        {showToast && (
          <View className="fixed bottom-24 md:bottom-10 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-xl z-40">
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="glass-card shadow-concierge rounded-3xl p-5 flex flex-row items-center gap-5 border border-primary-container/30"
            >
              <View className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <Sparkles size={24} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-sans leading-relaxed text-on-surface">
                  {activeTab === 'dashboard' && "Portfolio monitoring active. No urgent tasks found."}
                  {activeTab === 'ledger' && "System reconciled 14 new entries from Chase Private."}
                  {activeTab === 'analytics' && "You have $14,200 in underperforming liquid cash."}
                  {activeTab === 'goals' && "Liquidity increased by 14%. Reallocate to Education Trust?"}
                </Text>
              </View>
              <View className="flex flex-row items-center gap-3">
                <TouchableOpacity>
                  <Text className="text-primary font-bold text-xs uppercase tracking-widest px-3 py-2">View</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowToast(false)}>
                  <X size={16} color="#44474f" />
                </TouchableOpacity>
              </View>
            </motion.div>
          </View>
        )}

        {/* Bottom Nav (Mobile) */}
        <View className="md:hidden fixed bottom-0 left-0 w-full z-50 glass-card border-t border-outline-variant/30 px-4 pb-6 pt-3 flex flex-row justify-around items-center rounded-t-[2rem] shadow-concierge">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id as Tab)}
                className="flex flex-col items-center justify-center gap-1 active:scale-95"
              >
                <Icon size={24} color={isActive ? "#465e90" : "#44474f"} />
                <Text className={cn(
                  "text-[10px] font-bold uppercase tracking-widest",
                  isActive ? "text-primary" : "text-on-surface-variant"
                )}>
                  {tab.label}
                </Text>
                {isActive && (
                  <motion.div 
                    layoutId="activeTabDot"
                    className="absolute -bottom-1 w-1.5 h-1.5 bg-primary rounded-full"
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

