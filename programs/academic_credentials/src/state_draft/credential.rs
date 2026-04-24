use anchor_lang::prelude::*;

#[account]
pub struct Credential {
    pub id: u64,
    pub issuer: Pubkey,
    pub recipient: Pubkey,
    pub credential_type: String,
    pub program_name: String,
    pub issue_date: i64,
    pub expiry_date: i64,
    pub document_hash: [u8;32],
    pub status: CredentialStatus,
    pub public_key_issuer: String,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq)]
pub enum CredentialStatus {
    Valid,
    Revoked,
    Expired,
}