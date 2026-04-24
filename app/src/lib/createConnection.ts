import { Connection, Commitment, TransactionSignature, TransactionConfirmationStatus } from "@solana/web3.js";
import { CONFIG } from "../config";

export function createConnection(commitment: Commitment = "confirmed"): Connection {
  return new Connection(CONFIG.RPC_ENDPOINT, {
    commitment,
    // Sin wsEndpoint — fuerza polling HTTP
    httpHeaders: { "ngrok-skip-browser-warning": "true" },
    confirmTransactionInitialTimeout: 120000,
    disableRetryOnRateLimit: false,
  });
}

// Confirmar transacción por polling en lugar de WebSocket
export async function confirmByPolling(
  connection: Connection,
  signature: TransactionSignature,
  desiredStatus: TransactionConfirmationStatus = "confirmed",
  timeoutMs = 120000
): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const status = await connection.getSignatureStatus(signature);
    const conf = status?.value?.confirmationStatus;
    if (conf === desiredStatus || conf === "finalized") return;
    if (status?.value?.err) throw new Error(`Transacción falló: ${JSON.stringify(status.value.err)}`);
    await new Promise((r) => setTimeout(r, 2000)); // esperar 2s entre intentos
  }
  throw new Error(`Timeout esperando confirmación de ${signature}`);
}
