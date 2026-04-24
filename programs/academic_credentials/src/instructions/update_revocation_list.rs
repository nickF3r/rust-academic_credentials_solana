use anchor_lang::prelude::*;
use crate::{
    UpdateRevocationList,
    events::RevocationListUpdated,
    errors::CredentialError,
    state::RevocationList,
};

pub fn handler(
    ctx: Context<UpdateRevocationList>,
    credential_ids: Vec<u64>,
) -> Result<()> {
    let list = &mut ctx.accounts.revocation_list;
    let clock = Clock::get()?;

    if list.institution == Pubkey::default() {
        list.institution = ctx.accounts.issuer_signer.key();
        list.revoked_credential_ids = Vec::new();
        list.bump = ctx.bumps.revocation_list;
    }

    for id in &credential_ids {
        if !list.revoked_credential_ids.contains(id) {
            require!(
                list.revoked_credential_ids.len() < RevocationList::MAX_ENTRIES,
                CredentialError::RevocationListFull
            );
            list.revoked_credential_ids.push(*id);
        }
    }

    list.last_updated = clock.unix_timestamp;

    emit!(RevocationListUpdated {
        institution: list.institution,
        total_revoked: list.revoked_credential_ids.len() as u64,
        timestamp: clock.unix_timestamp,
    });

    msg!(
        "Revocation list updated: {} total revoked credentials",
        list.revoked_credential_ids.len()
    );
    Ok(())
}
