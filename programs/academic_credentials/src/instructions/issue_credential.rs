use anchor_lang::prelude::*;
use crate::{
    IssueCredential,
    events::CredentialIssued,
    errors::CredentialError,
    state::{Credential, CredentialStatus, IssueCredentialParams},
};

pub fn handler(ctx: Context<IssueCredential>, params: IssueCredentialParams) -> Result<()> {
    let clock = Clock::get()?;

    require!(params.document_hash.len() == 64, CredentialError::InvalidDocumentHash);
    require!(!params.issuer_signature.is_empty(), CredentialError::InvalidSignature);
    require!(params.program_name.len() <= Credential::MAX_PROGRAM, CredentialError::StringTooLong);
    if params.expiry_date != 0 {
        require!(params.expiry_date > clock.unix_timestamp, CredentialError::InvalidExpiryDate);
    }

    let inst_pubkey = ctx.accounts.institution.address;
    let inst_pubkey_str = ctx.accounts.institution.public_key.clone();
    let recipient_key = ctx.accounts.recipient.key();

    let inst = &mut ctx.accounts.institution;
    inst.credentials_issued = inst.credentials_issued.checked_add(1).unwrap();

    let cred = &mut ctx.accounts.credential;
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
    cred.previous_credential_id = None;
    cred.bump = ctx.bumps.credential;

    emit!(CredentialIssued {
        credential_id: cred.id,
        issuer: cred.issuer,
        recipient: cred.recipient,
        credential_type: params.credential_type.as_str().to_string(),
        program_name: params.program_name,
        issue_date: params.issue_date,
        expiry_date: params.expiry_date,
        document_hash: params.document_hash,
        document_uri: params.document_uri,
    });

    msg!("Credential #{} issued to {}", cred.id, cred.recipient);
    Ok(())
}
