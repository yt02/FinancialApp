import {
  Apple,
  Baby,
  Banknote,
  Beer,
  Bike,
  BookOpen,
  BriefcaseBusiness,
  Bus,
  Camera,
  Car,
  CarFront,
  CircleDollarSign,
  Coffee,
  CreditCard,
  Dumbbell,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  Heart,
  HeartPulse,
  Home,
  Laptop,
  Lightbulb,
  Music,
  Package,
  PawPrint,
  Pill,
  PiggyBank,
  Pizza,
  Plane,
  Printer,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Star,
  Stethoscope,
  Tag,
  Target,
  Train,
  TrendingUp,
  Tv,
  UtensilsCrossed,
  Wallet,
  Wine,
  Wrench,
  Zap,
  Shield,
  Shirt,
  Siren,
  Sunset,
  TreePine,
  Umbrella,
  Watch,
  Building2,
  Gem,
  Globe,
  Headphones,
  MonitorSmartphone,
  Sandwich,
  Scissors,
  ShipWheel,
  Smartphone,
  Soup
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

export const ICON_MAP: Record<string, LucideIcon> = {
  // Finance & Money
  Wallet,
  CircleDollarSign,
  Banknote,
  CreditCard,
  PiggyBank,
  HandCoins,
  TrendingUp,
  Receipt,
  // Food & Drink
  UtensilsCrossed,
  Coffee,
  Pizza,
  Beer,
  Wine,
  Apple,
  Sandwich,
  Soup,
  // Transport
  CarFront,
  Car,
  Bus,
  Train,
  Bike,
  Plane,
  ShipWheel,
  // Home & Utilities
  Home,
  Lightbulb,
  Wrench,
  Zap,
  Umbrella,
  // Shopping & Lifestyle
  ShoppingBag,
  ShoppingCart,
  Tag,
  Package,
  Shirt,
  Watch,
  Gem,
  Scissors,
  // Health
  HeartPulse,
  Pill,
  Stethoscope,
  // Entertainment
  Tv,
  Music,
  Gamepad2,
  Film,
  Headphones,
  Camera,
  // Work & Education
  BriefcaseBusiness,
  Laptop,
  GraduationCap,
  BookOpen,
  Printer,
  Smartphone,
  MonitorSmartphone,
  // Personal & Other
  Gift,
  Heart,
  Star,
  Target,
  Baby,
  PawPrint,
  Dumbbell,
  Shield,
  Building2,
  Globe,
  TreePine,
  Sunset,
  Siren
};

export const ICON_NAMES = Object.keys(ICON_MAP) as (keyof typeof ICON_MAP)[];

/** Groups for display in the picker grid */
export const ICON_GROUPS: { label: string; icons: string[] }[] = [
  {
    label: "Finance",
    icons: ["Wallet", "CircleDollarSign", "Banknote", "CreditCard", "PiggyBank", "HandCoins", "TrendingUp", "Receipt"]
  },
  {
    label: "Food & Drink",
    icons: ["UtensilsCrossed", "Coffee", "Pizza", "Beer", "Wine", "Apple", "Sandwich", "Soup"]
  },
  {
    label: "Transport",
    icons: ["CarFront", "Car", "Bus", "Train", "Bike", "Plane", "ShipWheel"]
  },
  {
    label: "Home",
    icons: ["Home", "Lightbulb", "Wrench", "Zap", "Umbrella"]
  },
  {
    label: "Shopping",
    icons: ["ShoppingBag", "ShoppingCart", "Tag", "Package", "Shirt", "Watch", "Gem", "Scissors"]
  },
  {
    label: "Health",
    icons: ["HeartPulse", "Pill", "Stethoscope"]
  },
  {
    label: "Entertainment",
    icons: ["Tv", "Music", "Gamepad2", "Film", "Headphones", "Camera"]
  },
  {
    label: "Work & Education",
    icons: ["BriefcaseBusiness", "Laptop", "GraduationCap", "BookOpen", "Printer", "Smartphone", "MonitorSmartphone"]
  },
  {
    label: "Personal",
    icons: ["Gift", "Heart", "Star", "Target", "Baby", "PawPrint", "Dumbbell", "Shield", "Building2", "Globe", "TreePine", "Sunset", "Siren"]
  }
];
