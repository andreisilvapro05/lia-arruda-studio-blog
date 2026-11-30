// Conteúdo do blog: arquivos Markdown no GitHub (content/), convertidos em JSON no deploy
// por scripts/build-content.mjs. Sem banco de dados.
import CONTENT from "./generated/content.json";

export function loadStore() {
  return CONTENT;
}

// posts visíveis: publicados e com data já passada (horário de São Paulo); data futura = agendado
export function live(store) {
  const now = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
  return store.posts.filter((p) => p.status === "published" && p.published_at <= now);
}
