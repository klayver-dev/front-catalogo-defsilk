import { z } from "zod";

export const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome da categoria")
  .max(60, "Nome muito longo (máx. 60)");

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
