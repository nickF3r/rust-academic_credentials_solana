use anchor_lang::prelude::*;
use crate::InitializePlatform;

pub fn handler(ctx: Context<InitializePlatform>) -> Result<()> {
    let config = &mut ctx.accounts.platform_config;
    config.authority = ctx.accounts.authority.key();
    config.total_institutions = 0;
    config.total_credentials = 0;
    config.bump = ctx.bumps.platform_config;

    msg!("Platform inicializada. Authority: {}", config.authority);
    Ok(())
}
