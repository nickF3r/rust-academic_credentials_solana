import type { NextPage } from "next";
import Head from "next/head";
import { useState } from "react";
import dynamic from "next/dynamic";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";

// Dynamic imports to avoid SSR issues with wallet/web3
const CredentialVerifier = dynamic(
  () => import("../components/CredentialVerifier"),
  { ssr: false }
);
const IssueCredentialForm = dynamic(
  () => import("../components/IssueCredentialForm"),
  { ssr: false }
);
const InstitutionPanel = dynamic(
  () => import("../components/InstitutionPanel"),
  { ssr: false }
);
const MyCredentials = dynamic(
  () => import("../components/MyCredentials"),
  { ssr: false }
);

type Tab = "verify" | "issue" | "institution" | "my-credentials";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "verify",      label: "Verify",       icon: "🔍" },
  { id: "issue",       label: "Issue",         icon: "📜" },
  { id: "institution", label: "Institution",   icon: "🏛️" },
  { id: "my-credentials", label: "My Wallet",  icon: "🎓" },
];

const Home: NextPage = () => {
  const [tab, setTab] = useState<Tab>("verify");

  return (
    <>
      <Head>
        <title>AcadChain — Decentralized Academic Credentials</title>
        <meta
          name="description"
          content="Issue, sign and verify academic credentials on Solana"
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="app-layout">
        {/* Sidebar */}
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
            <p className="network-badge">Solana Devnet</p>
          </div>
        </aside>

        {/* Main content */}
        <main className="main-content">
          <div className="page-header">
            <h1 className="page-title">
              {TABS.find((t) => t.id === tab)?.icon}{" "}
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
            <p className="page-subtitle">
              {tab === "verify" && "Verify any credential's authenticity on-chain"}
              {tab === "issue" && "Issue a new credential to a student or recipient"}
              {tab === "institution" && "Register or manage your institution"}
              {tab === "my-credentials" && "View credentials in your wallet"}
            </p>
          </div>

          <div className="page-body">
            {tab === "verify"      && <CredentialVerifier />}
            {tab === "issue"       && <IssueCredentialForm />}
            {tab === "institution" && <InstitutionPanel />}
            {tab === "my-credentials" && <MyCredentials />}
          </div>
        </main>
      </div>
    </>
  );
};

export default Home;
