use anchor_lang::prelude::*;
use crate::{VerifyCredential, events::CredentialVerified, state::CredentialStatus};

pub fn handler(ctx: Context<VerifyCredential>) -> Result<()> {
    let cred = &ctx.accounts.credential;
    let clock = Clock::get()?;

    let is_expired = cred.expiry_date != 0 && clock.unix_timestamp > cred.expiry_date;

    let status_str = match (&cred.status, is_expired) {
        (CredentialStatus::Valid, true)  => "Expired",
        (CredentialStatus::Valid, false) => "Valid",
        (CredentialStatus::Revoked, _)   => "Revoked",
        (CredentialStatus::Expired, _)   => "Expired",
        (CredentialStatus::Suspended, _) => "Suspended",
    };

    emit!(CredentialVerified {
        credential_id: cred.id,
        issuer: cred.issuer,
        recipient: cred.recipient,
        status: status_str.to_string(),
        is_expired,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Credential #{} — status: {} | expired: {}",
        cred.id, status_str, is_expired
    );
    Ok(())
}
