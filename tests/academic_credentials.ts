import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import { PublicKey, Keypair, SystemProgram } from "@solana/web3.js";
import { assert } from "chai";

describe("academic_credentials", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.AcademicCredentials as Program<any>;
  const authority = provider.wallet as anchor.Wallet;
  const student = Keypair.generate();
  const CRED_ID = 1001;

  let institutionPda: PublicKey;
  let platformPda: PublicKey;
  let credPda: PublicKey;

  function getInstitutionPda(auth: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("institution"), auth.toBuffer()],
      program.programId
    );
  }

  function getPlatformPda(): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("platform")],
      program.programId
    );
  }

  function getCredentialPda(inst: PublicKey, id: number): [PublicKey, number] {
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64LE(BigInt(id));
    return PublicKey.findProgramAddressSync(
      [Buffer.from("credential"), inst.toBuffer(), buf],
      program.programId
    );
  }

  before(async () => {
    [institutionPda] = getInstitutionPda(authority.publicKey);
    [platformPda]    = getPlatformPda();
    [credPda]        = getCredentialPda(institutionPda, CRED_ID);
  });

  // ── 1. Registrar institución ──────────────────────────────────────────────
  it("✅ Registra una institución", async () => {
    await program.methods
      .registerInstitution(
        "Universidad Tecnológica",
        "La Paz, Bolivia",
        authority.publicKey.toBase58(),
        "https://utech.edu.bo"
      )
      .accounts({
        institution: institutionPda,
        payer: authority.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const inst = await program.account.institution.fetch(institutionPda);
    assert.equal(inst.name, "Universidad Tecnológica");
    assert.equal(inst.isVerified, false);
    console.log("    PDA institución:", institutionPda.toBase58());
  });

  // ── 2. Inicializar PlatformConfig y verificar institución ─────────────────
  it("✅ Verifica la institución (platform authority)", async () => {
    // Primero inicializar PlatformConfig si no existe
    try {
      await program.methods
        .initializePlatform()
        .accounts({
          platformConfig: platformPda,
          authority: authority.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
      console.log("    PlatformConfig inicializado");
    } catch (e: any) {
      // Ya existe — ignorar
      console.log("    PlatformConfig ya existía");
    }

    await program.methods
      .verifyInstitution()
      .accounts({
        institution: institutionPda,
        platformConfig: platformPda,
        authority: authority.publicKey,
      })
      .rpc();

    const inst = await program.account.institution.fetch(institutionPda);
    assert.equal(inst.isVerified, true);
    console.log("    Institución verificada ✓");
  });

  // ── 3. Emitir credencial ──────────────────────────────────────────────────
  it("✅ Emite una credencial", async () => {
    const FAKE_HASH = "a".repeat(64);
    const FAKE_SIG  = "s".repeat(88);
    const now = Math.floor(Date.now() / 1000);

    await program.methods
      .issueCredential({
        credentialId: new BN(CRED_ID),
        credentialType: { certificate: {} },
        programName: "Máster en Blockchain",
        grade: "9.8",
        issueDate: new BN(now),
        expiryDate: new BN(0),
        documentHash: FAKE_HASH,
        documentUri: "ipfs://QmTest",
        issuerSignature: FAKE_SIG,
      })
      .accounts({
        credential: credPda,
        institution: institutionPda,
        recipient: student.publicKey,
        issuerSigner: authority.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const cred = await program.account.credential.fetch(credPda);
    assert.equal(cred.programName, "Máster en Blockchain");
    assert.equal(cred.grade, "9.8");
    assert.ok(cred.status.valid !== undefined);
    console.log("    Credencial #%d emitida ✓", CRED_ID);
  });

  // ── 4. Verificar credencial ───────────────────────────────────────────────
  it("✅ Verifica una credencial on-chain", async () => {
    await program.methods
      .verifyCredential()
      .accounts({ credential: credPda })
      .rpc();
    console.log("    Verificación on-chain ✓");
  });

  // ── 5. Revocar credencial ─────────────────────────────────────────────────
  it("✅ Revoca una credencial", async () => {
    await program.methods
      .revokeCredential("Fraude académico")
      .accounts({
        credential: credPda,
        institution: institutionPda,
        issuer: authority.publicKey,
      })
      .rpc();

    const cred = await program.account.credential.fetch(credPda);
    assert.ok(cred.status.revoked !== undefined);
    console.log("    Credencial revocada ✓");
  });

  // ── 6. Rechazar doble revocación ──────────────────────────────────────────
  it("❌ Rechaza doble revocación", async () => {
    try {
      await program.methods
        .revokeCredential("Intento duplicado")
        .accounts({
          credential: credPda,
          institution: institutionPda,
          issuer: authority.publicKey,
        })
        .rpc();
      assert.fail("Debería haber lanzado error AlreadyRevoked");
    } catch (e: any) {
      assert.include(e.message, "AlreadyRevoked");
      console.log("    Error AlreadyRevoked capturado ✓");
    }
  });
});
