use anchor_lang::prelude::*;

#[account]
pub struct RevocationList {
    pub id: u64,
    pub institution: Pubkey,
    pub revoked_credential_ids: Vec<u64>,
    pub last_updated: i64,
    pub bump: u8,
}