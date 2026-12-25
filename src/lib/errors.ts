/**
 * Maps known PostgreSQL/Neon and network errors into clear, actionable PT-BR messages.
 */
export function formatServerError(error: unknown, fallback: string): {
  message: string;
  status: number;
} {
  const err = error as { code?: string; message?: string; cause?: { code?: string } };
  const pgCode = err?.code || err?.cause?.code;
  const msg = err?.message || "";

  if (pgCode === "42P01" || msg.includes("does not exist")) {
    return {
      status: 503,
      message:
        "Banco conectado, mas as tabelas ainda não foram criadas. Execute `npm run db:push`.",
    };
  }
  if (pgCode === "28P01" || msg.includes("password authentication failed")) {
    return {
      status: 503,
      message: "Falha de autenticação no Neon Postgres. Verifique a variável DATABASE_URL.",
    };
  }
  if (pgCode === "23503") {
    return {
      status: 404,
      message: "Assunto referenciado não existe mais.",
    };
  }
  if (msg.includes("ENOTFOUND") || msg.includes("ECONNREFUSED") || msg.includes("fetch failed")) {
    return {
      status: 503,
      message: "Não foi possível conectar ao banco de dados. Tente novamente em instantes.",
    };
  }
  if (msg === "Assunto não encontrado.") {
    return { status: 404, message: msg };
  }

  return { status: 500, message: fallback };
}

export async function parseApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Non-JSON error body
  }
  if (res.status === 404) return "Registro não encontrado.";
  if (res.status === 503) return "Serviço temporariamente indisponível.";
  return fallback;
}

export function isNetworkError(err: unknown): boolean {
  return (
    err instanceof TypeError &&
    (err.message.includes("fetch") || err.message.includes("network") || err.message.includes("Network"))
  );
}

const MAX_ERROR_IMAGE_CHARS = 600_000;

export function validateErrorImageData(
  raw: unknown
): { imageData: string | null; error?: string; status?: number } {
  const value = typeof raw === "string" && raw.trim() ? raw.trim() : null;
  if (!value) return { imageData: null };
  if (!value.startsWith("data:image/")) {
    return { imageData: null, error: "Formato de imagem inválido.", status: 400 };
  }
  if (value.length > MAX_ERROR_IMAGE_CHARS) {
    return {
      imageData: null,
      error: "Imagem muito grande após compressão. Tente um recorte menor.",
      status: 413,
    };
  }
  return { imageData: value };
}
