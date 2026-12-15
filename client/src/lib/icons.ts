import {
  Banknote,
  BookOpen,
  Building2,
  Bus,
  Camera,
  Car,
  Clapperboard,
  Coffee,
  CreditCard,
  Dumbbell,
  Film,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  Hotel,
  Landmark,
  PawPrint,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  UtensilsCrossed,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { PaymentMethod } from "@/types";

const categoryIcons: Record<string, LucideIcon> = {
  UtensilsCrossed,
  ShoppingCart,
  Plane,
  Zap,
  ShoppingBag,
  Film,
  HeartPulse,
  GraduationCap,
  Building2,
  Sparkles,
  Gift,
  Car,
  Tag,
  Coffee,
  Bus,
  Hotel,
  Clapperboard,
  Camera,
  Dumbbell,
  BookOpen,
  PawPrint,
  Wifi,
  Fuel,
  Receipt,
};

export const getCategoryIcon = (name: string): LucideIcon =>
  categoryIcons[name] ?? Tag;

export const paymentIcons: Record<PaymentMethod, LucideIcon> = {
  UPI: Smartphone,
  Cash: Banknote,
  Card: CreditCard,
  NetBanking: Landmark,
};

export const availableIconNames = Object.keys(categoryIcons);
