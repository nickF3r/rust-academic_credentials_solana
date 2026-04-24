use anchor_lang::prelude::*;

#[event]
pub struct InstitutionRegistered {
    pub address: Pubkey,
    pub name: String,
    pub location: String,
    pub timestamp: i64,
}

#[event]
pub struct InstitutionVerified {
    pub address: Pubkey,
    pub verified_by: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct CredentialIssued {
    pub credential_id: u64,
    pub issuer: Pubkey,
    pub recipient: Pubkey,
    pub credential_type: String,
    pub program_name: String,
    pub issue_date: i64,
    pub expiry_date: i64,
    pub document_hash: String,
    pub document_uri: String,
}

#[event]
pub struct CredentialVerified {
    pub credential_id: u64,
    pub issuer: Pubkey,
    pub recipient: Pubkey,
    pub status: String,
    pub is_expired: bool,
    pub timestamp: i64,
}

#[event]
pub struct CredentialRevoked {
    pub credential_id: u64,
    pub issuer: Pubkey,
    pub recipient: Pubkey,
    pub reason: String,
    pub timestamp: i64,
}

#[event]
pub struct CredentialReissued {
    pub old_credential_id: u64,
    pub new_credential_id: u64,
    pub issuer: Pubkey,
    pub recipient: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct RevocationListUpdated {
    pub institution: Pubkey,
    pub total_revoked: u64,
    pub timestamp: i64,
}
