<div align="center">

# ⬡ AcadChain

### Plataforma Descentralizada de Credenciales Académicas en Solana

[![Anchor](https://img.shields.io/badge/Anchor-0.32.1-blue?style=flat-square)](https://www.anchor-lang.com/)
[![Solana](https://img.shields.io/badge/Solana-1.18-9945FF?style=flat-square)](https://solana.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/Tests-6%2F6%20passing-success?style=flat-square)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()

*Emite, firma digitalmente y verifica credenciales académicas inmutables en la blockchain de Solana.*

[Descripción](#descripción) · [Arquitectura](#arquitectura) · [Instalación](#instalación) · [Uso](#uso) · [API](#instrucciones-del-programa) · [Tests](#tests) · [Roadmap](#roadmap)

</div>

---

## Descripción

AcadChain es un MVP de sistema descentralizado para la gestión de credenciales académicas. Permite a instituciones educativas emitir diplomas, badges, certificados y reconocimientos directamente en la blockchain de Solana, donde son:

- **Inmutables** — nadie puede modificar ni falsificar una credencial emitida
- **Verificables por cualquiera** — sin necesidad de contactar a la institución
- **Propiedad del estudiante** — vinculadas a su wallet, no a una base de datos centralizada
- **Compatibles con OpenBadges v2** — el estándar internacional del MIT y Mozilla

### Problema que resuelve

Los títulos universitarios y certificados actuales son fácilmente falsificables. No existe un sistema universal donde un empleador pueda verificar en segundos la autenticidad de un diploma sin depender de llamadas telefónicas, correos o intermediarios costosos.

### Proyecto de referencia

Inspirado en **[Blockcerts](https://www.blockcerts.org/)** (MIT Media Lab), con las siguientes innovaciones:

| Blockcerts | AcadChain |
|---|---|
| Ethereum / múltiples chains | Nativo en Solana (Anchor 0.32) |
| Sin lista de revocación on-chain | Lista de revocación por institución on-chain |
| Sin reemisión trazable | Reemisión con historial (`previous_credential_id`) |
| Verificación off-chain | Verificación 100% on-chain vía PDA |
| Sin control de platform authority | Sistema de verificación de instituciones por authority |

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Solana Blockchain                           │
│                                                                     │
│  ┌─────────────────┐  emite   ┌──────────────────────────────────┐ │
│  │  PlatformConfig  │          │         Credential (PDA)          │ │
│  │  [b"platform"]   │          │  id · type · programName · grade  │ │
│  │  authority: Pubkey│         │  hash · uri · signature · status  │ │
│  └─────────────────┘          │  issuer · recipient · dates       │ │
│          │ verifica            └──────────────────────────────────┘ │
│          ▼                              ▲            ▲              │
│  ┌─────────────────┐                   │ verifica   │ reemite      │
│  │  Institution     │ ─────────────────┘            │              │
│  │  [b"institution" │                               │              │
│  │   authority]     │ ──────────────────────────────┘              │
│  └─────────────────┘                                               │
│          │ revoca                                                   │
│  ┌─────────────────┐                                               │
│  │  RevocationList  │                                               │
│  │  [b"revocation"  │                                               │
│  │   institution]   │                                               │
│  └─────────────────┘                                               │
└─────────────────────────────────────────────────────────────────────┘
                    ▲ RPC (HTTP polling via ngrok)
┌─────────────────────────────────────────────────────────────────────┐
│                   Next.js 14 + TypeScript Frontend                  │
│                                                                     │
│  Dashboard      → Navegación entre módulos                          │
│  Institución    → Registro, verificación y gestión                  │
│  Emitir         → Formulario de emisión + preview OpenBadges        │
│  Verificar      → Verificador público on-chain                      │
│  Mi Wallet      → Credenciales del estudiante                       │
└─────────────────────────────────────────────────────────────────────┘
```

### Cuentas On-Chain (PDAs)

| Cuenta | Seeds | Tamaño | Descripción |
|---|---|---|---|
| `PlatformConfig` | `[b"platform"]` | 50 bytes | Authority global de la plataforma |
| `Institution` | `[b"institution", authority]` | ~500 bytes | Institución registrada |
| `Credential` | `[b"credential", institution, id]` | ~800 bytes | Credencial individual |
| `RevocationList` | `[b"revocation", institution]` | ~4100 bytes | Lista de IDs revocados (max 500) |

---

## Estructura del Proyecto

```
academic-credentials-solana/
├── Anchor.toml                          ← Configuración del workspace
├── Cargo.toml                           ← Workspace Rust
├── start-validator.sh                   ← Script para iniciar validador local
│
├── programs/
│   └── academic_credentials/
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs                   ← Entry point + todos los #[derive(Accounts)]
│           ├── state.rs                 ← Structs on-chain, enums, params
│           ├── events.rs                ← Eventos Anchor emitidos on-chain
│           ├── errors.rs                ← 12 códigos de error personalizados
│           └── instructions/
│               ├── mod.rs
│               ├── initialize_platform.rs
│               ├── register_institution.rs
│               ├── verify_institution.rs
│               ├── issue_credential.rs
│               ├── verify_credential.rs
│               ├── revoke_credential.rs
│               ├── reissue_credential.rs
│               └── update_revocation_list.rs
│
├── tests/
│   └── academic_credentials.ts          ← Suite de tests (6/6 passing)
│
└── app/                                 ← Frontend Next.js
    ├── next.config.js
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── config.ts                    ← Endpoints y Program ID
        ├── lib/
        │   ├── credentialClient.ts      ← SDK TypeScript completo
        │   └── credentialUtils.ts       ← OpenBadges v2, SHA-256, helpers
        ├── components/
        │   ├── Dashboard.tsx            ← Layout principal con sidebar
        │   ├── CredentialVerifier.tsx   ← Verificador público
        │   ├── IssueCredentialForm.tsx  ← Formulario de emisión
        │   ├── InstitutionPanel.tsx     ← Gestión de institución
        │   └── MyCredentials.tsx        ← Vista del estudiante
        ├── pages/
        │   ├── _app.tsx                 ← Wallet providers
        │   ├── index.tsx                ← Página principal
        │   └── verify/index.tsx         ← URL pública verificable
        └── styles/
            └── globals.css              ← Tema oscuro académico
```

---

## Instalación

### Prerrequisitos

```bash
# Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Solana CLI >= 1.18
sh -c "$(curl -sSfL https://release.solana.com/v1.18.26/install)"

# Anchor CLI 0.32.1
cargo install --git https://github.com/coral-xyz/anchor avm --locked
avm install 0.32.1 && avm use 0.32.1

# Node.js >= 18 + npm
node --version  # debe ser >= 18
```

### Clonar e instalar

```bash
git clone https://github.com/tu-usuario/academic-credentials-solana
cd academic-credentials-solana

# Compilar el programa Rust
anchor build

# Instalar dependencias del frontend
cd app && npm install
```

---

## Uso

### Levantar el entorno local

```bash
# Terminal 1 — Validador Solana con el programa precargado
./start-validator.sh

# Terminal 2 — ngrok (HTTP para RPC)
ngrok http 8899

# Terminal 3 — Frontend
cd app && npm run dev
# → http://localhost:3000
```

### Actualizar config.ts con tu URL de ngrok

```typescript
// app/src/config.ts
export const CONFIG = {
  RPC_ENDPOINT: "https://TU-URL.ngrok-free.app",
  WS_ENDPOINT:  "",
  PROGRAM_ID:   "CUD9HF8pZEJ6jfQ6U5JbPNDix4V4dcPnWqKib9Jgmqzj",
  NETWORK_LABEL: "Localnet via ngrok",
  NETWORK_COLOR: "#f59e0b",
} as const;
```

### Flujo completo de uso

```
1. Conectar wallet Backpack/Phantom
        │
        ▼
2. Inicializar Plataforma (solo 1 vez)
        │
        ▼
3. Registrar Institución
        │
        ▼
4. Verificar Institución (como platform authority)
        │
        ▼
5. Emitir Credencial al estudiante
        │
        ▼
6. Verificar Credencial (cualquier persona, sin login)
        │
        ▼
7. (Opcional) Revocar o Reemitir
```

### Redesplegar si el validador se reinicia

```bash
solana program deploy \
  target/deploy/academic_credentials.so \
  --url http://localhost:8899 \
  --keypair ~/.config/solana/id.json \
  --program-id target/deploy/academic_credentials-keypair.json \
  --use-rpc
```

---

## Instrucciones del Programa

### `initialize_platform`
Crea la cuenta `PlatformConfig` que define la authority global. Solo se ejecuta una vez.

```typescript
await client.initializePlatform();
```

### `register_institution`
Registra una institución educativa. Queda en estado `is_verified = false` hasta ser aprobada.

```typescript
await client.registerInstitution({
  name: "Universidad Tecnológica de Bolivia",
  location: "La Paz, Bolivia",
  publicKeyStr: walletPublicKey,
  website: "https://utech.edu.bo",
});
```

### `verify_institution`
Solo la platform authority puede verificar instituciones. Cambia `is_verified = true`.

```typescript
await verifyInstitutionAsPlatformAuthority(client, institutionAuthorityPubkey);
```

### `issue_credential`
Emite una credencial on-chain. Requiere que la institución esté verificada.

```typescript
await client.issueCredential(recipientPublicKey, {
  credentialId: 1001,
  credentialType: "Diploma",         // Diploma | Badge | Certificate | Transcript | Recognition
  programName: "Ingeniería en Sistemas",
  grade: "9.8",
  issueDate: Math.floor(Date.now() / 1000),
  expiryDate: 0,                     // 0 = nunca expira
  documentHash: sha256Hex(docJson),  // SHA-256 del JSON del documento
  documentUri: "ipfs://Qm...",       // IPFS o Arweave
  issuerSignature: "base58sig...",   // Ed25519 del hash
});
```

### `verify_credential`
Consulta el estado actual de una credencial. No requiere firma.

```typescript
const result = await client.verifyCredential(issuerPublicKey, credentialId);
// result.isValid | result.isRevoked | result.isExpired
```

### `revoke_credential`
Revoca una credencial por fraude u otro motivo. Solo el emisor original puede revocar.

```typescript
await client.revokeCredential(credentialId, "Fraude académico detectado");
```

### `reissue_credential`
Reemite una credencial corregida. Revoca la anterior automáticamente y guarda referencia.

### `update_revocation_list`
Actualiza la lista de IDs revocados on-chain de la institución (máx. 500 entradas).

---

## Formato OpenBadges v2

Cada credencial emitida genera un JSON compatible con el estándar internacional:

```json
{
  "@context": "https://w3id.org/openbadges/v2",
  "type": "Assertion",
  "id": "solana:credential-1001",
  "recipient": {
    "type": "email",
    "identity": "estudiante@example.com",
    "hashed": false
  },
  "badge": {
    "type": "BadgeClass",
    "name": "Ingeniería en Sistemas",
    "description": "Diploma - Ingeniería en Sistemas",
    "issuer": {
      "type": "Profile",
      "name": "Universidad Tecnológica de Bolivia",
      "id": "CUD9HF8pZEJ6jfQ6U5JbPNDix4V4dcPnWqKib9Jgmqzj",
      "url": "https://utech.edu.bo"
    }
  },
  "issuedOn": "2025-06-15T10:30:00.000Z",
  "verification": {
    "type": "SolanaSignature",
    "publicKey": "55jDGQZ8z2je6x4p9rCoF2Gxt1RGK7i6pqKn3akLmYJ3",
    "solanaSignature": "<base58-ed25519>"
  },
  "credentialStatus": "Valid",
  "grade": "9.8",
  "solanaCredentialId": 1001,
  "documentHash": "a3f5c9..."
}
```

---

## Tests

```bash
# Iniciar validador local
solana-test-validator --reset

# Ejecutar suite completa
anchor test --skip-local-validator
```

```
academic_credentials
  ✔ ✅ Registra una institución (363ms)
  ✔ ✅ Verifica la institución (platform authority) (828ms)
  ✔ ✅ Emite una credencial (442ms)
  ✔ ✅ Verifica una credencial on-chain (383ms)
  ✔ ✅ Revoca una credencial (416ms)
  ✔ ❌ Rechaza doble revocación

6 passing (2s)
```

---

## Seguridad

- **Inmutabilidad** — los datos de credenciales solo cambian de estado vía transacción firmada
- **Hash SHA-256** — vincula el registro on-chain al documento PDF/JSON original
- **Firma Ed25519** — verificable matemáticamente sin depender de Solana
- **PDAs determinísticos** — previenen colisiones y spoofing de direcciones
- **Control de acceso** — solo el emisor original puede revocar/reemitir
- **Platform authority** — solo una wallet autorizada puede verificar instituciones
- **Protección anti re-inicialización** — `init_if_needed` con verificación de ownership

---

## Tecnologías

| Capa | Tecnología | Versión |
|---|---|---|
| Smart Contract | Rust + Anchor | 0.32.1 |
| Blockchain | Solana | 1.18.26 |
| Frontend | Next.js | 14.2.3 |
| Lenguaje Frontend | TypeScript | 5.x |
| SDK Blockchain | @coral-xyz/anchor | 0.32.1 |
| Wallets | Backpack, Phantom, Solflare | — |
| Tunneling local | ngrok | — |
| Estándar credenciales | OpenBadges v2 | — |

---

## Lecciones Aprendidas

1. **Anchor 0.32 rompe compatibilidad con 0.29** — `#[derive(Accounts)]` debe estar en `lib.rs`, no en submodulos, para que el macro genere `__client_accounts_*` correctamente en el root del crate.

2. **WebSockets no funcionan detrás de ngrok gratuito** — la solución fue implementar polling HTTP para confirmación de transacciones (`getSignatureStatus` cada 2 segundos).

3. **`init_if_needed` requiere feature explícito** — `anchor-lang = { features = ["init-if-needed"] }` y protección manual contra re-inicialización.

4. **El buffer del programa tiene tamaño fijo** — al agregar instrucciones nuevas, hay que cerrar el programa (`solana program close`) y redesplegar si el `.so` creció.

5. **`anchor deploy` vs `solana program deploy`** — en redes locales, `solana program deploy --use-rpc` es más confiable para evitar timeouts por UDP.

---

## Roadmap

- [ ] **Devnet / Mainnet** — despliegue en red pública con instituciones reales
- [ ] **IPFS / Arweave** — almacenamiento permanente de documentos PDF
- [ ] **NFT Badges** — badges coleccionables con Metaplex Core
- [ ] **ZK Proofs** — privacidad selectiva (demostrar título sin revelar nota)
- [ ] **Bulk Issuance** — emisión masiva para ceremonias de graduación
- [ ] **API REST** — integración con sistemas universitarios (Banner, Ellucian)
- [ ] **Email / WhatsApp** — notificaciones automáticas al estudiante
- [ ] **QR Code** — código QR en el diploma que apunta a la URL de verificación
- [ ] **Mobile app** — app React Native con wallet embedded

---

## Verificación Pública

Cualquier persona puede verificar una credencial sin wallet ni cuenta:


El sistema:
1. Deriva el PDA determinísticamente
2. Consulta Solana directamente
3. Muestra estado, hash e información completa
4. No requiere servidor intermediario

---

## Licencia

MIT © 2025 — AcadChain

---

<div align="center">

**Construido con ⬡ Anchor · Solana · Next.js**

*Democratizando la verificación de credenciales académicas a nivel global*

</div>
