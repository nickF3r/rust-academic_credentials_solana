import React, { useState, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { createClient, VerificationResult } from "../lib/credentialClient";
import { buildVerifyUrl, statusColor } from "../lib/credentialUtils";

export const MyCredentials: React.FC = () => {
  const wallet = useAnchorWallet();
  const client = useMemo(() => wallet ? createClient(wallet) : null, [wallet]);
  const [issuerInput, setIssuerInput] = useState("");
  const [idInput, setIdInput] = useState("");
  const [results, setResults] = useState<VerificationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLookup = async () => {
    if (!client || !issuerInput || !idInput) return;
    setLoading(true); setError(null);
    try {
      const res = await client.verifyCredential(new PublicKey(issuerInput), parseInt(idInput));
      if (res.found) setResults((prev) => prev.find((r) => r.credential?.id === res.credential?.id) ? prev : [res, ...prev]);
      else setError("Credencial no encontrada.");
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  if (!wallet) return <div className="connect-prompt">Conecta tu wallet para ver tus credenciales.</div>;

  return (
    <div className="my-credentials">
      <div className="lookup-bar">
        <input type="text" placeholder="Dirección del emisor" value={issuerInput} onChange={(e) => setIssuerInput(e.target.value)} />
        <input type="number" placeholder="ID de credencial" value={idInput} onChange={(e) => setIdInput(e.target.value)} />
        <button className="verify-btn" onClick={handleLookup} disabled={loading}>
          {loading ? <span className="spinner" /> : "Cargar"}
        </button>
      </div>
      {error && <div className="error-box">⚠ {error}</div>}
      {results.length === 0 && <div className="empty-state"><span style={{ fontSize: 48 }}>🎓</span><p>Ingresa una dirección emisora e ID para cargar tus credenciales.</p></div>}
      <div className="credentials-grid">
        {results.map((r) => r.credential && <CredentialCard key={r.credential.id} result={r} />)}
      </div>
    </div>
  );
};

const CredentialCard: React.FC<{ result: VerificationResult }> = ({ result }) => {
  const cred = result.credential!;
  const color = statusColor(cred.status, result.isExpired);
  const emoji: Record<string, string> = { Diploma: "🎓", Badge: "🏅", Certificate: "📜", Transcript: "📋", Recognition: "🏆" };
  return (
    <div className="credential-card" style={{ borderColor: color }}>
      <div className="card-header" style={{ background: color }}>
        <span className="card-type-icon">{emoji[cred.credentialType] ?? "📄"}</span>
        <span className="card-status">{result.isValid ? "VÁLIDA" : cred.status.toUpperCase()}</span>
      </div>
      <div className="card-body">
        <p className="card-type">{cred.credentialType}</p>
        <h3 className="card-title">{cred.programName}</h3>
        {cred.grade && <p className="card-grade">Nota: {cred.grade}</p>}
        <p className="card-date">Emitida: {new Date(cred.issueDate * 1000).toLocaleDateString("es-ES")}</p>
        {result.institution && <p className="card-institution">{result.institution.name}</p>}
        <div className="card-actions">
          <a className="card-link" href={buildVerifyUrl(cred.issuer.toBase58(), cred.id)} target="_blank" rel="noreferrer">Compartir ↗</a>
          {cred.documentUri && <a className="card-link" href={cred.documentUri} target="_blank" rel="noreferrer">Documento ↗</a>}
        </div>
      </div>
    </div>
  );
};

export default MyCredentials;
