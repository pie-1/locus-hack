# Demo Credentials

Use these credentials to demonstrate different roles in PrahariFlow.

**URL:** `http://localhost:5173` (Frontend)

## Accounts

| Role | Email / Phone | Password | Capabilities |
|---|---|---|---|
| Citizen | `test1@gmail.com` | `Test1@07s` | File complaints, track status |
| Police Officer | `testofficer@gmail.com` | `Testofficer1@07s` | Review and process complaints |
| Control Admin | `Admin@gmail.com` | `Admin@07s` | Administrative tasks |

## How to Regenerate
Run the following command to reset demo data:

```bash
npm run seed --prefix server
```

**Note:** This command clears all existing data. Ensure you have backed up any important complaints before running this.
