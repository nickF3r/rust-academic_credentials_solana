import { useState } from "react";
import dynamic from "next/dynamic";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { CONFIG } from "../config";

const CredentialVerifier = dynamic(() => import("./CredentialVerifier"), { ssr: false });
const IssueCredentialForm = dynamic(() => import("./IssueCredentialForm"), { ssr: false });
const InstitutionPanel    = dynamic(() => import("./InstitutionPanel"),    { ssr: false });
const MyCredentials       = dynamic(() => import("./MyCredentials"),       { ssr: false });

type Tab = "verify" | "issue" | "institution" | "my-credentials";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "verify",          label: "Verificar",    icon: "🔍" },
  { id: "issue",           label: "Emitir",        icon: "📜" },
  { id: "institution",     label: "Institución",   icon: "🏛️" },
  { id: "my-credentials",  label: "Mi Wallet",     icon: "🎓" },
];

const SUBTITLES: Record<Tab, string> = {
  "verify":         "Verifica la autenticidad de cualquier credencial on-chain",
  "issue":          "Emite una nueva credencial a un estudiante o destinatario",
  "institution":    "Registra o administra tu institución",
  "my-credentials": "Visualiza las credenciales en tu wallet",
};

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("verify");

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">⬡</span>
          <span className="brand-name">AcadChain</span>
        </div>

        <nav className="sidebar-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`nav-item ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <span className="nav-icon">{t.icon}</span>
              <span className="nav-label">{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <WalletMultiButton />
          <p className="network-badge" style={{ color: CONFIG.NETWORK_COLOR }}>
            ● {CONFIG.NETWORK_LABEL}
          </p>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">
            {TABS.find((t) => t.id === tab)?.icon}{" "}
            {TABS.find((t) => t.id === tab)?.label}
          </h1>
          <p className="page-subtitle">{SUBTITLES[tab]}</p>
        </div>

        <div className="page-body">
          {tab === "verify"         && <CredentialVerifier />}
          {tab === "issue"          && <IssueCredentialForm />}
          {tab === "institution"    && <InstitutionPanel />}
          {tab === "my-credentials" && <MyCredentials />}
        </div>
      </main>
    </div>
  );
}
