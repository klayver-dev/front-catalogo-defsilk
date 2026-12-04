"use client";

import { useParams } from "next/navigation";
import { QuoteDetails } from "./quote-details";
import { QuoteEditor } from "./quote-editor";

/* As rotas dinâmicas leem o id no cliente (o painel inteiro renderiza no navegador, ver layout). */

export function QuoteDetailsRoute() {
  const { id } = useParams<{ id: string }>();
  return <QuoteDetails key={id} quoteId={id} />;
}

export function QuoteEditRoute() {
  const { id } = useParams<{ id: string }>();
  return <QuoteEditor key={id} quoteId={id} />;
}
