// ─── Configuración central del frontend ──────────────────────────────────────
// Edita este archivo para cambiar el entorno de conexión

export const CONFIG = {
  // RPC accesible desde Backpack (vía ngrok)
  RPC_ENDPOINT: "https://maddison-impressionable-unconsiderablely.ngrok-free.dev",

  // WebSocket para suscripciones en tiempo real
  WS_ENDPOINT: "wss://maddison-impressionable-unconsiderablely.ngrok-free.dev",

  // Program ID desplegado en localnet
  PROGRAM_ID: "CUD9HF8pZEJ6jfQ6U5JbPNDix4V4dcPnWqKib9Jgmqzj",

  // Red (para mostrar en UI)
  NETWORK_LABEL: "Localnet via ngrok",
  NETWORK_COLOR: "#f59e0b", // amber — indica red local
} as const;
