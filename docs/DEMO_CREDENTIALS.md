# Demo Credentials

Use these credentials to demonstrate the application.

**Base URL**: `http://localhost:5173`

| Role | Email | Password | Purpose |
|---|---|---|---|
| Citizen | citizen@demo.local | DemoPass123! | File complaints, track status |
| Officer | officer@demo.local | DemoPass123! | Review AI extraction, route cases |
| Supervisor | supervisor@demo.local | DemoPass123! | Oversee cases, authorize handoffs |

## How to regenerate
Run the following from the project root:
```bash
MONGO_URI=mongodb://localhost:27017/hello-police node scripts/seed_demo.js
```
*Note: Ensure your MongoDB container/service is running and accessible.*
