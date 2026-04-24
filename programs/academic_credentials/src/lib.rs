use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod state;
pub mod instructions;

use errors::CredentialError;
use state::*;


declare_id!("CUD9HF8pZEJ6jfQ6U5JbPNDix4V4dcPnWqKib9Jgmqzj");

#[derive(Accounts)]
#[instruction(name: String)]
pub struct RegisterInstitution<'info> {
    #[account(
        init,
        payer = payer,
        space = Institution::LEN,
        seeds = [b"institution", payer.key().as_ref()],
        bump,
    )]
    pub institution: Account<'info, Institution>,

    #[account(mut)]
    pub payer: Signer<'info>,

    pub system_program: Program<'info, System>,
}
// ── InitializePlatform ────────────────────────────────────────────────────────
#[derive(Accounts)]
pub struct InitializePlatform<'info> {
    #[account(
        init,
        payer = authority,
        space = PlatformConfig::LEN,
        seeds = [b"platform"],
        bump,
    )]
    pub platform_config: Account<'info, PlatformConfig>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}
// ── VerifyInstitution ─────────────────────────────────────────────────────────
#[derive(Accounts)]
pub struct VerifyInstitution<'info> {
    #[account(mut)]
    pub institution: Account<'info, Institution>,

    #[account(
        seeds = [b"platform"],
        bump = platform_config.bump,
    )]
    pub platform_config: Account<'info, PlatformConfig>,

    #[account(
        constraint = authority.key() == platform_config.authority
            @ CredentialError::UnauthorizedAuthority
    )]
    pub authority: Signer<'info>,
}

// ── IssueCredential ───────────────────────────────────────────────────────────
#[derive(Accounts)]
#[instruction(params: IssueCredentialParams)]
pub struct IssueCredential<'info> {
    #[account(
        init,
        payer = issuer_signer,
        space = Credential::LEN,
        seeds = [
            b"credential",
            institution.key().as_ref(),
            &params.credential_id.to_le_bytes(),
        ],
        bump,
    )]
    pub credential: Account<'info, Credential>,

    #[account(
        mut,
        seeds = [b"institution", issuer_signer.key().as_ref()],
        bump = institution.bump,
        constraint = institution.is_verified @ CredentialError::InstitutionNotVerified,
        constraint = institution.address == issuer_signer.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub institution: Account<'info, Institution>,

    /// CHECK: recipient is only stored as a Pubkey, never needs to sign
    pub recipient: UncheckedAccount<'info>,

    #[account(mut)]
    pub issuer_signer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// ── VerifyCredential ──────────────────────────────────────────────────────────
#[derive(Accounts)]
pub struct VerifyCredential<'info> {
    pub credential: Account<'info, Credential>,
}

// ── RevokeCredential ──────────────────────────────────────────────────────────
#[derive(Accounts)]
pub struct RevokeCredential<'info> {
    #[account(
        mut,
        constraint = credential.issuer == issuer.key() @ CredentialError::UnauthorizedIssuer,
        constraint = credential.status != CredentialStatus::Revoked @ CredentialError::AlreadyRevoked,
    )]
    pub credential: Account<'info, Credential>,

    #[account(
        mut,
        seeds = [b"institution", issuer.key().as_ref()],
        bump = institution.bump,
    )]
    pub institution: Account<'info, Institution>,

    pub issuer: Signer<'info>,
}

// ── ReissueCredential ─────────────────────────────────────────────────────────
#[derive(Accounts)]
#[instruction(params: IssueCredentialParams)]
pub struct ReissueCredential<'info> {
    #[account(
        init,
        payer = issuer_signer,
        space = Credential::LEN,
        seeds = [
            b"credential",
            institution.key().as_ref(),
            &params.credential_id.to_le_bytes(),
        ],
        bump,
    )]
    pub new_credential: Account<'info, Credential>,

    #[account(
        mut,
        constraint = old_credential.issuer == issuer_signer.key() @ CredentialError::UnauthorizedIssuer,
    )]
    pub old_credential: Account<'info, Credential>,

    #[account(
        mut,
        seeds = [b"institution", issuer_signer.key().as_ref()],
        bump = institution.bump,
        constraint = institution.is_verified @ CredentialError::InstitutionNotVerified,
    )]
    pub institution: Account<'info, Institution>,

    /// CHECK: recipient pubkey stored, not a signer
    pub recipient: UncheckedAccount<'info>,

    #[account(mut)]
    pub issuer_signer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// ── UpdateRevocationList ──────────────────────────────────────────────────────
#[derive(Accounts)]
pub struct UpdateRevocationList<'info> {
    #[account(
        init_if_needed,
        payer = issuer_signer,
        space = RevocationList::LEN,
        seeds = [b"revocation", issuer_signer.key().as_ref()],
        bump,
    )]
    pub revocation_list: Account<'info, RevocationList>,

    #[account(
        seeds = [b"institution", issuer_signer.key().as_ref()],
        bump = institution.bump,
        constraint = institution.is_verified @ CredentialError::InstitutionNotVerified,
    )]
    pub institution: Account<'info, Institution>,

    #[account(mut)]
    pub issuer_signer: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// ─────────────────────────────────────────────────────────────────────────────
// Program dispatch
// ─────────────────────────────────────────────────────────────────────────────

#[program]
pub mod academic_credentials {
    use super::*;
    //crea la cuenta de autoridad global.
    pub fn initialize_platform(ctx: Context<InitializePlatform>) -> Result<()> {
    instructions::initialize_platform::handler(ctx)
    }
    //permite a universidades registrarse.
    pub fn register_institution(
        ctx: Context<RegisterInstitution>,
        name: String,
        location: String,
        public_key_str: String,
        website: String,
    ) -> Result<()> {
        instructions::register_institution::handler(ctx, name, location, public_key_str, website)
    }
    //ejecutada solo por la platform authority para validar instituciones.
    pub fn verify_institution(ctx: Context<VerifyInstitution>) -> Result<()> {
        instructions::verify_institution::handler(ctx)
    }
    //emite una credencial firmada digitalmente.
    pub fn issue_credential(
        ctx: Context<IssueCredential>,
        params: IssueCredentialParams,
    ) -> Result<()> {
        instructions::issue_credential::handler(ctx, params)
    }
    //emite un evento on-chain con el estado actual.
    pub fn verify_credential(ctx: Context<VerifyCredential>) -> Result<()> {
        instructions::verify_credential::handler(ctx)
    }
    //marca una credencial como inválida
    pub fn revoke_credential(ctx: Context<RevokeCredential>, reason: String) -> Result<()> {
        instructions::revoke_credential::handler(ctx, reason)
    }
    //permite corregir o renovar credenciales, invalidando la anterior automáticamente
    pub fn reissue_credential(
        ctx: Context<ReissueCredential>,
        params: IssueCredentialParams,
    ) -> Result<()> {
        instructions::reissue_credential::handler(ctx, params)
    }

    pub fn update_revocation_list(
        ctx: Context<UpdateRevocationList>,
        credential_ids: Vec<u64>,
    ) -> Result<()> {
        instructions::update_revocation_list::handler(ctx, credential_ids)
    }
}
