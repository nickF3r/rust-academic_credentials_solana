use anchor_lang::prelude::*;
use crate::{VerifyInstitution, events::InstitutionVerified};

pub fn handler(ctx: Context<VerifyInstitution>) -> Result<()> {
    let inst = &mut ctx.accounts.institution;
    inst.is_verified = true;

    let clock = Clock::get()?;
    emit!(InstitutionVerified {
        address: inst.address,
        verified_by: ctx.accounts.authority.key(),
        timestamp: clock.unix_timestamp,
    });

    msg!("Institution verified: {}", inst.name);
    Ok(())
}
