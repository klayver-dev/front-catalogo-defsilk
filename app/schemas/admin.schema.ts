import { z } from "zod";

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome da categoria")
  .max(60, "Nome muito longo (máx. 60)");

export const categoryFormSchema = z.object({ name: categoryNameSchema });
export type CategoryFormInput = z.input<typeof categoryFormSchema>;
export type CategoryFormOutput = z.output<typeof categoryFormSchema>;

export const settingsSchema = z.object({
  storeName: z.string().trim().min(1, "Informe o nome da loja").max(80),
  whatsapp: z
    .string()
    .transform(value => value.replace(/\D/g, ""))
    .pipe(z.string().min(10, "Use DDI e DDD, só números. Ex.: 5511999998888").max(15, "WhatsApp inválido")),
  instagram: z
    .string()
    .trim()
    .max(200)
    .refine(value => value === "" || /^https:\/\/\S+$/.test(value), "O link deve começar com https://"),
  heroTitle: z.string().trim().min(1, "Informe o título do banner").max(160),
  heroHighlight: z.string().trim().max(160),
});

export type SettingsFormInput = z.input<typeof settingsSchema>;
export type SettingsFormOutput = z.output<typeof settingsSchema>;

/** Mesmas regras do backend para cadastrar administrador (+ confirmação de senha). */
export const newAdminSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(80, "Nome muito longo"),
    email: z.string().trim().toLowerCase().min(1, "Informe o e-mail").pipe(z.email("Informe um e-mail válido")),
    password: z.string().min(10, "A senha deve ter pelo menos 10 caracteres").max(200, "Senha muito longa"),
    confirm: z.string(),
  })
  .refine(data => data.password === data.confirm, { message: "As senhas não conferem", path: ["confirm"] });

export type NewAdminInput = z.input<typeof newAdminSchema>;
export type NewAdminOutput = z.output<typeof newAdminSchema>;

/** Edição: a senha é opcional (em branco mantém a atual). */
export const editAdminSchema = z
  .object({
    name: newAdminSchema.shape.name,
    email: newAdminSchema.shape.email,
    password: z.union([z.literal(""), newAdminSchema.shape.password]),
    confirm: z.string(),
  })
  .refine(data => data.password === data.confirm, { message: "As senhas não conferem", path: ["confirm"] });

export type EditAdminInput = z.input<typeof editAdminSchema>;
export type EditAdminOutput = z.output<typeof editAdminSchema>;
