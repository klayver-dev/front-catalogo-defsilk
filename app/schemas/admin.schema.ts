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

/* ---------- Marketing: cada tela valida só a sua parte das configurações ---------- */

const https = (label: string, max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(value => value === "" || /^https:\/\/\S+$/.test(value), `${label} deve começar com https://`);

/** Aceita o código puro ou a meta tag inteira colada do Google/Bing. */
const verification = z
  .string()
  .trim()
  .max(300)
  .transform(value => value.match(/content=["']([^"']+)["']/)?.[1] ?? value);

export const seoGeneralSchema = z.object({
  seoTitle: z.string().trim().max(70, "Use no máximo 70 caracteres"),
  seoDescription: z.string().trim().max(170, "Use no máximo 170 caracteres"),
  seoKeywords: z.string().trim().max(300),
  siteUrl: z
    .string()
    .trim()
    .transform(value => value.replace(/\/+$/, ""))
    .refine(value => value === "" || /^https:\/\/[^\s/]+(\/[\S]*)?$/.test(value) || /^http:\/\/localhost(:\d+)?$/.test(value), "Use o endereço completo, ex.: https://www.suaempresa.com.br"),
  businessName: z.string().trim().max(120),
  legalName: z.string().trim().max(160),
  logoUrl: https("O link do logo"),
  faviconUrl: https("O link do favicon"),
  language: z.string().trim().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Use o formato pt-BR"),
  region: z.string().trim().regex(/^[A-Z]{2}$/, "Use a sigla do país, ex.: BR"),
  seoIndexable: z.boolean(),
});

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido");
export const seoLocalSchema = z.object({
  localBusinessEnabled: z.boolean(),
  phone: z.string().trim().max(30),
  addressStreet: z.string().trim().max(160),
  addressNumber: z.string().trim().max(20),
  addressDistrict: z.string().trim().max(80),
  addressCity: z.string().trim().max(80),
  addressState: z
    .string()
    .trim()
    .toUpperCase()
    .refine(value => value === "" || /^[A-Z]{2}$/.test(value), "Use a sigla, ex.: SP"),
  addressPostalCode: z
    .string()
    .transform(value => value.replace(/\D/g, ""))
    .refine(value => value === "" || value.length === 8, "CEP com 8 dígitos")
    .transform(value => (value ? `${value.slice(0, 5)}-${value.slice(5)}` : value)),
  addressCountry: z.string().trim().toUpperCase().max(2),
  serviceArea: z.string().trim().max(160),
  googleBusinessUrl: https("O link do perfil"),
  openingHours: z
    .array(z.object({ days: z.array(z.enum(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"])).min(1, "Escolha os dias"), opens: time, closes: time }))
    .max(7)
    .refine(rows => rows.every(row => row.opens < row.closes), "O horário de fechar deve ser depois do de abrir"),
});

export const seoGoogleSchema = z.object({
  googleVerification: verification,
  bingVerification: verification,
  ga4Id: z
    .string()
    .trim()
    .toUpperCase()
    .refine(value => value === "" || /^G-[A-Z0-9]+$/.test(value), "O ID do GA4 começa com G-"),
  gtmId: z
    .string()
    .trim()
    .toUpperCase()
    .refine(value => value === "" || /^GTM-[A-Z0-9]+$/.test(value), "O ID do Tag Manager começa com GTM-"),
  indexNowEnabled: z.boolean(),
});

export const sharingSchema = z.object({
  seoImageUrl: https("O link da imagem"),
  ogTitle: z.string().trim().max(90, "Use no máximo 90 caracteres"),
  ogDescription: z.string().trim().max(200, "Use no máximo 200 caracteres"),
});

export const merchantSchema = z.object({
  merchantEnabled: z.boolean(),
  merchantCenterId: z
    .string()
    .trim()
    .refine(value => value === "" || /^\d{5,15}$/.test(value), "Só números"),
  merchantBrandDefault: z.string().trim().max(70),
  merchantCondition: z.enum(["new", "refurbished", "used"]),
});

/** Mesmas regras do backend para cadastrar administrador (+ confirmação de senha). */
export const newAdminSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome").max(80, "Nome muito longo"),
    email: z.string().trim().toLowerCase().min(1, "Informe o e-mail").pipe(z.email("Informe um e-mail válido")),
    password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres").max(200, "Senha muito longa"),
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
