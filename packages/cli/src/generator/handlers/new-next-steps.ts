/**
 * The steps between `catalyst new` and the first boot. The scaffold ships no migration and no
 * database values, so each of these is a manual step the developer would otherwise have to guess.
 */
export function newNextSteps(appName: string, mobile = false): string {
  // With APP_CORS_ORIGIN empty the backend accepts no credentials and the browser blocks the sign-in
  const corsOrigins = ['http://localhost:4200', ...(mobile ? ['http://localhost:8100'] : [])].join(',');
  const mobileStep = mobile
    ? `  6. In the administration panel, register the public OAuth application aurora-mobile (method NONE) with an
     AUTHORIZATION_CODE client whose redirect is http://localhost:8299/auth/callback
     (mobile/README.md, "Configure an environment").
  7. Start the mobile application in the browser:
       pnpm mobile:dev
`
    : '';

  return `
Next steps:

  1. cd ${appName}
  2. Create an empty PostgreSQL database and fill its connection in backend/.env:
       DATABASE_HOST, DATABASE_PORT, DATABASE_USER, DATABASE_PASSWORD, DATABASE_SCHEMA (the database name)
     and the origins that can sign in:
       APP_CORS_ORIGIN=${corsOrigins}
  3. Install a package, for example identity (IAM + OAuth + Tools):
       catalyst add identity
     and set in backend/.env the secret of the application, a value of your own that identity needs to boot:
       OAUTH_APPLICATION_SECRET=<the output of: openssl rand -hex 32>
  4. Generate the first migration from the schemas the project contains:
       pnpm db:generate --name init
  5. Start the backend and the frontend:
       pnpm dev
${mobileStep}`;
}
