use anchor_lang::prelude::*;

// ─── Enums ────────────────────────────────────────────────────────────────────

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum CredentialStatus {
    Valid,
    Revoked,
    Expired,
    Suspended,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum CredentialType {
    Diploma,
    Badge,
    Certificate,
    Transcript,
    Recognition,
}

impl CredentialType {
    pub fn as_str(&self) -> &str {
        match self {
            CredentialType::Diploma => "Diploma",
            CredentialType::Badge => "Badge",
            CredentialType::Certificate => "Certificate",
            CredentialType::Transcript => "Transcript",
            CredentialType::Recognition => "Recognition",
        }
    }
}

// ─── Institution ─────────────────────────────────────────────────────────────

/// Represents a verified academic or professional institution
#[account]
pub struct Institution {
    /// The institution's Solana wallet address
    pub address: Pubkey,
    /// Full legal name
    pub name: String,          // max 100
    /// City, Country
    pub location: String,      // max 100
    /// Ed25519 public key used to sign credentials (base58)
    pub public_key: String,    // max 88
    /// Website URL
    pub website: String,       // max 100
    /// Whether the platform authority has verified this institution
    pub is_verified: bool,
    /// Unix timestamp of registration
    pub created_at: i64,
    /// Total credentials issued
    pub credentials_issued: u64,
    pub bump: u8,
}

impl Institution {
    pub const MAX_NAME: usize = 100;
    pub const MAX_LOCATION: usize = 100;
    pub const MAX_PUBKEY: usize = 88;
    pub const MAX_WEBSITE: usize = 100;

    pub const LEN: usize = 8          // discriminator
        + 32                           // address
        + 4 + Self::MAX_NAME           // name
        + 4 + Self::MAX_LOCATION       // location
        + 4 + Self::MAX_PUBKEY         // public_key
        + 4 + Self::MAX_WEBSITE        // website
        + 1                            // is_verified
        + 8                            // created_at
        + 8                            // credentials_issued
        + 1;                           // bump
}

// ─── Credential ───────────────────────────────────────────────────────────────

/// A single on-chain credential (diploma, badge, certificate, etc.)
#[account]
pub struct Credential {
    /// Sequential ID per institution
    pub id: u64,
    /// Institution that issued this credential
    pub issuer: Pubkey,
    /// Student / recipient wallet
    pub recipient: Pubkey,
    /// Type of credential
    pub credential_type: CredentialType,
    /// Human-readable program / course name
    pub program_name: String,      // max 150
    /// Optional grade / score
    pub grade: String,             // max 20, empty if N/A
    /// Unix timestamp of issuance
    pub issue_date: i64,
    /// Unix timestamp of expiry (0 = never expires)
    pub expiry_date: i64,
    /// SHA-256 hash of the full credential JSON document
    pub document_hash: String,     // max 64 (hex-encoded sha256)
    /// IPFS CID or Arweave URL of the off-chain JSON document
    pub document_uri: String,      // max 150
    /// Ed25519 signature of document_hash by issuer
    pub issuer_signature: String,  // max 128
    /// Current validity status
    pub status: CredentialStatus,
    /// Issuer's signing public key (base58) at time of issue
    pub public_key_issuer: String, // max 88
    /// If this credential replaced a previous one
    pub previous_credential_id: Option<u64>,
    pub bump: u8,
}

impl Credential {
    pub const MAX_PROGRAM: usize = 150;
    pub const MAX_GRADE: usize = 20;
    pub const MAX_HASH: usize = 64;
    pub const MAX_URI: usize = 150;
    pub const MAX_SIG: usize = 128;
    pub const MAX_PUBKEY: usize = 88;

    pub const LEN: usize = 8              // discriminator
        + 8                               // id
        + 32                              // issuer
        + 32                              // recipient
        + 1 + 4                           // credential_type (enum + padding)
        + 4 + Self::MAX_PROGRAM           // program_name
        + 4 + Self::MAX_GRADE             // grade
        + 8                               // issue_date
        + 8                               // expiry_date
        + 4 + Self::MAX_HASH              // document_hash
        + 4 + Self::MAX_URI               // document_uri
        + 4 + Self::MAX_SIG               // issuer_signature
        + 1 + 4                           // status
        + 4 + Self::MAX_PUBKEY            // public_key_issuer
        + 1 + 8                           // previous_credential_id (Option<u64>)
        + 1;                              // bump
}

// ─── RevocationList ───────────────────────────────────────────────────────────

/// Per-institution revocation list stored on-chain
#[account]
pub struct RevocationList {
    pub institution: Pubkey,
    pub revoked_credential_ids: Vec<u64>, // max 500 entries
    pub last_updated: i64,
    pub bump: u8,
}

impl RevocationList {
    pub const MAX_ENTRIES: usize = 500;

    pub const LEN: usize = 8
        + 32                                    // institution
        + 4 + (8 * Self::MAX_ENTRIES)           // revoked_credential_ids
        + 8                                     // last_updated
        + 1;                                    // bump
}

// ─── Platform Config ──────────────────────────────────────────────────────────

/// Global platform authority account (singleton)
#[account]
pub struct PlatformConfig {
    pub authority: Pubkey,
    pub total_institutions: u64,
    pub total_credentials: u64,
    pub bump: u8,
}

impl PlatformConfig {
    pub const LEN: usize = 8 + 32 + 8 + 8 + 1;
}

// ─── Params ───────────────────────────────────────────────────────────────────

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct IssueCredentialParams {
    pub credential_id: u64,
    pub credential_type: CredentialType,
    pub program_name: String,
    pub grade: String,
    pub issue_date: i64,
    pub expiry_date: i64,
    pub document_hash: String,
    pub document_uri: String,
    pub issuer_signature: String,
}
