import { hasDatabase, query } from "./db";

// Rate limit com duas camadas:
// - Com banco (Neon): contagem na tabela rate_events, vale para todas as
//   instâncias serverless juntas (é a proteção de verdade).
// - Sem banco: memória da instância — mais fraco (cada instância conta
//   sozinha), mas já segura abuso simples e mantém o site funcionando.
const memory = new Map(); // `${bucket}|${key}` -> [timestamps ms]

function memoryCount(bucket, key, windowMs) {
  const now = Date.now();
  const id = `${bucket}|${key}`;
  const list = (memory.get(id) || []).filter((t) => now - t < windowMs);
  memory.set(id, list);
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.length === 0) memory.delete(k);
  }
  return list.length;
}

function memoryRecord(bucket, key) {
  const id = `${bucket}|${key}`;
  const list = memory.get(id) || [];
  list.push(Date.now());
  memory.set(id, list);
}

function memoryClear(bucket, key) {
  memory.delete(`${bucket}|${key}`);
}

// Quantos eventos recentes existem para esta chave (sem registrar nada).
export async function countRecent(bucket, key, windowSeconds, { memoryOnly = false } = {}) {
  if (hasDatabase() && !memoryOnly) {
    try {
      const { rows } = await query(
        `SELECT COUNT(*)::int AS n FROM rate_events
         WHERE bucket = $1 AND key_hash = $2
           AND created_at > now() - ($3 || ' seconds')::interval`,
        [bucket, key, String(windowSeconds)]
      );
      return rows[0].n;
    } catch {
      // Banco indisponível: cai para a memória em vez de liberar geral.
    }
  }
  return memoryCount(bucket, key, windowSeconds * 1000);
}

export async function recordEvent(bucket, key, { memoryOnly = false } = {}) {
  memoryRecord(bucket, key);
  if (hasDatabase() && !memoryOnly) {
    try {
      await query("INSERT INTO rate_events (bucket, key_hash) VALUES ($1,$2)", [
        bucket,
        key,
      ]);
      // Limpeza ocasional para a tabela não crescer sem fim.
      if (Math.random() < 0.02) {
        await query(
          "DELETE FROM rate_events WHERE created_at < now() - interval '2 days'"
        );
      }
    } catch {
      // Memória já registrou; seguir sem quebrar a requisição.
    }
  }
}

export async function clearEvents(bucket, key) {
  memoryClear(bucket, key);
  if (hasDatabase()) {
    try {
      await query("DELETE FROM rate_events WHERE bucket = $1 AND key_hash = $2", [
        bucket,
        key,
      ]);
    } catch {}
  }
}
