import React, { useState, useEffect, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import {
  createClient,
  InstitutionState,
  verifyInstitutionAsPlatformAuthority,
  getPlatformPda,
} from "../lib/credentialClient";

export const InstitutionPanel: React.FC = () => {
  const wallet = useAnchorWallet();
  const client = useMemo(() => wallet ? createClient(wallet) : null, [wallet]);
  const [inst, setInst] = useState<InstitutionState | null>(null);
  const [loading, setLoading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [platformReady, setPlatformReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txSig, setTxSig] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", location: "", publicKeyStr: "", website: "" });
  // Para verificar una institución diferente (como platform authority)
  const [verifyTargetAddress, setVerifyTargetAddress] = useState("");

  const loadInstitution = async () => {
    if (!client || !wallet) return;
    setLoading(true);
    try { setInst(await client.fetchInstitution(wallet.publicKey)); }
    catch { setInst(null); }
    finally { setLoading(false); }
  };

  const checkPlatform = async () => {
    if (!client) return;
    try {
      const [platformPda] = getPlatformPda();
      await client.program.account.platformConfig.fetch(platformPda);
      setPlatformReady(true);
    } catch { setPlatformReady(false); }
  };

  useEffect(() => {
    checkPlatform();
    loadInstitution();
  }, [client]);

  const handleInitPlatform = async () => {
    if (!client) return;
    setInitializing(true); setError(null); setTxSig(null);
    try {
      const sig = await client.initializePlatform();
      setTxSig(sig);
      setPlatformReady(true);
    } catch (e: any) { setError(e.message); }
    finally { setInitializing(false); }
  };

  const handleRegister = async () => {
    if (!client || !wallet) return;
    setRegistering(true); setError(null); setTxSig(null);
    try {
      const sig = await client.registerInstitution({
        name: form.name, location: form.location,
        publicKeyStr: form.publicKeyStr || wallet.publicKey.toBase58(),
        website: form.website,
      });
      setTxSig(sig);
      await loadInstitution();
    } catch (e: any) { setError(e.message); }
    finally { setRegistering(false); }
  };

  const handleVerify = async (targetAddress?: string) => {
    if (!client) return;
    setVerifying(true); setError(null); setTxSig(null);
    try {
      // Si se pasa una dirección diferente, verificar esa institución
      const instAuthority = targetAddress
        ? new PublicKey(targetAddress)
        : undefined;
      const sig = await verifyInstitutionAsPlatformAuthority(client, instAuthority);
      setTxSig(sig);
      await loadInstitution();
    } catch (e: any) { setError(e.message); }
    finally { setVerifying(false); }
  };

  if (!wallet) return <div className="connect-prompt">Conecta tu wallet para gestionar tu institución.</div>;
  if (loading) return <div className="loading-state"><div className="spinner-large" /></div>;

  return (
    <div>
      {/* ── Banner: Platform no inicializada ── */}
      {!platformReady && (
        <div className="info-box" style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>⚠ La plataforma no está inicializada.</span>
          <button className="submit-btn" onClick={handleInitPlatform}
            disabled={initializing} style={{ marginLeft: 16, whiteSpace: "nowrap" }}>
            {initializing ? <span className="spinner" /> : "Inicializar Plataforma"}
          </button>
        </div>
      )}

      {/* ── Verificar institución ajena (como platform authority) ── */}
      {platformReady && (
        <div className="institution-card" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12, fontFamily: "var(--font-serif, serif)", fontSize: 16 }}>
            🏛️ Verificar otra institución (Platform Authority)
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 12 }}>
            Si otra wallet registró una institución, ingresa su dirección pública para verificarla.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              type="text"
              placeholder="Dirección wallet de la institución a verificar"
              value={verifyTargetAddress}
              onChange={(e) => setVerifyTargetAddress(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="submit-btn"
              onClick={() => handleVerify(verifyTargetAddress)}
              disabled={verifying || !verifyTargetAddress}
              style={{ whiteSpace: "nowrap" }}>
              {verifying ? <span className="spinner" /> : "Verificar"}
            </button>
          </div>
        </div>
      )}

      {/* ── Institución propia registrada ── */}
      {inst ? (
        <div className="institution-card">
          <div className={`inst-status ${inst.isVerified ? "verified" : "pending"}`}>
            {inst.isVerified ? "✓ Institución Verificada" : "⏳ Verificación Pendiente"}
          </div>
          <h2>{inst.name}</h2>
          <div className="meta-grid">
            {[
              ["Ubicación",             inst.location],
              ["Sitio Web",             inst.website],
              ["Credenciales Emitidas", String(inst.credentialsIssued)],
              ["Registrada",            new Date(inst.createdAt * 1000).toLocaleDateString("es-ES")],
              ["Wallet",                inst.address.toBase58().slice(0, 20) + "…"],
            ].map(([label, value]) => (
              <div className="meta-row" key={label}>
                <span className="meta-label">{label}</span>
                <span className="meta-value">{value}</span>
              </div>
            ))}
          </div>
          {!inst.isVerified && platformReady && (
            <>
              <div className="info-box" style={{ margin: "16px 0" }}>
                Eres la <strong>platform authority</strong> — puedes verificar tu propia institución.
              </div>
              <button className="submit-btn" onClick={() => handleVerify()}
                disabled={verifying} style={{ width: "100%" }}>
                {verifying ? <span className="spinner" /> : "✓ Verificar como Platform Authority"}
              </button>
            </>
          )}
        </div>
      ) : (
        /* ── Formulario de registro ── */
        <div className="register-institution">
          <h2>Registrar Institución</h2>
          <p>Regístrate para comenzar a emitir credenciales verificables en Solana.</p>
          <div className="form-grid">
            {[
              { key: "name",         label: "Nombre de la Institución",        placeholder: "Universidad Tecnológica",   full: true  },
              { key: "location",     label: "Ubicación",                        placeholder: "La Paz, Bolivia",           full: false },
              { key: "website",      label: "Sitio Web",                        placeholder: "https://utech.edu.bo",      full: false },
              { key: "publicKeyStr", label: "Clave Pública de Firma (Ed25519)", placeholder: "Dejar vacío = usar wallet", full: true  },
            ].map(({ key, label, placeholder, full }) => (
              <label key={key} className={full ? "full-width" : ""}>
                {label}
                <input type="text" placeholder={placeholder}
                  value={(form as any)[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
              </label>
            ))}
          </div>
          <button className="submit-btn" onClick={handleRegister}
            disabled={registering || !form.name || !platformReady}>
            {registering ? <span className="spinner" /> : "Registrar Institución"}
          </button>
          {!platformReady && (
            <p style={{ color: "var(--warning)", fontSize: 12, marginTop: 8 }}>
              ⚠ Inicializa la plataforma primero.
            </p>
          )}
        </div>
      )}

      {/* ── Feedback ── */}
      {error && <div className="error-box" style={{ marginTop: 12 }}>⚠ {error}</div>}
      {txSig && (
        <div className="success-box" style={{ marginTop: 12 }}>
          ✓ ¡Transacción confirmada!{" "}
          <a href={`https://explorer.solana.com/tx/${txSig}?cluster=custom&customUrl=${encodeURIComponent("http://localhost:8899")}`}
            target="_blank" rel="noreferrer">Ver en Explorer ↗</a>
        </div>
      )}
    </div>
  );
};

export default InstitutionPanel;
