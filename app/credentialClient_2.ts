import {
  Connection,
  PublicKey,
  Commitment,
} from "@solana/web3.js";
import {
  AnchorProvider,
  Program,
  setProvider,
  BN,
} from "@coral-xyz/anchor";
import { CONFIG } from "../config";

// IDL y tipos — copiar desde target/ tras anchor build
// import type { AcademicCredentials } from "../target/types/academic_credentials";
// import IDL from "../target/idl/academic_credentials.json";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CredentialType =
  | "Diploma"
  | "Badge"
  | "Certificate"
  | "Transcript"
  | "Recognition";

export type CredentialStatus = "Valid" | "Revoked" | "Expired" | "Suspended";

export interface InstitutionState {
  address: PublicKey;
  name: string;
  location: string;
  publicKey: string;
  website: string;
  isVerified: boolean;
  createdAt: number;
  credentialsIssued: number;
}

export interface CredentialState {
  id: number;
  issuer: PublicKey;
  recipient: PublicKey;
  credentialType: CredentialType;
  programName: string;
  grade: string;
  issueDate: number;
  expiryDate: number;
  documentHash: string;
  documentUri: string;
  issuerSignature: string;
  status: CredentialStatus;
  publicKeyIssuer: string;
  previousCredentialId: number | null;
}

export interface IssueCredentialParams {
  credentialId: number;
  credentialType: CredentialType;
  programName: string;
  grade: string;
  issueDate: number;
  expiryDate: number;
  documentHash: string;
  documentUri: string;
  issuerSignature: string;
}

export interface VerificationResult {
  found: boolean;
  credential?: CredentialState;
  institution?: InstitutionState;
  isExpired: boolean;
  isRevoked: boolean;
  isValid: boolean;
  verifiedAt: Date;
}

// ─── PDA helpers ──────────────────────────────────────────────────────────────

const PROGRAM_ID = new PublicKey(CONFIG.PROGRAM_ID);

export function getInstitutionPda(authority: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("institution"), authority.toBuffer()],
    PROGRAM_ID
  );
}

export function getPlatformPda(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("platform")],
    PROGRAM_ID
  );
}

export function getCredentialPda(
  institution: PublicKey,
  credentialId: number
): [PublicKey, number] {
  const idBuf = Buffer.alloc(8);
  idBuf.writeBigUInt64LE(BigInt(credentialId));
  return PublicKey.findProgramAddressSync(
    [Buffer.from("credential"), institution.toBuffer(), idBuf],
    PROGRAM_ID
  );
}

export function getRevocationListPda(institution: PublicKey): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("revocation"), institution.toBuffer()],
    PROGRAM_ID
  );
}

// ─── Connection factory ───────────────────────────────────────────────────────

export function createConnection(commitment: Commitment = "confirmed"): Connection {
  return new Connection(CONFIG.RPC_ENDPOINT, {
    commitment,
    wsEndpoint: CONFIG.WS_ENDPOINT,
    httpHeaders: { "ngrok-skip-browser-warning": "true" },
  });
}

// ─── CredentialClient ─────────────────────────────────────────────────────────

export class CredentialClient {
  program: Program<any>;
  provider: AnchorProvider;
  programId: PublicKey;

  constructor(provider: AnchorProvider, idl: any) {
    this.provider = provider;
    this.programId = PROGRAM_ID;
    this.program = new Program(idl, provider);
    setProvider(provider);
  }

  // ── Platform ───────────────────────────────────────────────────────────────

  async initializePlatform(): Promise<string> {
    const [platformPda] = getPlatformPda();
    return this.program.methods
      .initializePlatform()
      .accounts({
        platformConfig: platformPda,
        authority: this.provider.wallet.publicKey,
      })
      .rpc();
  }

  // ── Institution ────────────────────────────────────────────────────────────

  async registerInstitution(params: {
    name: string;
    location: string;
    publicKeyStr: string;
    website: string;
  }): Promise<string> {
    const authority = this.provider.wallet.publicKey;
    const [institutionPda] = getInstitutionPda(authority);
    return this.program.methods
      .registerInstitution(params.name, params.location, params.publicKeyStr, params.website)
      .accounts({ institution: institutionPda, payer: authority })
      .rpc();
  }

  async fetchInstitution(authority: PublicKey): Promise<InstitutionState | null> {
    const [pda] = getInstitutionPda(authority);
    try {
      const raw = await this.program.account.institution.fetch(pda);
      return {
        address: raw.address,
        name: raw.name,
        location: raw.location,
        publicKey: raw.publicKey,
        website: raw.website,
        isVerified: raw.isVerified,
        createdAt: raw.createdAt.toNumber(),
        credentialsIssued: raw.credentialsIssued.toNumber(),
      };
    } catch { return null; }
  }

  // ── Credentials ────────────────────────────────────────────────────────────

  async issueCredential(recipient: PublicKey, params: IssueCredentialParams): Promise<string> {
    const issuer = this.provider.wallet.publicKey;
    const [institutionPda] = getInstitutionPda(issuer);
    const [credentialPda] = getCredentialPda(institutionPda, params.credentialId);

    return this.program.methods
      .issueCredential({
        credentialId: new BN(params.credentialId),
        credentialType: this.toAnchorEnum(params.credentialType),
        programName: params.programName,
        grade: params.grade,
        issueDate: new BN(params.issueDate),
        expiryDate: new BN(params.expiryDate),
        documentHash: params.documentHash,
        documentUri: params.documentUri,
        issuerSignature: params.issuerSignature,
      })
      .accounts({
        credential: credentialPda,
        institution: institutionPda,
        recipient,
        issuerSigner: issuer,
      })
      .rpc();
  }

  async fetchCredential(institutionAuthority: PublicKey, credentialId: number): Promise<CredentialState | null> {
    const [instPda] = getInstitutionPda(institutionAuthority);
    const [credPda] = getCredentialPda(instPda, credentialId);
    try {
      const raw = await this.program.account.credential.fetch(credPda);
      return this.mapCredential(raw);
    } catch { return null; }
  }

  async verifyCredential(institutionAuthority: PublicKey, credentialId: number): Promise<VerificationResult> {
    const now = Date.now() / 1000;
    const credential = await this.fetchCredential(institutionAuthority, credentialId);
    const institution = await this.fetchInstitution(institutionAuthority);

    if (!credential) {
      return { found: false, isExpired: false, isRevoked: false, isValid: false, verifiedAt: new Date() };
    }

    const isExpired = credential.expiryDate !== 0 && now > credential.expiryDate;
    const isRevoked = credential.status === "Revoked";
    const isValid = !isExpired && !isRevoked && credential.status !== "Suspended";

    return {
      found: true,
      credential,
      institution: institution ?? undefined,
      isExpired,
      isRevoked,
      isValid,
      verifiedAt: new Date(),
    };
  }

  async revokeCredential(credentialId: number, reason: string): Promise<string> {
    const issuer = this.provider.wallet.publicKey;
    const [instPda] = getInstitutionPda(issuer);
    const [credPda] = getCredentialPda(instPda, credentialId);
    return this.program.methods
      .revokeCredential(reason)
      .accounts({ credential: credPda, institution: instPda, issuer })
      .rpc();
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private toAnchorEnum(type: CredentialType): any {
    return { [type.toLowerCase()]: {} };
  }

  private mapCredential(raw: any): CredentialState {
    const typeKey = Object.keys(raw.credentialType)[0];
    const statusKey = Object.keys(raw.status)[0];
    const typeMap: Record<string, CredentialType> = {
      diploma: "Diploma", badge: "Badge", certificate: "Certificate",
      transcript: "Transcript", recognition: "Recognition",
    };
    const statusMap: Record<string, CredentialStatus> = {
      valid: "Valid", revoked: "Revoked", expired: "Expired", suspended: "Suspended",
    };
    return {
      id: (raw.id as BN).toNumber(),
      issuer: raw.issuer,
      recipient: raw.recipient,
      credentialType: typeMap[typeKey] ?? "Certificate",
      programName: raw.programName,
      grade: raw.grade,
      issueDate: (raw.issueDate as BN).toNumber(),
      expiryDate: (raw.expiryDate as BN).toNumber(),
      documentHash: raw.documentHash,
      documentUri: raw.documentUri,
      issuerSignature: raw.issuerSignature,
      status: statusMap[statusKey] ?? "Valid",
      publicKeyIssuer: raw.publicKeyIssuer,
      previousCredentialId: raw.previousCredentialId
        ? (raw.previousCredentialId as BN).toNumber()
        : null,
    };
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createCredentialClient(
  wallet: AnchorProvider["wallet"],
  idl: any,
  commitment: Commitment = "confirmed"
): CredentialClient {
  const connection = createConnection(commitment);
  const provider = new AnchorProvider(connection, wallet, { commitment });
  return new CredentialClient(provider, idl);
}
