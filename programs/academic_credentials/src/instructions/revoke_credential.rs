use anchor_lang::prelude::*;
use crate::{RevokeCredential, events::CredentialRevoked, state::CredentialStatus};

pub fn handler(ctx: Context<RevokeCredential>, reason: String) -> Result<()> {
    let cred = &mut ctx.accounts.credential;
    cred.status = CredentialStatus::Revoked;

    let clock = Clock::get()?;
    emit!(CredentialRevoked {
        credential_id: cred.id,
        issuer: cred.issuer,
        recipient: cred.recipient,
        reason,
        timestamp: clock.unix_timestamp,
    });

    msg!("Credential #{} revoked", cred.id);
    Ok(())
}
