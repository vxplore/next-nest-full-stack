# Platform admin authentication

The API uses host-only, HTTP-only cookies. The access cookie lasts 15 minutes; refresh sessions rotate and last seven days. Browser requests that send an Origin header must use the same host as the API. Production cookies require HTTPS.

The first super admin must be created using the local bootstrap command. It refuses to run when any admin already exists. It uses the database configured in `.env.server`; verify the target before running it. Do not commit credentials or put them in command history.

In PowerShell, provide the values interactively:

```powershell
$env:BOOTSTRAP_ADMIN_NAME = Read-Host 'Admin name'
$env:BOOTSTRAP_ADMIN_EMAIL = Read-Host 'Admin email'
$adminSecurePassword = Read-Host 'Admin password (at least 12 characters)' -AsSecureString
$env:BOOTSTRAP_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $adminSecurePassword).Password
npm run bootstrap:admin
Remove-Item Env:BOOTSTRAP_ADMIN_NAME, Env:BOOTSTRAP_ADMIN_EMAIL, Env:BOOTSTRAP_ADMIN_PASSWORD
Remove-Variable adminSecurePassword
```

After signing in, a super admin may create other admins through `POST /api/admin/auth/signup`. Public signup is disabled. Swagger is available at `/api/docs`. Configure a unique `ADMIN_ACCESS_TOKEN_SECRET` of at least 32 characters per environment. Keep it stable across restarts and shared by all instances of the same deployment.
