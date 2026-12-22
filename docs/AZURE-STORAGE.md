# Azure Storage foundation

Private container `resources` in `cheongmacmedia`. Set AZURE_STORAGE_CONNECTION_STRING and AZURE_STORAGE_CONTAINER=resources in .env. Never expose the connection string. Keep existing environment variables until the content integration patch.

Run `node scripts/azure-storage-check.mjs` from the repository root. It checks access policy and uploads, reads and deletes one unique diagnostic blob. If cleanup fails, remove the printed diagnostic path manually.

The server-only primitives accept JPEG, PNG and WebP up to 10 MiB, check basic signatures, and use generated paths. Signature checking is not full image decoding. No public route or client action is exposed. Future callers must enforce admin authorization, publication checks, reference checks before deletion, and request size limits. Video is deferred until actual requirements are known. Existing Hero and DB remain unchanged.

Existing public `assets` remains the legacy source. Keep NEXT_PUBLIC_AZURE_ASSET_BASE_URL pointing to it. Copy only verified resources per feature; never delete the original during migration. The runtime configuration validates container names; the diagnostic checks private access before writing. Runtime callers must enforce authorization and publication.
