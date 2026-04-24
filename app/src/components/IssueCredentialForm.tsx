import React, { useState, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { createClient, CredentialType, IssueCredentialParams } from "../lib/credentialClient";
import { sha256Hex, buildOpenBadgeJSON } from "../lib/credentialUtils";

const CREDENTIAL_TYPES: CredentialType[] = [
  "Diploma", "Badge", "Certificate", "Transcript", "Recognition",
];

interface FormState {
  recipientAddress: string;
  credentialId: string;
  credentialType: CredentialType;
  programName: string;
  grade: string;
  expiryDate: string;
  documentUri: string;
  issuerSignature: string;
  recipientEmail: string;
}

export const IssueCredentialForm: React.FC = () => {
  const wallet = useAnchorWallet();
  const client = useMemo(() => wallet ? createClient(wallet) : null, [wallet]);

  const [form, setForm] = useState<FormState>({
    recipientAddress: "",
    credentialId: String(Date.now()).slice(-6),
    credentialType: "Certificate",
    programName: "",
    grade: "",
    expiryDate: "",
    documentUri: "",
    issuerSignature: "",
    recipientEmail: "",
  });
  const [loading, setLoading] = useState(false);
  const [txSig, setTxSig] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewJson, setPreviewJson] = useState<string | null>(null);

  const setField = (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handlePreview = () => {
    if (!wallet) return;
    const now = Math.floor(Date.now() / 1000);
    const dummyCred = {
      id: parseInt(form.credentialId),
      issuer: wallet.publicKey,
      recipient: wallet.publicKey,
      credentialType: form.credentialType,
      programName: form.programName || "Nombre del programa",
      grade: form.grade,
      issueDate: now,
      expiryDate: form.expiryDate ? Math.floor(new Date(form.expiryDate).getTime() / 1000) : 0,
      documentHash: sha256Hex(form.programName + form.credentialId),
      documentUri: form.documentUri,
      issuerSignature: form.issuerSignature || "PENDIENTE",
      status: "Valid" as const,
      publicKeyIssuer: wallet.publicKey.toBase58(),
      previousCredentialId: null,
    };
    const dummyInst = {
      address: wallet.publicKey,
      name: "Tu Institución",
      location: "",
      publicKey: wallet.publicKey.toBase58(),
      website: "",
      isVerified: true,
      createdAt: now,
      credentialsIssued: 0,
    };
    setPreviewJson(JSON.stringify(buildOpenBadgeJSON(dummyCred, dummyInst, form.recipientEmail), null, 2));
  };

  const handleSubmit = async () => {
    if (!client || !wallet) return setError("Conecta tu wallet primero.");
    setLoading(true); setError(null); setTxSig(null);
    try {
      const recipient = new PublicKey(form.recipientAddress);
      const now = Math.floor(Date.now() / 1000);
      const canonicalStr = JSON.stringify({
        program: form.programName, type: form.credentialType,
        credentialId: form.credentialId, recipient: form.recipientAddress,
        issuedOn: new Date().toISOString(),
      });
      const documentHash = sha256Hex(canonicalStr);
      const params: IssueCredentialParams = {
        credentialId: parseInt(form.credentialId),
        credentialType: form.credentialType,
        programName: form.programName,
        grade: form.grade,
        issueDate: now,
        expiryDate: form.expiryDate ? Math.floor(new Date(form.expiryDate).getTime() / 1000) : 0,
        documentHash,
        documentUri: form.documentUri,
        issuerSignature: form.issuerSignature,
      };
      const sig = await client.issueCredential(recipient, params);
      setTxSig(sig);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  if (!wallet) return <div className="connect-prompt">Conecta tu wallet para emitir credenciales.</div>;

  return (
    <div className="issue-form">
      <h2>Emitir Nueva Credencial</h2>
      <p>Emite una credencial verificable on-chain en Solana.</p>
      <div className="form-grid">
        <label className="full-width">Dirección Wallet del Destinatario
          <input type="text" placeholder="Clave pública Solana" value={form.recipientAddress} onChange={setField("recipientAddress")} />
        </label>
        <label>Email del Destinatario (Open Badges)
          <input type="email" placeholder="estudiante@example.com" value={form.recipientEmail} onChange={setField("recipientEmail")} />
        </label>
        <label>ID de Credencial (único)
          <input type="number" value={form.credentialId} onChange={setField("credentialId")} />
        </label>
        <label>Tipo de Credencial
          <select value={form.credentialType} onChange={setField("credentialType") as any}>
            {CREDENTIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="full-width">Nombre del Programa / Curso
          <input type="text" placeholder="Máster en Blockchain" value={form.programName} onChange={setField("programName")} />
        </label>
        <label>Nota (opcional)
          <input type="text" placeholder="9.5 / 10" value={form.grade} onChange={setField("grade")} />
        </label>
        <label>Fecha de Vencimiento (vacío = nunca)
          <input type="date" value={form.expiryDate} onChange={setField("expiryDate")} />
        </label>
        <label className="full-width">URI del Documento (IPFS / Arweave)
          <input type="text" placeholder="ipfs://Qm..." value={form.documentUri} onChange={setField("documentUri")} />
        </label>
        <label className="full-width">Firma del Emisor (Ed25519, base58)
          <input type="text" placeholder="Firma base58 del hash del documento" value={form.issuerSignature} onChange={setField("issuerSignature")} />
        </label>
      </div>
      <div className="form-actions">
        <button className="preview-btn" onClick={handlePreview}>Vista Previa JSON</button>
        <button className="submit-btn" onClick={handleSubmit}
          disabled={loading || !form.recipientAddress || !form.programName || !form.issuerSignature}>
          {loading ? <span className="spinner" /> : "Emitir On-Chain"}
        </button>
      </div>
      {error && <div className="error-box">⚠ {error}</div>}
      {txSig && (
        <div className="success-box">
          ✓ ¡Credencial emitida!{" "}
          <a href={`https://explorer.solana.com/tx/${txSig}?cluster=custom&customUrl=${encodeURIComponent("http://localhost:8899")}`}
            target="_blank" rel="noreferrer">Ver en Explorer ↗</a>
        </div>
      )}
      {previewJson && (
        <div className="json-preview">
          <h3>Vista Previa Open Badges v2</h3>
          <pre>{previewJson}</pre>
        </div>
      )}
    </div>
  );
};

export default IssueCredentialForm;
