import type { NewCategory } from "../db/schema";

/**
 * Shipped with the app. `icon` values map 1:1 to Lucide icon names on the
 * client (see client/src/lib/icons.ts), and `color` is reused in every chart.
 */
export const DEFAULT_CATEGORIES: Omit<NewCategory, "userId">[] = [
  { name: "Food", type: "both", color: "#f97316", icon: "UtensilsCrossed" },
  { name: "Groceries", type: "daily", color: "#84cc16", icon: "ShoppingCart" },
  { name: "Travel", type: "both", color: "#0ea5e9", icon: "Plane" },
  { name: "Utilities", type: "daily", color: "#8b5cf6", icon: "Zap" },
  { name: "Shopping", type: "both", color: "#ec4899", icon: "ShoppingBag" },
  { name: "Entertainment", type: "both", color: "#14b8a6", icon: "Film" },
  { name: "Health", type: "daily", color: "#ef4444", icon: "HeartPulse" },
  { name: "Education", type: "daily", color: "#6366f1", icon: "GraduationCap" },
  { name: "Venue", type: "event", color: "#f59e0b", icon: "Building2" },
  { name: "Decor", type: "event", color: "#a855f7", icon: "Sparkles" },
  { name: "Gifts", type: "event", color: "#fb7185", icon: "Gift" },
  { name: "Transport", type: "both", color: "#06b6d4", icon: "Car" },
  { name: "Other", type: "both", color: "#71717a", icon: "Tag" },
  { name: "Petrol", type: "daily", color: "#3b82f6", icon: "Fuel" },
  { name: "Vegetables", type: "daily", color: "#22c55e", icon: "Leaf" },
  { name: "Fruits", type: "daily", color: "#facc15", icon: "Apple" },
  { name: "Snacks", type: "daily", color: "#f97316", icon: "Cookie" },
  { name: "Beverages", type: "daily", color: "#3b82f6", icon: "Coffee" },
  { name: "Desserts", type: "daily", color: "#ec4899", icon: "IceCream" }
];
