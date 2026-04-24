use anchor_lang::prelude::*;

#[error_code]
pub enum CredentialError {
    #[msg("Institution is not verified by the platform authority.")]
    InstitutionNotVerified,

    #[msg("Credential has already been revoked.")]
    AlreadyRevoked,

    #[msg("Credential has expired.")]
    CredentialExpired,

    #[msg("You are not the issuer of this credential.")]
    UnauthorizedIssuer,

    #[msg("You are not the platform authority.")]
    UnauthorizedAuthority,

    #[msg("Document hash must be a valid SHA-256 hex string (64 chars).")]
    InvalidDocumentHash,

    #[msg("Issuer signature is missing or malformed.")]
    InvalidSignature,

    #[msg("Credential ID already exists for this institution.")]
    DuplicateCredentialId,

    #[msg("Revocation list is full (max 500 entries).")]
    RevocationListFull,

    #[msg("String field exceeds maximum allowed length.")]
    StringTooLong,

    #[msg("Expiry date must be in the future or zero (no expiry).")]
    InvalidExpiryDate,

    #[msg("Credential is valid and has not been revoked.")]
    CredentialIsValid,
}

