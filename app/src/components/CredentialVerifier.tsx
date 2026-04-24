import React, { useState, useCallback, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { createClient, VerificationResult } from "../lib/credentialClient";
import { buildVerifyUrl, statusColor } from "../lib/credentialUtils";

interface VerifyForm { issuerAddress: string; credentialId: string; }

export const CredentialVerifier: React.FC = () => {
  const wallet = useAnchorWallet();
  const client = useMemo(() => wallet ? createClient(wallet) : null, [wallet]);
  const [form, setForm] = useState<VerifyForm>({ issuerAddress: "", credentialId: "" });
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = useCallback(async () => {
    if (!client) { setError("Conecta tu wallet para verificar."); return; }
    setLoading(true); setError(null); setResult(null);
    try {
      const issuerPubkey = new PublicKey(form.issuerAddress);
      const credId = parseInt(form.credentialId, 10);
      if (isNaN(credId)) throw new Error("ID de credencial inválido");
      setResult(await client.verifyCredential(issuerPubkey, credId));
    } catch (e: any) {
      setError(e.message ?? "Error al verificar.");
    } finally { setLoading(false); }
  }, [client, form]);

  const badgeColor = result
    ? statusColor(result.credential?.status ?? "Unknown", result.isExpired)
    : "#6B7280";

  return (
    <div className="verifier-root">
      <header className="verifier-header">
        <div className="header-seal">⬡</div>
        <h1>Verificador de Credenciales</h1>
        <p>Verifica cualquier credencial académica en la blockchain de Solana</p>
      </header>

      <div className="verifier-form">
        <label>Dirección del Emisor
          <input type="text" placeholder="Clave pública Solana del emisor"
            value={form.issuerAddress}
            onChange={(e) => setForm((f) => ({ ...f, issuerAddress: e.target.value }))} />
        </label>
        <label>ID de Credencial
          <input type="number" placeholder="1001"
            value={form.credentialId}
            onChange={(e) => setForm((f) => ({ ...f, credentialId: e.target.value }))} />
        </label>
        <button className="verify-btn" onClick={handleVerify}
          disabled={loading || !form.issuerAddress || !form.credentialId}>
          {loading ? <span className="spinner" /> : "Verificar On-Chain"}
        </button>
      </div>

      {error && <div className="error-box">⚠ {error}</div>}

      {result && !result.found && (
        <div className="result-card not-found">
          <span style={{ fontSize: 48 }}>✕</span>
          <h2>Credencial No Encontrada</h2>
          <p>No existe ninguna credencial en la dirección e ID especificados.</p>
        </div>
      )}

      {result?.found && result.credential && (
        <div className="result-card found">
          <div className="status-banner" style={{ background: badgeColor }}>
            <span className="status-icon">{result.isValid ? "✓" : "✕"}</span>
            <span className="status-text">
              {result.isRevoked ? "REVOCADA" : result.isExpired ? "EXPIRADA" : "VÁLIDA Y VERIFICADA"}
            </span>
          </div>
          <div className="credential-body">
            <div className="credential-type-badge">{result.credential.credentialType}</div>
            <h2 className="program-name">{result.credential.programName}</h2>
            {result.credential.grade && <div className="grade-chip">Nota: {result.credential.grade}</div>}
            <div className="meta-grid">
              <MetaRow label="Institución Emisora"
                value={result.institution?.name ?? result.credential.issuer.toBase58()} />
              {result.institution?.location &&
                <MetaRow label="Ubicación" value={result.institution.location} />}
              <MetaRow label="Destinatario"
                value={truncate(result.credential.recipient.toBase58())} />
              <MetaRow label="Fecha de Emisión"
                value={formatDate(result.credential.issueDate)} />
              {result.credential.expiryDate !== 0 && (
                <MetaRow label="Vencimiento"
                  value={formatDate(result.credential.expiryDate)}
                  highlight={result.isExpired} />
              )}
              <MetaRow label="ID Credencial" value={`#${result.credential.id}`} />
              {result.credential.previousCredentialId !== null && (
                <MetaRow label="Reemplaza" value={`#${result.credential.previousCredentialId}`} />
              )}
            </div>
            <div className="hash-section">
              <span className="hash-label">Hash del Documento (SHA-256)</span>
              <code className="hash-value">{result.credential.documentHash}</code>
            </div>
            {result.credential.documentUri && (
              <a className="doc-link" href={result.credential.documentUri}
                target="_blank" rel="noreferrer">Ver Documento Original ↗</a>
            )}
            <div className="share-row">
              <a className="share-link"
                href={buildVerifyUrl(result.credential.issuer.toBase58(), result.credential.id)}
                target="_blank" rel="noreferrer">
                🔗 Compartir Enlace
              </a>
              <span className="verified-at">
                Verificado a las {result.verifiedAt.toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MetaRow: React.FC<{ label: string; value: string; highlight?: boolean }> = ({ label, value, highlight }) => (
  <div className={`meta-row ${highlight ? "meta-highlight" : ""}`}>
    <span className="meta-label">{label}</span>
    <span className="meta-value">{value}</span>
  </div>
);

function formatDate(u: number) {
  return new Date(u * 1000).toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" });
}
function truncate(s: string, len = 20) {
  return s.length <= len ? s : `${s.slice(0, 8)}…${s.slice(-8)}`;
}

export default CredentialVerifier;
