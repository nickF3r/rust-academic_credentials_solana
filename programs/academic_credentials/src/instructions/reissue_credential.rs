use anchor_lang::prelude::*;
use crate::{
    ReissueCredential,
    events::CredentialReissued,
    state::{CredentialStatus, IssueCredentialParams},
};

pub fn handler(ctx: Context<ReissueCredential>, params: IssueCredentialParams) -> Result<()> {
    let clock = Clock::get()?;
    let old_id = ctx.accounts.old_credential.id;

    // Leer institution ANTES de tomar referencias mutables
    let inst_pubkey = ctx.accounts.institution.address;
    let inst_pubkey_str = ctx.accounts.institution.public_key.clone();
    let recipient_key = ctx.accounts.recipient.key();

    // Revocar credencial anterior
    ctx.accounts.old_credential.status = CredentialStatus::Revoked;

    // Incrementar contador
    ctx.accounts.institution.credentials_issued += 1;

    // Escribir nueva credencial
    let cred = &mut ctx.accounts.new_credential;
    cred.id = params.credential_id;
    cred.issuer = inst_pubkey;
    cred.recipient = recipient_key;
    cred.credential_type = params.credential_type.clone();
    cred.program_name = params.program_name.clone();
    cred.grade = params.grade.clone();
    cred.issue_date = params.issue_date;
    cred.expiry_date = params.expiry_date;
    cred.document_hash = params.document_hash.clone();
    cred.document_uri = params.document_uri.clone();
    cred.issuer_signature = params.issuer_signature.clone();
    cred.status = CredentialStatus::Valid;
    cred.public_key_issuer = inst_pubkey_str;
    cred.previous_credential_id = Some(old_id);
    cred.bump = ctx.bumps.new_credential;

    emit!(CredentialReissued {
        old_credential_id: old_id,
        new_credential_id: cred.id,
        issuer: cred.issuer,
        recipient: cred.recipient,
        timestamp: clock.unix_timestamp,
    });

    msg!("Credential #{} reemitida (reemplaza #{})", cred.id, old_id);
    Ok(())
}
