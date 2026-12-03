import { authRequest } from "@/lib/auth-client";
import type { AdminCategory, AdminUser, Product, ProductPayload, Settings } from "@/types/api";

export type ProductUpload = {
  payload: ProductPayload;
  images: File[];
  video?: File;
};

function productFormData({ payload, images, video }: ProductUpload) {
  const form = new FormData();
  form.append("data", JSON.stringify(payload));
  images.forEach(file => form.append("images", file, file.name));
  if (video) form.append("video", video, video.name);
  return form;
}

/** Endpoints administrativos (todos passam pelo authRequest, que cuida do token e da renovação). */
export const adminService = {
  products: () => authRequest<Product[]>("/admin/products"),
  product: (id: string) => authRequest<Product>(`/admin/products/${encodeURIComponent(id)}`),
  createProduct: (upload: ProductUpload) =>
    authRequest<Product>("/admin/products", { method: "POST", body: productFormData(upload) }),
  updateProduct: (id: string, upload: ProductUpload) =>
    authRequest<Product>(`/admin/products/${encodeURIComponent(id)}`, { method: "PUT", body: productFormData(upload) }),
  setVisibility: (id: string, active: boolean) =>
    authRequest<Product>(`/admin/products/${encodeURIComponent(id)}/visibility`, { method: "PATCH", json: { active } }),
  deleteProduct: (id: string) => authRequest<void>(`/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
  cleanupMedia: () => authRequest<{ removed: number }>("/admin/products/media/cleanup", { method: "POST" }),

  categories: () => authRequest<AdminCategory[]>("/admin/categories"),
  createCategory: (name: string) => authRequest<AdminCategory>("/admin/categories", { method: "POST", json: { name } }),
  renameCategory: (id: string, name: string) =>
    authRequest<AdminCategory>(`/admin/categories/${encodeURIComponent(id)}`, { method: "PATCH", json: { name } }),
  reorderCategories: (ids: string[]) =>
    authRequest<AdminCategory[]>("/admin/categories/order", { method: "PUT", json: { ids } }),
  deleteCategory: (id: string) =>
    authRequest<void>(`/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),

  updateSettings: (settings: Settings) => authRequest<Settings>("/admin/settings", { method: "PUT", json: settings }),
  backup: () => authRequest<unknown>("/admin/backup"),

  admins: () => authRequest<AdminUser[]>("/admin/admins"),
  createAdmin: (data: { name: string; email: string; password: string }) =>
    authRequest<AdminUser>("/admin/admins", { method: "POST", json: data }),
  // A API precisa expor PATCH e DELETE /admin/admins/:id para estas duas ações.
  updateAdmin: (id: string, data: { name: string; email: string; password?: string }) =>
    authRequest<AdminUser>(`/admin/admins/${encodeURIComponent(id)}`, { method: "PATCH", json: data }),
  deleteAdmin: (id: string) => authRequest<void>(`/admin/admins/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
