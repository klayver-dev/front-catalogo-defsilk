import { useQuery } from "@tanstack/react-query";
import { catalogService } from "@/app/services/catalog.service";

export const catalogKeys = {
  settings: ["catalog", "settings"] as const,
  categories: ["catalog", "categories"] as const,
  products: ["catalog", "products"] as const,
  product: (id: string) => ["catalog", "products", id] as const,
};

export const useSettings = () => useQuery({ queryKey: catalogKeys.settings, queryFn: catalogService.settings });

export const useCategories = () => useQuery({ queryKey: catalogKeys.categories, queryFn: catalogService.categories });

export const useProducts = () => useQuery({ queryKey: catalogKeys.products, queryFn: catalogService.products });

export const useProduct = (id: string) =>
  useQuery({ queryKey: catalogKeys.product(id), queryFn: () => catalogService.product(id), enabled: Boolean(id) });
