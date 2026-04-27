import { 
  View, 
  Text, 
  TouchableOpacity, 
  TextInput,
  ScrollView
} from 'react-native';
import { 
  Search, 
  Filter, 
  ChevronRight,
  Receipt,
  Download,
  Calendar,
  Utensils,
  Wallet,
  Plane,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

const transactions = [
  { 
    id: 1, 
    label: 'The Ritz-Carlton Dining', 
    cat: 'Lifestyle', 
    date: '24 Oct 2023', 
    amount: -1240.00, 
    status: 'Pending',
    icon: Utensils,
    color: 'bg-orange-50 text-orange-600 border-orange-100'
  },
  { 
    id: 2, 
    label: 'Dividend Payout - TSLA', 
    cat: 'Investment', 
    date: '22 Oct 2023', 
    amount: 8420.50, 
    status: 'Cleared',
    icon: Wallet,
    color: 'bg-blue-50 text-blue-600 border-blue-100'
  },
  { 
    id: 3, 
    label: 'NetJets Private Aviation', 
    cat: 'Travel', 
    date: '19 Oct 2023', 
    amount: -45000.00, 
    status: 'Cleared',
    icon: Plane,
    color: 'bg-purple-50 text-purple-600 border-purple-100'
  },
  { 
    id: 4, 
    label: 'Lloyd\'s Asset Protection', 
    cat: 'Insurance', 
    date: '15 Oct 2023', 
    amount: -2850.00, 
    status: 'Cleared',
    icon: ShieldCheck,
    color: 'bg-emerald-50 text-emerald-600 border-emerald-100'
  },
];

export default function Ledger() {
  return (
    <View className="space-y-8">
      {/* Header Section */}
      <View className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <View>
          <Text className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Transaction Management</Text>
          <Text className="text-4xl font-extrabold tracking-tight text-on-surface">Ledger</Text>
        </View>
        
        <View className="glass-card p-5 rounded-3xl shadow-executive border border-white/40 flex flex-row items-center gap-4">
          <View className="w-12 h-12 rounded-2xl bg-primary-container/30 flex items-center justify-center text-primary">
            <Wallet size={24} color="#465e90" />
          </View>
          <View>
            <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Available Liquidity</Text>
            <Text className="text-xl font-bold tracking-tight text-on-surface">$2,482,901.42</Text>
          </View>
        </View>
      </View>

      <View className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-on-surface">
        {/* Recent Activity List */}
        <View className="lg:col-span-8 space-y-6">
          <View className="bg-white rounded-3xl shadow-executive border border-white/50 overflow-hidden">
            <View className="px-8 py-6 border-b border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <Text className="text-xl font-bold tracking-tight text-on-surface">Recent Activity</Text>
              <View className="flex flex-row bg-surface-container p-1 rounded-xl">
                {['All', 'Debit', 'Credit'].map((filter) => (
                  <TouchableOpacity 
                    key={filter}
                    className={cn(
                      "px-4 py-1.5 rounded-lg transition-all",
                      filter === 'All' ? "bg-white shadow-sm" : ""
                    )}
                  >
                    <Text className={cn(
                      "text-[10px] font-bold uppercase tracking-widest",
                      filter === 'All' ? "text-on-surface" : "text-on-surface-variant"
                    )}>
                      {filter}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="divide-y divide-surface-container">
              {transactions.map((tx) => {
                const Icon = tx.icon;
                const isPositive = tx.amount > 0;
                return (
                  <TouchableOpacity key={tx.id} className="px-8 py-5 flex flex-row items-center justify-between group hover:bg-surface-container-low transition-colors">
                    <View className="flex flex-row items-center gap-5">
                      <View className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-transform", tx.color)}>
                        <Icon size={24} />
                      </View>
                      <View>
                        <Text className="font-bold text-on-surface tracking-tight leading-tight">{tx.label}</Text>
                        <Text className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mt-0.5">
                          {tx.cat} • {tx.date}
                        </Text>
                      </View>
                    </View>
                    <View className="text-right">
                      <Text className={cn(
                        "font-bold tracking-tight text-lg",
                        isPositive ? "text-primary" : "text-on-surface"
                      )}>
                        {isPositive ? '+' : ''}{tx.amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                      </Text>
                      <View className="flex flex-row items-center justify-end gap-1.5 mt-0.5">
                        <Text className={cn(
                          "text-[10px] font-bold uppercase tracking-widest",
                          tx.status === 'Pending' ? "text-orange-500" : "text-primary"
                        )}>
                          {tx.status}
                        </Text>
                        {tx.status === 'Pending' ? (
                          <View className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                        ) : (
                          <CheckCircle2 size={12} color="#465e90" />
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity className="w-full py-5 bg-surface-container-low flex flex-row items-center justify-center gap-2 hover:bg-surface-container transition-colors">
              <Text className="text-primary text-xs font-bold uppercase tracking-widest">View Full History</Text>
              <ChevronRight size={16} color="#465e90" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Entry Form */}
        <View className="lg:col-span-4">
          <View className="bg-white rounded-3xl p-8 shadow-executive border border-white/50 relative overflow-hidden text-on-surface">
            <View className="absolute -top-12 -right-12 w-32 h-32 bg-primary-container/20 rounded-full blur-3xl pointer-events-none" />
            
            <View className="relative">
              <Text className="text-xl font-bold tracking-tight mb-8 text-on-surface">Log New Entry</Text>
              <View className="space-y-6">
                <View className="space-y-2 text-on-surface">
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest px-1">Amount</Text>
                  <View className="relative">
                    <Text className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-on-surface">$</Text>
                    <TextInput 
                      placeholder="0.00" 
                      className="w-full pl-8 pr-4 py-4 bg-surface rounded-2xl border-2 border-transparent text-2xl font-bold tracking-tight text-on-surface"
                      placeholderTextColor="#44474f"
                    />
                  </View>
                </View>

                <View className="space-y-2">
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest px-1">Category</Text>
                  <View className="w-full px-4 py-4 bg-surface rounded-2xl border-2 border-transparent">
                     <Text className="text-sm font-semibold text-on-surface">Investment</Text>
                  </View>
                </View>

                <View className="space-y-2 relative">
                  <Text className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest px-1 text-on-surface">Date</Text>
                  <View className="w-full px-4 py-4 bg-surface rounded-2xl border-2 border-transparent flex flex-row items-center justify-between">
                     <Text className="text-sm font-semibold text-on-surface-variant">mm/dd/yyyy</Text>
                     <Calendar size={16} color="#44474f" />
                  </View>
                </View>

                <View className="pt-4">
                  <TouchableOpacity className="w-full py-5 bg-primary rounded-2xl shadow-lg shadow-primary/20 active:scale-95 transition-all">
                    <Text className="text-white text-center font-bold text-lg tracking-tight">Record Transaction</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
