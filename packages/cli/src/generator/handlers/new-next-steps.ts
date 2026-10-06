/**
 * The steps between `catalyst new` and the first boot. The scaffold ships no migration and no
 * database values, so each of these is a manual step the developer would otherwise have to guess.
 */
export function newNextSteps(appName: string): string {
  return `
Next steps:

  1. cd ${appName}
  2. Create an empty PostgreSQL database and fill its connection in backend/.env:
       DATABASE_HOST, DATABASE_PORT, DATABASE_USER, DATABASE_PASSWORD, DATABASE_SCHEMA (the database name)
  3. Install a package, for example identity (IAM + OAuth + Tools):
       catalyst add identity
  4. Generate the first migration from the schemas the project contains:
       pnpm db:generate --name init
  5. Start the backend and the frontend:
       pnpm dev
`;
}
