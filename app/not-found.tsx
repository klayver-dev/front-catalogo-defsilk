import Link from "next/link";

/** Página 404: status certo para o Google e um caminho de volta para quem chegou por link quebrado. */
export default function NotFound() {
  return (
    <main className="not-found">
      <p className="not-found-code">404</p>
      <h1>Página não encontrada</h1>
      <p>O endereço pode ter mudado ou o produto saiu do catálogo. Veja os produtos disponíveis:</p>
      <Link className="btn btn-accent" href="/">
        Ver o catálogo
      </Link>
    </main>
  );
}
