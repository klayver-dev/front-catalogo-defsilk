/* PDF do orçamento com @react-pdf/renderer. Só é carregado no navegador, sob demanda (ver ./pdf.ts).
   Usa apenas os dados da versão (snapshot), nunca os preços atuais do catálogo. */
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { centsToBrl, discountLabel, formatDate, formatQuoteNumber } from "@/lib/quote";
import type { QuoteContent } from "@/types/api";

export type PdfQuoteData = QuoteContent & { number: number; version: number };

type Props = {
  quote: PdfQuoteData;
  storeName: string;
  /** data URLs já convertidos (PNG/JPEG); null quando a imagem não pôde ser carregada. */
  logo: string | null;
  images: (string | null)[];
};

const GREEN = "#5fa37b";
const MUTED = "#6b726e";
const LINE = "#e4e8e6";
const RED = "#c43c3c";

const s = StyleSheet.create({
  page: { paddingTop: 92, paddingBottom: 56, paddingHorizontal: 36, fontSize: 9.5, fontFamily: "Helvetica", color: "#171a18" },
  header: {
    position: "absolute", top: 0, left: 0, right: 0, height: 72, backgroundColor: "#000", paddingHorizontal: 36,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
  },
  logo: { height: 44, objectFit: "contain" },
  storeName: { color: "#fff", fontSize: 16, fontFamily: "Helvetica-Bold" },
  headRight: { alignItems: "flex-end" },
  headLabel: { color: GREEN, fontSize: 8, fontFamily: "Helvetica-Bold", letterSpacing: 1.5 },
  headNumber: { color: "#fff", fontSize: 16, fontFamily: "Helvetica-Bold", marginTop: 2 },
  headVersion: { color: "#a1a1a1", fontSize: 8, marginTop: 1 },
  footer: {
    position: "absolute", bottom: 22, left: 36, right: 36, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 8,
    flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: MUTED,
  },
  info: { flexDirection: "row", flexWrap: "wrap", backgroundColor: "#f5f7f6", borderRadius: 8, padding: 12, marginBottom: 16 },
  infoCell: { width: "33.33%", paddingRight: 10, marginBottom: 8 },
  infoWide: { width: "100%", marginBottom: 8 },
  infoLabel: { fontSize: 7, color: MUTED, fontFamily: "Helvetica-Bold", letterSpacing: 1, marginBottom: 2 },
  infoValue: { fontSize: 10, fontFamily: "Helvetica-Bold" },
  title: { fontSize: 15, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  description: { fontSize: 9.5, color: "#3b413e", lineHeight: 1.45, marginBottom: 16 },
  th: {
    flexDirection: "row", backgroundColor: "#000", color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 7.5,
    paddingVertical: 6, paddingHorizontal: 6, borderRadius: 4, letterSpacing: .5,
  },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 7, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: LINE },
  colProduct: { flex: 1, flexDirection: "row", alignItems: "center", paddingRight: 6 },
  colQty: { width: 34, textAlign: "right" },
  colUnit: { width: 72, textAlign: "right" },
  colDiscount: { width: 64, textAlign: "right" },
  colTotal: { width: 76, textAlign: "right" },
  thumb: { width: 34, height: 34, borderRadius: 4, marginRight: 8, objectFit: "cover" },
  thumbEmpty: { width: 34, height: 34, borderRadius: 4, marginRight: 8, backgroundColor: "#eef1ef" },
  itemName: { fontFamily: "Helvetica-Bold", fontSize: 9.5 },
  itemUnit: { color: "#3f7d58", fontSize: 8, marginTop: 1 },
  itemDesc: { color: MUTED, fontSize: 7.5, marginTop: 2, lineHeight: 1.35 },
  summary: { marginTop: 14, marginLeft: "auto", width: 230 },
  sumRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  sumLabel: { color: MUTED },
  total: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#000",
    borderRadius: 6, paddingVertical: 8, paddingHorizontal: 10, marginTop: 6,
  },
  totalLabel: { color: "#fff", fontFamily: "Helvetica-Bold", fontSize: 9, letterSpacing: 1 },
  totalValue: { color: "#7cc39a", fontFamily: "Helvetica-Bold", fontSize: 15 },
  notes: { marginTop: 18, borderWidth: 1, borderColor: LINE, borderStyle: "dashed", borderRadius: 6, padding: 10 },
  notesTitle: { fontSize: 7.5, color: MUTED, fontFamily: "Helvetica-Bold", letterSpacing: 1, marginBottom: 3 },
  notesText: { fontSize: 9, color: "#3b413e", lineHeight: 1.45 },
});

function InfoCell({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  if (!value) return null;
  return (
    <View style={wide ? s.infoWide : s.infoCell}>
      <Text style={s.infoLabel}>{label.toUpperCase()}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

export function QuotePdf({ quote, storeName, logo, images }: Props) {
  const number = formatQuoteNumber(quote.number);
  return (
    <Document title={`Orçamento ${number}`} author={storeName} subject={quote.title || `Orçamento para ${quote.client}`} language="pt-BR">
      <Page size="A4" style={s.page}>
        <View style={s.header} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt */}
          {logo ? <Image src={logo} style={s.logo} /> : <Text style={s.storeName}>{storeName}</Text>}
          <View style={s.headRight}>
            <Text style={s.headLabel}>ORÇAMENTO</Text>
            <Text style={s.headNumber}>nº {number}</Text>
            <Text style={s.headVersion}>Versão {quote.version} · emitido em {formatDate(quote.issueDate)}</Text>
          </View>
        </View>

        <View style={s.info}>
          <InfoCell label="Cliente" value={quote.client} wide />
          <InfoCell label="Emissão" value={formatDate(quote.issueDate)} />
          <InfoCell label="Válido até" value={formatDate(quote.validUntil)} />
          <InfoCell label="Prazo de entrega" value={quote.deliveryTime} />
          <InfoCell label="Condições de pagamento" value={quote.paymentTerms} wide />
        </View>

        {quote.title ? <Text style={s.title}>{quote.title}</Text> : null}
        {quote.description ? <Text style={s.description}>{quote.description}</Text> : null}

        <View>
          {/* `fixed` dentro da tabela: o cabeçalho se repete em cada página que a tabela ocupa. */}
          <View style={s.th} fixed>
            <Text style={{ flex: 1 }}>PRODUTO</Text>
            <Text style={s.colQty}>QTD.</Text>
            <Text style={s.colUnit}>VALOR UNIT.</Text>
            <Text style={s.colDiscount}>DESCONTO</Text>
            <Text style={s.colTotal}>SUBTOTAL</Text>
          </View>
          {quote.items.map((item, index) => (
            <View key={index} style={s.row} wrap={false}>
              <View style={s.colProduct}>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt */}
                {images[index] ? <Image src={images[index]!} style={s.thumb} /> : <View style={s.thumbEmpty} />}
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{item.name}</Text>
                  {item.unitLabel ? <Text style={s.itemUnit}>{item.unitLabel}</Text> : null}
                  {item.description ? <Text style={s.itemDesc}>{item.description}</Text> : null}
                </View>
              </View>
              <Text style={s.colQty}>{item.quantity}</Text>
              <Text style={s.colUnit}>{centsToBrl(item.unitPriceCents)}</Text>
              <Text style={[s.colDiscount, item.discountCents ? { color: RED } : { color: MUTED }]}>
                {item.discountCents ? `-${centsToBrl(item.discountCents)}` : "—"}
              </Text>
              <Text style={[s.colTotal, { fontFamily: "Helvetica-Bold" }]}>{centsToBrl(item.totalCents)}</Text>
            </View>
          ))}
        </View>

        <View style={s.summary} wrap={false}>
          <View style={s.sumRow}>
            <Text style={s.sumLabel}>Subtotal</Text>
            <Text>{centsToBrl(quote.subtotalCents)}</Text>
          </View>
          {quote.itemsDiscountCents ? (
            <View style={s.sumRow}>
              <Text style={s.sumLabel}>Descontos nos itens</Text>
              <Text style={{ color: RED }}>-{centsToBrl(quote.itemsDiscountCents)}</Text>
            </View>
          ) : null}
          {quote.discountCents ? (
            <View style={s.sumRow}>
              <Text style={s.sumLabel}>{discountLabel(quote.discountType, quote.discountValue)}</Text>
              <Text style={{ color: RED }}>-{centsToBrl(quote.discountCents)}</Text>
            </View>
          ) : null}
          <View style={s.total}>
            <Text style={s.totalLabel}>TOTAL</Text>
            <Text style={s.totalValue}>{centsToBrl(quote.totalCents)}</Text>
          </View>
        </View>

        {quote.notes ? (
          <View style={s.notes} minPresenceAhead={40}>
            <Text style={s.notesTitle}>OBSERVAÇÕES</Text>
            <Text style={s.notesText}>{quote.notes}</Text>
          </View>
        ) : null}

        <View style={s.footer} fixed>
          <Text>
            {storeName} · Orçamento nº {number} · válido até {formatDate(quote.validUntil)}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
