import { createHash } from "crypto";
import { CredentialState, InstitutionState } from "./credentialClient";

// ─── Open Badges v2 JSON ──────────────────────────────────────────────────────

export interface OpenBadgeAssertion {
  "@context": string;
  type: string;
  id: string;
  recipient: {
    type: string;
    identity: string;
    hashed: boolean;
  };
  badge: {
    type: string;
    name: string;
    description: string;
    issuer: {
      type: string;
      name: string;
      id: string;
      url?: string;
    };
  };
  issuedOn: string;
  expires?: string;
  verification: {
    type: string;
    publicKey: string;
    solanaSignature: string;
  };
  evidence?: {
    id: string;
    description: string;
  };
  credentialStatus: string;
  grade?: string;
  solanaCredentialId: number;
  documentHash: string;
}

export function buildOpenBadgeJSON(
  credential: CredentialState,
  institution: InstitutionState,
  recipientEmail: string
): OpenBadgeAssertion {
  const issueDate = new Date(credential.issueDate * 1000).toISOString();
  const expiryDate =
    credential.expiryDate !== 0
      ? new Date(credential.expiryDate * 1000).toISOString()
      : undefined;

  return {
    "@context": "https://w3id.org/openbadges/v2",
    type: "Assertion",
    id: `solana:credential-${credential.id}`,
    recipient: {
      type: "email",
      identity: recipientEmail,
      hashed: false,
    },
    badge: {
      type: "BadgeClass",
      name: credential.programName,
      description: `${credential.credentialType} - ${credential.programName}`,
      issuer: {
        type: "Profile",
        name: institution.name,
        id: credential.issuer.toBase58(),
        url: institution.website,
      },
    },
    issuedOn: issueDate,
    ...(expiryDate && { expires: expiryDate }),
    verification: {
      type: "SolanaSignature",
      publicKey: credential.publicKeyIssuer,
      solanaSignature: credential.issuerSignature,
    },
    ...(credential.documentUri && {
      evidence: {
        id: credential.documentUri,
        description: "Full credential document stored on IPFS/Arweave",
      },
    }),
    credentialStatus: credential.status,
    ...(credential.grade && { grade: credential.grade }),
    solanaCredentialId: credential.id,
    documentHash: credential.documentHash,
  };
}

// ─── Hash helpers ─────────────────────────────────────────────────────────────

export function sha256Hex(data: string): string {
  return createHash("sha256").update(data, "utf8").digest("hex");
}

export function hashCredentialJSON(json: OpenBadgeAssertion): string {
  // Remove verification fields before hashing for reproducibility
  const { verification: _v, documentHash: _d, ...canonical } = json;
  return sha256Hex(JSON.stringify(canonical, Object.keys(canonical).sort()));
}

// ─── QR Code URL ──────────────────────────────────────────────────────────────

export function buildVerifyUrl(
  institutionAddress: string,
  credentialId: number,
  baseUrl = "https://credentials.example.com"
): string {
  return `${baseUrl}/verify?issuer=${institutionAddress}&id=${credentialId}`;
}

// ─── Status badge color ───────────────────────────────────────────────────────

export function statusColor(status: string, isExpired: boolean): string {
  if (isExpired) return "#F59E0B";   // amber
  switch (status) {
    case "Valid":     return "#10B981"; // green
    case "Revoked":   return "#EF4444"; // red
    case "Suspended": return "#6B7280"; // gray
    default:          return "#6B7280";
  }
}
