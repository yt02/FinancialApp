import { 
  View, 
  Text, 
  TouchableOpacity 
} from 'react-native';
import { 
  TrendingUp, 
  Download, 
  ChevronDown, 
  Receipt, 
  PieChart as PieChartIcon, 
  ShieldCheck, 
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { cn } from '@/src/lib/utils';
import { motion } from 'motion/react';

const growthData = [
  { name: 'Jan', val: 2400000, benchmark: 2350000 },
  { name: 'Mar', val: 2480000, benchmark: 2380000 },
  { name: 'May', val: 2550000, benchmark: 2420000 },
  { name: 'Jul', val: 2620000, benchmark: 2480000 },
  { name: 'Sep', val: 2750000, benchmark: 2550000 },
  { name: 'Nov', val: 2842590, benchmark: 2600000 },
];

const allocationData = [
  { name: 'Equities', value: 55.2, color: '#465e90' },
  { name: 'Fixed Income', value: 22.8, color: '#aec6ff' },
  { name: 'Liquid Cash', value: 12.0, color: '#e2e8f0' },
  { name: 'Alternative', value: 10.0, color: '#f1f5f9' },
];

export default function Analytics() {
  return (
    <View className="space-y-8 pb-10">
      {/* Analytics Header */}
      <View className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <View>
          <Text className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Performance Insights</Text>
          <Text className="text-4xl font-extrabold tracking-tight text-on-surface">Financial Health Overview</Text>
        </View>
        
        <View className="flex flex-row items-center gap-4">
          <View className="flex-row bg-surface-container-low p-1 rounded-2xl shadow-sm border border-outline-variant/20">
            {['Monthly', 'Quarterly', 'Yearly'].map((p) => (
              <TouchableOpacity 
                key={p}
                className={cn(
                  "px-5 py-2 rounded-xl transition-all",
                  p === 'Monthly' ? "bg-white shadow-executive" : ""
                )}
              >
                <Text className={cn(
                  "text-[10px] font-bold tracking-tight uppercase tracking-widest",
                  p === 'Monthly' ? "text-primary" : "text-on-surface-variant hover:text-primary"
                )}>
                  {p}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity className="bg-primary px-6 py-3 rounded-2xl shadow-lg shadow-primary/20 flex flex-row items-center gap-2.5 active:scale-95 transition-all">
            <Download size={16} color="#ffffff" />
            <Text className="text-white font-bold text-sm tracking-tight">Export PDF</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Trajectory Area Chart */}
        <View className="lg:col-span-8 bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50">
          <View className="flex flex-row justify-between items-start mb-10">
            <View>
              <Text className="text-2xl font-bold tracking-tight text-on-surface mb-1">Portfolio Growth</Text>
              <Text className="text-sm font-sans text-on-surface-variant tracking-tight font-medium">Net worth trajectory vs benchmark index</Text>
            </View>
            <View className="text-right">
              <Text className="text-2xl font-bold text-on-surface tracking-tight">+$124,500.00</Text>
              <View className="flex flex-row items-center justify-end gap-1 mt-0.5">
                <TrendingUp size={14} color="#10b981" />
                <Text className="text-[10px] font-bold tracking-tight text-emerald-600">12.4% vs Last Period</Text>
              </View>
            </View>
          </View>

          <View className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#aec6ff" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#aec6ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#f1f5f9" strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} 
                />
                <YAxis hide domain={['dataMin - 100000', 'dataMax + 100000']} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '20px', 
                    border: 'none', 
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                    padding: '16px'
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="val" 
                  stroke="#465e90" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorGrowth)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="benchmark" 
                  stroke="#cbd5e1" 
                  strokeWidth={2}
                  strokeDasharray="8 4"
                  fill="transparent" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </View>
        </View>

        {/* Asset Allocation Donut */}
        <View className="lg:col-span-4 bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50 flex flex-col">
          <Text className="text-2xl font-bold tracking-tight text-on-surface mb-8">Asset Allocation</Text>
          <View className="flex-1 flex flex-col justify-center items-center relative mb-10 min-h-[220px]">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={allocationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {allocationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <View className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <Text className="text-3xl font-extrabold tracking-tighter text-on-surface">78%</Text>
              <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.2em] mt-1">Invested</Text>
            </View>
          </View>

          <View className="space-y-4">
            {allocationData.map((item, i) => (
              <View key={i} className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3">
                  <View className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <Text className="text-sm font-semibold text-on-surface-variant tracking-tight">{item.name}</Text>
                </View>
                <Text className="text-sm font-bold text-on-surface tracking-tight">{item.value}%</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Metrics Row */}
        <View className="col-span-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <View className="bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50">
            <View className="flex flex-row items-center gap-4 mb-6">
              <View className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-primary">
                <Receipt size={24} color="#465e90" />
              </View>
              <View>
                <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-0.5">Monthly Spending</Text>
                <Text className="text-2xl font-bold tracking-tight text-on-surface">$12,450.00</Text>
              </View>
            </View>
            <View className="h-2 w-full bg-surface-container rounded-full overflow-hidden mb-3">
              <View className="h-full bg-primary rounded-full" style={{ width: '65%' }} />
            </View>
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest leading-none">65% of monthly budget utilized</Text>
          </View>

          <View className="bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50">
            <View className="flex flex-row items-center gap-4 mb-6">
              <View className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <TrendingUp size={24} color="#059669" />
              </View>
              <View>
                <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-0.5">Yield Performance</Text>
                <Text className="text-2xl font-bold tracking-tight text-on-surface">+8.2% APY</Text>
              </View>
            </View>
            <View className="flex flex-row items-end gap-1.5 h-10 mb-3">
              {[30, 50, 45, 80, 100].map((h, i) => (
                <View key={i} className={cn("flex-1 rounded-sm", i === 4 ? "bg-emerald-500" : "bg-emerald-100")} style={{ height: `${h}%` }} />
              ))}
            </View>
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest leading-none">Top 5% performer in tier</Text>
          </View>

          <View className="bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50">
            <View className="flex flex-row items-center gap-4 mb-6">
              <View className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-purple-600">
                <ShieldCheck size={24} color="#9333ea" />
              </View>
              <View>
                <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-0.5">Risk Profile</Text>
                <Text className="text-2xl font-bold tracking-tight text-on-surface">Moderate</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3 mb-3">
              <View className="h-2 flex-1 bg-surface-container rounded-full overflow-hidden">
                <View className="h-full bg-purple-600" style={{ width: '50%' }} />
              </View>
              <Text className="text-[10px] font-bold text-on-surface uppercase tracking-widest leading-none">Balanced</Text>
            </View>
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest leading-none">Diversification score: 92/100</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
