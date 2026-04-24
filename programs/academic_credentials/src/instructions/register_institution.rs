use anchor_lang::prelude::*;
use crate::{RegisterInstitution, events::InstitutionRegistered, errors::CredentialError, state::Institution};

pub fn handler(
    ctx: Context<RegisterInstitution>,
    name: String,
    location: String,
    public_key_str: String,
    website: String,
) -> Result<()> {
    require!(name.len() <= Institution::MAX_NAME, CredentialError::StringTooLong);
    require!(location.len() <= Institution::MAX_LOCATION, CredentialError::StringTooLong);
    require!(public_key_str.len() <= Institution::MAX_PUBKEY, CredentialError::StringTooLong);
    require!(website.len() <= Institution::MAX_WEBSITE, CredentialError::StringTooLong);

    let inst = &mut ctx.accounts.institution;
    let clock = Clock::get()?;

    inst.address = ctx.accounts.payer.key();
    inst.name = name.clone();
    inst.location = location.clone();
    inst.public_key = public_key_str;
    inst.website = website;
    inst.is_verified = false;
    inst.created_at = clock.unix_timestamp;
    inst.credentials_issued = 0;
    inst.bump = ctx.bumps.institution;

    emit!(InstitutionRegistered {
        address: inst.address,
        name,
        location,
        timestamp: clock.unix_timestamp,
    });

    msg!("Institution registered: {}", inst.name);
    Ok(())
}
