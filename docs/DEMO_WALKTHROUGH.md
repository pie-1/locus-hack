# Demo Walkthrough

Follow these steps to demonstrate the full PrahariFlow lifecycle.

## Scenario: Stolen Motorcycle in Butwal

### 1. Citizen Intake & Triage
1. Go to `http://localhost:5173/citizen`.
2. **Switch Language**: Use the selector in the navbar to show **Mixed (नेपाली + English)**.
3. **Triage**: Type "मेरो मोटरसाइकल चोरी भयो" (My motorcycle was stolen).
4. **Observe**: The system identifies it as **Theft**, shows the correct legal card, and suggests the local **Police Station**.

### 2. Filing the Complaint
1. Click **File a Complaint**.
2. **Step 1 (Incident)**: Enter details:
   - Type: चोरी (Theft)
   - Description: "बुटवल-११ बाट मेरो पल्सर मोटरसाइकल चोरी भयो।"
   - Date: २०८३/०७/०५
3. **Step 2 (Details)**: Enter "Sita Sharma" and phone "9800000010".
4. **Step 3 (Location)**: Enter "Butwal-11, Milanchowk".
5. **Step 4 (Review)**: Verify details and click **Submit**.
6. **Confirmation**: Note the **Case Number** generated.

### 3. Officer Review & Routing
1. Log in at `/login` as `officer@demo.local` / `DemoPass123!`.
2. Open the **Control Room** or **Review** queue.
3. Find the Butwal theft case.
4. **Verify Routing**: Note how the system matched the "Butwal" location to the **Butwal Area Police Office** in the directory.
5. **Update Status**: Approve the case or move it to "In Progress".

### 4. Tracking
1. Switch back to the Citizen view or logout.
2. Use the **Track Case** feature with the tracking token or case number.
3. **Observe**: The status is now updated to "Approved" or "In Progress", reflecting the officer's action.
