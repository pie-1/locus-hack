# Feature Matrix

| Feature | Status | Backend connected | Database persistence | Demo steps |
|---|---|---|---|---|
| Citizen authentication | ✅ Done | ✅ Yes | ✅ Yes | Login page uses existing JWT auth |
| Police authentication | ✅ Done | ✅ Yes | ✅ Yes | Login page, role-based routes |
| Role-based access | ✅ Done | ✅ Yes | ✅ Yes | Verify roles: citizen, officer, supervisor |
| Complaint submission | ✅ Done | ✅ Yes | ✅ Yes | `/api/cases/public` endpoint |
| Voice/text intake | ⚠️ Partial | ❌ No | ❌ No | Audio upload exists but UI not integrated |
| Nepali transcription | ⚠️ Partial | ✅ Yes | ⚠️ No | AI Service `/transcribe` works with faster-whisper |
| Complaint extraction | ⚠️ Partial | ✅ Yes | ⚠️ No | AI Service `/extract` works with pattern matching |
| Incident classification | ⚠️ Partial | ✅ Yes | ⚠️ No | AI Service `/classify` returns keyword-based labels |
| Urgency assessment | ⚠️ Partial | ✅ Yes | ⚠️ No | AI Service `/classify` detects emergency keywords |
| Police routing | ⚠️ Partial | ✅ Yes | ✅ Yes | Triage uses directory data; full geospatial not implemented |
| Nearby police offices | ❌ Not implemented | N/A | N/A | Map exists in triage; finding nearest not implemented |
| Officer review | ✅ Done | ✅ Yes | ✅ Yes | `/api/cases/:id` routes allow field editing |
| Complaint status tracking | ⚠️ Partial | ✅ Yes | ✅ Yes | Status tracking endpoint `/api/cases/public/:token` |
| Referral workflow | ⚠️ Partial | ✅ Yes | ✅ Yes | `/api/cases/:id/send` endpoint exists |
| Audit history | ✅ Done | ✅ Yes | ✅ Yes | `AuditEvent` model and `GET /api/cases/:id/timeline` |
| Language switching | ✅ Done | N/A | N/A | `LanguageContext`, integrated in Navbar |

## Legend
- **✅ Done**: Feature fully implemented and working.
- **⚠️ Partial**: Feature partially implemented or has limitations.
- **❌ Not implemented**: Feature not yet implemented.
- **N/A**: Not applicable to this feature.