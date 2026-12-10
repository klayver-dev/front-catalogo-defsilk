import { authRequest } from "@/lib/auth-client";

/* Contrato das integrações de atendimento com a API do painel (WhatsApp via Evolution API e OpenAI).
   As chaves são enviadas uma vez e o servidor devolve só `hasApiKey` — nunca o valor. */

export type WhatsappConfig = {
  serverUrl: string;
  instance: string;
  hasApiKey: boolean;
  status: "disconnected" | "connecting" | "connected";
  phone?: string;
};

export type AiConfig = {
  model: string;
  temperature: number;
  maxTokens: number;
  monthlyBudgetUsd: number;
  hasApiKey: boolean;
  usage?: { month: string; tokensIn: number; tokensOut: number; costUsd: number };
};

export type IntegrationsStatus = { whatsapp: WhatsappConfig; ai: AiConfig };

export const integrationsService = {
  get: () => authRequest<IntegrationsStatus>("/admin/integrations"),
  saveWhatsapp: (data: { serverUrl: string; instance: string; apiKey?: string }) =>
    authRequest<WhatsappConfig>("/admin/integrations/whatsapp", { method: "PUT", json: data }),
  connectWhatsapp: () => authRequest<{ qrCode: string }>("/admin/integrations/whatsapp/connect", { method: "POST" }),
  saveAi: (data: { model: string; temperature: number; maxTokens: number; monthlyBudgetUsd: number; apiKey?: string }) =>
    authRequest<AiConfig>("/admin/integrations/ai", { method: "PUT", json: data }),
  testAi: () => authRequest<{ ok: boolean; latencyMs: number }>("/admin/integrations/ai/test", { method: "POST" }),
};
