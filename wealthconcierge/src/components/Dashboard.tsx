import { View, Text, TouchableOpacity } from 'react-native';
import { 
  TrendingUp, 
  ArrowUpRight, 
  Wallet, 
  CreditCard, 
  Briefcase, 
  History,
  Plane,
  ShoppingBag,
  Building2,
  ArrowRight,
  Sparkles,
  Send,
  PieChart as PieChartIcon,
  Receipt
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

const cashFlowData = [
  { name: 'Jan', income: 45000, spending: 22000 },
  { name: 'Feb', income: 48000, spending: 24000 },
  { name: 'Mar', income: 42000, spending: 28000 },
  { name: 'Apr', income: 52000, spending: 21000 },
  { name: 'May', income: 47000, spending: 23000 },
  { name: 'Jun', income: 50000, spending: 19000 },
];

export default function Dashboard() {
  return (
    <View className="space-y-8 pb-10">
      {/* Hero Header */}
      <View className="flex flex-col gap-1">
        <Text className="text-on-surface-variant text-[10px] font-bold uppercase tracking-[0.2em]">Global Portfolio</Text>
        <Text className="text-4xl font-extrabold tracking-tight text-on-surface">$2,842,590.12</Text>
        <View className="flex-row items-center gap-2">
          <TrendingUp size={16} color="#10b981" />
          <Text className="text-sm font-bold text-emerald-600 tracking-tight">+12.4% from last quarter</Text>
        </View>
      </View>

      <View className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column */}
        <View className="lg:col-span-8 space-y-8">
          {/* Cash Flow Chart */}
          <View className="bg-white rounded-3xl p-8 shadow-executive border border-white/50">
            <View className="flex flex-col md:flex-row justify-between md:items-end mb-8 gap-4">
              <View>
                <Text className="text-2xl font-bold tracking-tight mb-1 text-on-surface">Spending vs Income</Text>
                <Text className="text-on-surface-variant text-sm font-sans tracking-tight">Monthly cash flow surgical analysis</Text>
              </View>
              <View className="flex flex-row gap-4">
                <View className="flex-row items-center gap-2">
                  <View className="w-3 h-3 rounded-full bg-primary-container" />
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Income</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <View className="w-3 h-3 rounded-full bg-primary" />
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Spending</Text>
                </View>
              </View>
            </View>
            
            <View className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }} 
                  />
                  <YAxis hide />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                      fontFamily: 'Manrope'
                    }}
                  />
                  <Bar dataKey="income" fill="#aec6ff" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="spending" fill="#465e90" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </View>
          </View>

          {/* Quick Stats Grid */}
          <View className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <View className="bg-white rounded-3xl p-8 shadow-executive border border-white/50 relative overflow-hidden h-48 flex flex-col justify-between">
              <View className="relative z-10">
                <Text className="text-on-surface-variant text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Savings Rate</Text>
                <Text className="text-3xl font-extrabold tracking-tight text-on-surface">34.2%</Text>
              </View>
              <View className="relative z-10 space-y-3">
                <View className="h-2 w-full bg-surface-container rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '34.2%' }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="h-full bg-primary rounded-full" 
                  />
                </View>
                <View className="flex flex-row justify-between items-center text-[10px] font-bold uppercase tracking-widest text-primary">
                  <Text className="text-[10px] font-bold text-primary">Current</Text>
                  <Text className="text-[10px] font-bold text-primary">Goal: 40%</Text>
                </View>
              </View>
              <Wallet size={128} color="#161c23" opacity={0.05} style={{ position: 'absolute', right: -16, bottom: -16, transform: [{ rotate: '-15deg' }] }} />
            </View>

            <View className="bg-white rounded-3xl p-8 shadow-executive border border-white/50 relative overflow-hidden h-48 flex flex-col justify-between">
              <View className="relative z-10">
                <Text className="text-on-surface-variant text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Asset Allocation</Text>
                <Text className="text-3xl font-extrabold tracking-tight text-primary">Diversified</Text>
              </View>
              <View className="relative z-10 flex flex-row gap-1.5 h-8">
                <View className="flex-1 bg-primary rounded-l-lg" />
                <View className="flex-1 bg-primary-container" />
                <View style={{ width: '16.6%' }} className="bg-surface-container-highest" />
                <View style={{ width: '8.3%' }} className="bg-surface-container rounded-r-lg" />
              </View>
              <PieChartIcon size={128} color="#465e90" opacity={0.05} style={{ position: 'absolute', right: -16, bottom: -16, transform: [{ rotate: '15deg' }] }} />
            </View>
          </View>
        </View>

        {/* Right Column */}
        <View className="lg:col-span-4 space-y-8">
          {/* AI Recommendation */}
          <View className="bg-primary/5 rounded-3xl p-8 border border-primary-container/30 relative overflow-hidden">
            <View className="flex flex-row items-center gap-3 mb-4">
              <Sparkles size={20} color="#465e90" />
              <Text className="font-bold text-lg text-primary tracking-tight">Concierge Insights</Text>
            </View>
            <Text className="text-sm font-sans leading-relaxed text-on-primary-container mb-6 italic">
              "Based on your current trajectory, Alexander, you can achieve your 'Lake Como Estate' goal 4 months earlier by optimizing your taxable bond yield."
            </Text>
            <TouchableOpacity className="w-full bg-primary py-4 rounded-2xl shadow-lg shadow-primary/20 active:scale-[0.98]">
              <Text className="text-white text-center font-bold text-sm tracking-tight">Optimize Portfolio</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View className="space-y-4">
            <Text className="text-on-surface-variant text-[10px] font-bold uppercase tracking-[0.2em] px-2">Quick Actions</Text>
            <View className="grid grid-cols-2 gap-4">
              {[
                { icon: Send, label: 'Transfer', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
                { icon: Receipt, label: 'Report', color: 'bg-blue-50 text-blue-600 border-blue-100' },
                { icon: Briefcase, label: 'Concierge', color: 'bg-purple-50 text-purple-600 border-purple-100' },
                { icon: Building2, label: 'Settings', color: 'bg-slate-50 text-slate-600 border-slate-100' },
              ].map((action, i) => (
                <TouchableOpacity 
                  key={i}
                  className="bg-white border border-outline-variant/30 rounded-2xl p-5 flex flex-col items-center justify-center gap-3 hover:bg-surface-container transition-all group"
                >
                  <View className={cn("p-3 rounded-full transition-all", action.color)}>
                    <action.icon size={20} />
                  </View>
                  <Text className="text-[10px] font-bold text-on-surface uppercase tracking-widest">{action.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Recent Activity */}
          <View className="bg-white rounded-3xl p-8 shadow-executive border border-white/50">
            <View className="flex-row items-center justify-between mb-6">
              <Text className="font-bold text-lg tracking-tight text-on-surface">Recent Activity</Text>
              <History size={16} color="#44474f" />
            </View>
            <View className="space-y-6">
              {[
                { icon: ShoppingBag, label: 'Bergdorf Goodman', cat: 'Luxury Retail', amount: '-$2,450.00', color: 'text-rose-600' },
                { icon: Plane, label: 'Emirates Airlines', cat: 'Travel', amount: '-$12,800.00', color: 'text-rose-600' },
                { icon: Building2, label: 'Dividend Credit', cat: 'Investment', amount: '+$4,120.50', color: 'text-emerald-600' },
              ].map((item, i) => (
                <TouchableOpacity key={i} className="flex-row items-center justify-between group">
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface-variant">
                      <item.icon size={20} />
                    </View>
                    <View>
                      <Text className="font-bold text-sm text-on-surface tracking-tight leading-tight">{item.label}</Text>
                      <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">{item.cat}</Text>
                    </View>
                  </View>
                  <Text className={cn("text-sm font-bold tracking-tight", item.color)}>{item.amount}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
