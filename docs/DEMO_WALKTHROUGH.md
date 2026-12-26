# PrahariFlow Demonstration Walkthrough

This walkthrough demonstrates the end-to-end functionality of PrahariFlow using the provided development demo accounts.

## Prerequisites

1.  Ensure the application is running (Backend on 4000, AI service on 8000, Frontend on 5173).
2.  Seed the demo data:
    ```bash
    python3 scripts/seed_demo.py
    ```

## Scenario: Reporting a Theft in Butwal

### Step 1: Citizen Filing a Complaint

1.  Open `http://localhost:5173`.
2.  Login as a citizen:
    *   Email: `test1@gmail.com`
    *   Password: `Test1@07s`
3.  **Language Check:** Click the language selector in the navbar to switch between `English`, `नेपाली`, and `नेपाली + English`. Verify that all UI elements update accordingly.
4.  Click "File a Complaint" (or the translated equivalent).
5.  On the "What happened?" page, select "Speak" or type a description (e.g., "My phone was stolen in Butwal").
6.  Proceed through the guided form:
    *   Incident location.
    *   Personal details.
7.  Submit the complaint.
8.  **Expected Result:** A confirmation screen appears with a unique **Tracking Number**. Note this number.

### Step 2: Police Officer Review

1.  Sign out of the citizen account.
2.  Login as a police officer:
    *   Email: `testofficer@gmail.com`
    *   Password: `Testofficer1@07s`
3.  Go to the "Workspace" (My cases).
4.  The new complaint should appear in the list. Click on it to open the details.
5.  **Review:**
    *   Examine the AI-extracted information.
    *   If information is weak (marked amber), edit the field as necessary.
    *   Confirm the routing recommendation.
6.  Click "Approve & sign" to formalize the complaint.
7.  Click "Send to station" to formally hand off the case if required.

### Step 3: Citizen Status Tracking

1.  Sign out of the officer account.
2.  Navigate to the "Track Case" page.
3.  Enter the **Tracking Number** from Step 1.
4.  **Expected Result:** The status shows updated information (e.g., "Approved" or "Sent to Station") reflecting the officer's actions.
