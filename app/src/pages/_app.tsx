import type { AppProps } from "next/app";
import { useMemo } from "react";
import dynamic from "next/dynamic";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { BackpackWalletAdapter } from "@solana/wallet-adapter-backpack";
import { PhantomWalletAdapter, SolflareWalletAdapter } from "@solana/wallet-adapter-wallets";
import { CONFIG } from "../config";

import "@solana/wallet-adapter-react-ui/styles.css";
import "../styles/globals.css";

// Deshabilitar SSR para evitar hydration mismatch
const WalletModalProviderDynamic = dynamic(
  () => import("@solana/wallet-adapter-react-ui").then((m) => m.WalletModalProvider),
  { ssr: false }
);

export default function App({ Component, pageProps }: AppProps) {
  const endpoint = CONFIG.RPC_ENDPOINT;

  const wallets = useMemo(
    () => [
      new BackpackWalletAdapter(),
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider
      endpoint={endpoint}
      config={{
        wsEndpoint: CONFIG.WS_ENDPOINT,
        commitment: "confirmed",
        httpHeaders: { "ngrok-skip-browser-warning": "true" },
      }}
    >
      <WalletProvider wallets={wallets} autoConnect={false}>
        <WalletModalProviderDynamic>
          <Component {...pageProps} />
        </WalletModalProviderDynamic>
      </WalletProvider>
    </ConnectionProvider>
  );
}
