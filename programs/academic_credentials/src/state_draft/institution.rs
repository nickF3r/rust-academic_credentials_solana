use anchor_lang::prelude::*;

#[account]
pub struct Institution {
    pub address: Pubkey,
    pub name: String,
    pub location: String,
    pub public_key: String,
    pub is_verified: bool,
    pub created_at: i64,
    pub bump: u8,
}