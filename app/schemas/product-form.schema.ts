import { z } from "zod";

/** NaN vindo de input numérico vazio vira 0. */
const num = z.number().or(z.nan()).transform(value => (Number.isFinite(value) ? value : 0));

/**
 * Validação do formulário de produto, com as mesmas regras do botão "Salvar" do protótipo:
 * - nome obrigatório;
 * - quantidades vazias são ignoradas, as demais ficam em ordem crescente e todas precisam de preço;
 * - grupos/opções sem nome são descartados.
 */
export const productFormSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do produto").max(120, "Nome muito longo (máx. 120)"),
  categoryId: z.string().min(1, "Selecione uma categoria"),
  dimension: z.string().trim().max(120, "Dimensão muito longa"),
  leadTime: z.string().trim().max(80, "Prazo muito longo"),
  description: z.string().trim().max(5000, "Descrição muito longa (máx. 5000)"),
  active: z.boolean(),
  tiers: z
    .array(z.object({ quantity: num, price: num }))
    .transform(tiers => tiers.filter(t => t.quantity > 0).sort((a, b) => a.quantity - b.quantity))
    .refine(tiers => tiers.length > 0 && tiers.every(t => t.price > 0), "Preencha o preço de todas as quantidades")
    .refine(tiers => tiers.every(t => Number.isInteger(t.quantity)), "Quantidade deve ser um número inteiro")
    .refine(tiers => new Set(tiers.map(t => t.quantity)).size === tiers.length, "Há quantidades repetidas"),
  groups: z
    .array(z.object({ name: z.string(), options: z.array(z.object({ label: z.string(), extraPrice: num })) }))
    .transform(groups =>
      groups
        .map(group => ({
          name: group.name.trim(),
          options: group.options
            .map(option => ({ label: option.label.trim(), extraPrice: Math.max(0, option.extraPrice) }))
            .filter(option => option.label),
        }))
        .filter(group => group.name && group.options.length),
    ),
});

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormOutput = z.output<typeof productFormSchema>;

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
