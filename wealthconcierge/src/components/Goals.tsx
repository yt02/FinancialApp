import { 
  View, 
  Text, 
  TouchableOpacity 
} from 'react-native';
import { 
  TrendingUp, 
  Target, 
  Wallet, 
  Bolt, 
  ArrowRight, 
  CheckCircle2, 
  Car, 
  GraduationCap, 
  Plus, 
  Umbrella,
  ChevronRight
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

export default function Goals() {
  return (
    <View className="space-y-8 pb-10">
      {/* Header Section */}
      <View className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <View>
          <Text className="text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Financial Overview</Text>
          <Text className="text-4xl font-extrabold tracking-tight text-on-surface">Target Growth</Text>
        </View>
        
        <View className="glass-card p-6 rounded-[2rem] shadow-executive border border-white/60 flex flex-row items-center gap-10">
          <View>
            <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.25em] mb-2 font-sans">Current saving rate</Text>
            <View className="flex-row items-baseline gap-2">
              <Text className="text-4xl font-bold tracking-tight text-primary">28.4%</Text>
              <TrendingUp size={20} color="#465e90" fillOpacity={0.1} />
            </View>
          </View>
          <View className="w-px h-12 bg-outline-variant/30 hidden sm:flex" />
          <View>
            <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.25em] mb-2 font-sans text-right sm:text-left">Projected Savings (EOY)</Text>
            <Text className="text-3xl font-bold tracking-tight text-on-surface">$142,500</Text>
          </View>
        </View>
      </View>

      <View className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Mediterranean Villa Goal */}
        <View className="lg:col-span-8 glass-card rounded-[3rem] p-10 border border-white shadow-executive relative overflow-hidden group">
          <View className="absolute -top-20 -right-20 w-80 h-80 bg-primary-container/20 rounded-full blur-3xl pointer-events-none" />
          
          <View className="relative z-10">
            <View className="flex flex-col sm:flex-row justify-between items-start mb-12 gap-6">
              <View className="flex flex-row items-center gap-5">
                <View className="w-16 h-16 rounded-[1.5rem] bg-primary flex items-center justify-center shadow-xl shadow-primary/20 transition-transform group-hover:scale-110">
                  <Umbrella size={32} color="#ffffff" />
                </View>
                <View>
                  <Text className="text-2xl font-bold tracking-tight text-on-surface mb-1">Mediterranean Villa Fund</Text>
                  <Text className="text-sm font-sans font-medium text-on-surface-variant tracking-tight">Target Date: June 2026</Text>
                </View>
              </View>
              <View className="text-left sm:text-right">
                <Text className="text-3xl font-bold tracking-tighter text-on-surface">$450,000</Text>
                <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.2em] mt-1">OF $1.2M TARGET</Text>
              </View>
            </View>

            {/* Progress Section */}
            <View className="space-y-4 mb-12">
              <View className="flex flex-row justify-between">
                <Text className="text-[10px] font-bold uppercase tracking-[0.15em] text-primary">37.5% ACHIEVED</Text>
                <Text className="text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant/70">750,000 REMAINING</Text>
              </View>
              <View className="h-4 w-full bg-surface-container-highest rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '37.5%' }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                  className="h-full bg-primary rounded-full shadow-[0_0_15px_rgba(70,94,144,0.3)] relative"
                >
                   <View className="absolute top-0 right-0 h-full w-4 bg-white/20" style={{ transform: [{ skewX: '-20deg' }] }} />
                </motion.div>
              </View>
            </View>

            {/* Detail Grid */}
            <View className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-outline-variant/20">
              <View className="space-y-1">
                <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.2em]">Monthly DEP.</Text>
                <Text className="text-lg font-bold text-on-surface tracking-tight">$12,500</Text>
              </View>
              <View className="space-y-1">
                <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.2em]">Est. Growth</Text>
                <Text className="text-lg font-bold text-on-surface tracking-tight">5.2% APY</Text>
              </View>
              <View className="space-y-1">
                <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-[0.2em]">On Track</Text>
                <View className="flex flex-row items-center gap-2">
                  <CheckCircle2 size={20} color="#465e90" />
                  <Text className="text-lg font-bold tracking-tight text-primary">Yes</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Efficiency Column */}
        <View className="lg:col-span-4 flex flex-col gap-8">
          <View className="glass-card rounded-[3rem] p-8 border border-white shadow-executive flex-1">
            <Text className="text-xl font-bold tracking-tight text-on-surface mb-8">Efficiency</Text>
            <View className="space-y-8">
              <TouchableOpacity className="flex-row items-center justify-between group">
                <View className="flex flex-row items-center gap-4">
                  <View className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary transition-all">
                    <Wallet size={24} color="#465e90" />
                  </View>
                  <View>
                    <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest mb-0.5">Tax-Advantaged</Text>
                    <Text className="font-bold tracking-tight text-on-surface">82% Optimized</Text>
                  </View>
                </View>
                <ChevronRight size={20} color="#747780" />
              </TouchableOpacity>

              <TouchableOpacity className="flex-row items-center justify-between group">
                <View className="flex flex-row items-center gap-4">
                  <View className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary transition-all">
                    <Bolt size={24} color="#465e90" />
                  </View>
                  <View>
                    <Text className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest mb-0.5">Auto-Investment</Text>
                    <Text className="font-bold tracking-tight text-primary uppercase">Active</Text>
                  </View>
                </View>
                <ChevronRight size={20} color="#747780" />
              </TouchableOpacity>
            </View>

            <View className="mt-10 p-5 rounded-2xl bg-primary/5 border border-primary/10 relative overflow-hidden group">
              <Text className="text-[10px] font-extrabold text-primary uppercase tracking-[0.2em] mb-2 font-sans">Concierge Insight</Text>
              <Text className="text-sm font-sans leading-relaxed text-on-primary-container">
                Increasing your monthly deposit by <Text className="font-bold">$1,200</Text> would reach your goal 4 months earlier.
              </Text>
            </View>
          </View>
        </View>

        {/* Secondary Goals Grid */}
        <View className="col-span-12 grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
          <TouchableOpacity className="bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50 group active:scale-[0.99] transition-all">
            <View className="flex flex-row justify-between items-start mb-5">
              <View className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface group-hover:bg-primary-container/20 group-hover:text-primary transition-colors">
                <Car size={24} color="#161c23" />
              </View>
              <Text className="text-[11px] font-extrabold px-3 py-1 bg-surface-container-highest rounded-lg text-on-surface-variant">84%</Text>
            </View>
            <Text className="text-xl font-bold tracking-tight text-on-surface mb-1">Classic GT Portfolio</Text>
            <Text className="text-sm font-medium text-on-surface-variant mb-8 tracking-tight">$168,000 / $200,000</Text>
            <View className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
              <View className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: '84%' }} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity className="bg-white rounded-[2.5rem] p-8 shadow-executive border border-white/50 group active:scale-[0.99] transition-all">
            <View className="flex flex-row justify-between items-start mb-5">
              <View className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface group-hover:bg-primary-container/20 group-hover:text-primary transition-colors">
                <GraduationCap size={24} color="#161c23" />
              </View>
              <Text className="text-[11px] font-extrabold px-3 py-1 bg-surface-container-highest rounded-lg text-on-surface-variant">12%</Text>
            </View>
            <Text className="text-xl font-bold tracking-tight text-on-surface mb-1">Education Trust</Text>
            <Text className="text-sm font-medium text-on-surface-variant mb-8 tracking-tight">$60,000 / $500,000</Text>
            <View className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
              <View className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: '12%' }} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity className="rounded-[2.5rem] border-2 border-dashed border-primary-container hover:bg-primary-container/5 hover:border-primary transition-all flex flex-col items-center justify-center gap-3 py-10 group outline-none">
            <View className="w-14 h-14 rounded-full bg-primary-container/30 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-sm">
              <Plus size={28} color="#465e90" />
            </View>
            <Text className="text-lg font-bold text-primary tracking-tight">Define New Goal</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
