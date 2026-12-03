/*
 * Catálogo simulado para desenvolver o front sem a API (o back bloqueia o localhost por CORS).
 * Base: settings/categories/products.json, baixados de https://defsilkembalagens.vercel.app.
 * Como a produção só tem 1 produto, as demais categorias e produtos abaixo são inventados.
 */
import { placeholderImg } from "@/lib/catalog";
import type { Category, Product, ProductGroup, Settings } from "@/types/api";
import realCategories from "./categories.json";
import realProducts from "./products.json";
import realSettings from "./settings.json";

export const mockSettings: Settings = realSettings;

const SIM_CATEGORIES = [
  "Tags Para Joias",
  "Trios De Cartelas",
  "Kits Prontos",
  "Sacolas de Papel",
  "Cartões",
  "Adesivos",
  "Tags Para Roupas",
];

export const mockCategories: Category[] = [
  ...realCategories,
  ...SIM_CATEGORIES.map((name, i) => ({ id: `mock-cat-${i + 1}`, name, position: realCategories.length + i })),
];

type Sim = {
  name: string;
  cat: number; // índice em SIM_CATEGORIES
  dimension: string;
  base: number; // preço do lote de 100 un.
  groups?: [string, [string, number][]][];
  photo?: boolean;
};

const SIM_PRODUCTS: Sim[] = [
  { name: "Colar + Par", cat: 0, dimension: "5x9cm", base: 155, photo: true, groups: [["Papel", [["Couché 300g", 0], ["Kraft", 12]]]] },
  { name: "Brinco Solitário", cat: 0, dimension: "4x5cm", base: 98 },
  { name: "Colar + Trio", cat: 0, dimension: "7,0x4,7cm", base: 165, groups: [["Acabamento", [["Fosco", 0], ["Brilho", 0], ["Hot stamping", 35]]]] },
  { name: "Pulseira", cat: 0, dimension: "3x12cm", base: 110 },
  { name: "Anel", cat: 0, dimension: "4x4cm", base: 89 },
  { name: "Trio Clássico", cat: 1, dimension: "6x9cm", base: 189, groups: [["Cor do papel", [["Branco", 0], ["Preto", 15], ["Kraft", 10]]]] },
  { name: "Trio Delicado", cat: 1, dimension: "5x8cm", base: 175 },
  { name: "Trio Premium", cat: 1, dimension: "7x10cm", base: 230, groups: [["Acabamento", [["Laminação fosca", 0], ["Verniz localizado", 40]]]] },
  { name: "Kit Empreendedora", cat: 2, dimension: "Kit 4 itens", base: 349 },
  { name: "Kit Joias Completo", cat: 2, dimension: "Kit 5 itens", base: 420 },
  { name: "Sacola Pequena", cat: 3, dimension: "16x22cm", base: 260, groups: [["Alça", [["Cordão", 0], ["Fita cetim", 30]]]] },
  { name: "Sacola Média", cat: 3, dimension: "25x30cm", base: 340 },
  { name: "Cartão de Agradecimento", cat: 4, dimension: "9x5cm", base: 79 },
  { name: "Cartão de Visita", cat: 4, dimension: "9x5cm", base: 69, groups: [["Impressão", [["Frente", 0], ["Frente e verso", 18]]]] },
  { name: "Cartão de Cuidados", cat: 4, dimension: "10x7cm", base: 85 },
  { name: "Adesivo Redondo", cat: 5, dimension: "4cm", base: 59 },
  { name: "Adesivo Lacre", cat: 5, dimension: "3x3cm", base: 54 },
  { name: "Tag Roupa Retangular", cat: 6, dimension: "5x9cm", base: 92 },
  { name: "Tag Roupa com Furo", cat: 6, dimension: "4x8cm", base: 88, groups: [["Cordão", [["Sem cordão", 0], ["Com cordão", 22]]]] },
];

const QTY = [100, 250, 500, 1000];
const STAMP = "2026-12-03T12:00:00.000Z";

function toProduct(sim: Sim, i: number): Product {
  const category = mockCategories.find(c => c.id === `mock-cat-${sim.cat + 1}`)!;
  const id = `mock-prod-${i + 1}`;
  const groups: ProductGroup[] = (sim.groups ?? []).map(([name, options], g) => ({
    id: `${id}-g${g}`,
    name,
    options: options.map(([label, extraPrice], o) => ({ id: `${id}-g${g}-o${o}`, label, extraPrice })),
  }));
  return {
    id,
    name: sim.name,
    categoryId: category.id,
    category: { id: category.id, name: category.name },
    dimension: sim.dimension,
    leadTime: "7 a 10 dias úteis",
    description: `${sim.name} personalizado com a sua marca. Impressão em alta qualidade, ideal para dar um acabamento profissional às suas embalagens.`,
    active: true,
    images: [{ id: `${id}-img`, url: sim.photo ? "/mock/colar-par.jpg" : placeholderImg(sim.name, (i * 37) % 360) }],
    video: null,
    // Preço cai por unidade conforme a quantidade sobe.
    tiers: QTY.map((quantity, t) => ({ id: `${id}-t${t}`, quantity, price: Math.round(sim.base * (quantity / 100) * [1, 0.9, 0.8, 0.7][t]) })),
    groups,
    createdAt: STAMP,
    updatedAt: STAMP,
  };
}

/** Produto real da produção, com a foto copiada para /public/mock. */
const real: Product[] = (realProducts as Product[]).map(p => ({
  ...p,
  images: p.images.map(img => ({ ...img, url: "/mock/colar-par.jpg" })),
}));

export const mockProducts: Product[] = [...real, ...SIM_PRODUCTS.map(toProduct)];
