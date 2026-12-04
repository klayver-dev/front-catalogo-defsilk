import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService, type ProductUpload } from "@/app/services/admin.service";
import { useAuthStore } from "@/store/auth.store";
import type { AdminCategory, Product, Settings } from "@/types/api";
import { catalogKeys } from "./use-catalog";

export const adminKeys = {
  products: ["admin", "products"] as const,
  product: (id: string) => ["admin", "products", id] as const,
  categories: ["admin", "categories"] as const,
  admins: ["admin", "admins"] as const,
};

const useIsAuthenticated = () => useAuthStore(state => state.status === "authenticated");

/** Após qualquer alteração, o catálogo público também precisa refletir os dados novos. */
function useInvalidateCatalog() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.products }),
      queryClient.invalidateQueries({ queryKey: adminKeys.categories }),
      queryClient.invalidateQueries({ queryKey: ["catalog"] }),
    ]);
}

/* ---------- Produtos ---------- */

export function useAdminProducts() {
  return useQuery({ queryKey: adminKeys.products, queryFn: adminService.products, enabled: useIsAuthenticated() });
}

export function useAdminProduct(id: string | null) {
  return useQuery({
    queryKey: adminKeys.product(id ?? ""),
    queryFn: () => adminService.product(id!),
    enabled: useIsAuthenticated() && Boolean(id),
    staleTime: 0,
  });
}

export function useSaveProduct(id: string | null) {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (upload: ProductUpload) =>
      id ? adminService.updateProduct(id, upload) : adminService.createProduct(upload),
    onSuccess: invalidate,
  });
}

export function useToggleVisibility() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => adminService.setVisibility(id, active),
    // Atualização otimista do switch, desfeita em caso de erro.
    onMutate: async ({ id, active }) => {
      await queryClient.cancelQueries({ queryKey: adminKeys.products });
      const previous = queryClient.getQueryData<Product[]>(adminKeys.products);
      queryClient.setQueryData<Product[]>(adminKeys.products, list =>
        list?.map(product => (product.id === id ? { ...product, active } : product)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(adminKeys.products, context?.previous),
    onSettled: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalog();
  return useMutation({ mutationFn: adminService.deleteProduct, onSuccess: invalidate });
}

/* ---------- Categorias ---------- */

export function useAdminCategories() {
  return useQuery({ queryKey: adminKeys.categories, queryFn: adminService.categories, enabled: useIsAuthenticated() });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({ mutationFn: adminService.createCategory, onSuccess: invalidate });
}

export function useRenameCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => adminService.renameCategory(id, name),
    onSettled: invalidate,
  });
}

export function useReorderCategories() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: adminService.reorderCategories,
    onMutate: async ids => {
      await queryClient.cancelQueries({ queryKey: adminKeys.categories });
      const previous = queryClient.getQueryData<AdminCategory[]>(adminKeys.categories);
      if (previous) {
        const byId = new Map(previous.map(category => [category.id, category]));
        queryClient.setQueryData(adminKeys.categories, ids.map(id => byId.get(id)!).filter(Boolean));
      }
      return { previous };
    },
    onError: (_error, _ids, context) => queryClient.setQueryData(adminKeys.categories, context?.previous),
    onSettled: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({ mutationFn: adminService.deleteCategory, onSuccess: invalidate });
}

/* ---------- Configurações ---------- */

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.updateSettings,
    onSuccess: (settings: Settings) => {
      queryClient.setQueryData(catalogKeys.settings, settings);
      // Garante que catálogo e painel releiam do banco na próxima vez que usarem as configurações.
      void queryClient.invalidateQueries({ queryKey: catalogKeys.settings, refetchType: "none" });
    },
  });
}

/* ---------- Administradores ---------- */

export function useAdmins() {
  return useQuery({ queryKey: adminKeys.admins, queryFn: adminService.admins, enabled: useIsAuthenticated() });
}

export function useCreateAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.createAdmin,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.admins }),
  });
}

export function useUpdateAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; name: string; email: string; password?: string }) => adminService.updateAdmin(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.admins }),
  });
}

export function useDeleteAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminService.deleteAdmin,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.admins }),
  });
}
