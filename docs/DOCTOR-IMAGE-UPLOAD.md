# STEP 09A — shared image upload foundation

`uploadManagedImage` uses existing Sharp still-image optimization, preserves GIF bytes, and returns actual stored metadata. `readImageBody` bounds raw HTTP request bodies. No public endpoint is installed in this patch. GIF metadata/signature checks are not full frame decoding. The caller must authenticate, validate origin, check doctor status/version, call the asset RPC, and perform reference-checked cleanup. The existing 25MB Server Action limit is unchanged. A subsequent raw-body Route Handler must be tested against deployment proxy limits and memory/concurrency limits before enabling 100MiB uploads. The helper buffers uploads in memory. No existing storage or database data is modified.

## STEP 09-A2
Only profile and motion are supported for doctors. Use `doctors/profile/{uuid}.webp` and `doctors/motion/{uuid}.gif`. The generic upload helper already accepts these folders and is unchanged. Profile is optional; public fallback rendering is pending. Existing Azure files are untouched.

## STEP 09-B
POST /api/admin/doctors/assets accepts raw bytes, Content-Type, Origin, x-doctor-id, x-doctor-version (exact DB timestamp), x-asset-type (profile or motion). Admin session and origin required. Preflight doctor status/version then bounded body read, upload, RPC. Old blobs and failed/uncertain writes are retained until STEP 09-D. No automatic retries. Proxy body buffer limit 110mb applies globally to matched routes; Server Actions remain 25mb. Deployment ingress limits and memory/concurrency must be verified. No UI yet.
