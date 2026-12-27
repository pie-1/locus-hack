import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api, currentUser } from "../lib/api";
import { joinCase, connectSocket } from "../lib/socket";
import { useLang } from "../lib/i18n";
import {
  loadFaceModels,
  getDescriptorFromVideo,
  getDescriptorFromFile,
  faceDistance,
} from "../lib/face";

const CATEGORY_LABELS = {
  cyber_fraud: ["Online / cyber fraud", "अनलाइन / साइबर ठगी"],
  theft: ["Theft", "चोरी"],
  burglary: ["Burglary", "घरफोडी"],
  robbery: ["Robbery", "लुटपाट"],
  domestic_violence: ["Domestic violence", "घरेलु हिंसा"],
  missing_person: ["Missing person", "बेपत्ता व्यक्ति"],
  sexual_offence: ["Sexual offence", "यौन अपराध"],
  traffic: ["Traffic incident", "सवारी / ट्राफिक घटना"],
  traffic_accident: ["Traffic accident", "सवारी दुर्घटना"],
  physical_assault: ["Physical assault", "कुटपिट / आक्रमण"],
  threat: ["Threat / intimidation", "धम्की / त्रास"],
  property_damage: ["Property damage", "सम्पत्ति क्षति"],
  lost_property: ["Lost property", "हराएको सम्पत्ति"],
  unclassified: ["Unclassified", "वर्गीकरण हुन बाँकी"],
  other: ["Other", "अन्य"],
};

function categoryLabel(key, nepali) {
  const labels = CATEGORY_LABELS[key];
  return labels ? labels[nepali ? 1 : 0] : key || (nepali ? "अनिश्चित" : "Uncertain");
}

const FIELD_LABELS = {
  "complainant.name": ["Complainant name", "जाहेरी दिने व्यक्तिको नाम"],
  "complainant.address": ["Complainant address", "जाहेरी दिने व्यक्तिको ठेगाना"],
  "complainant.phone": ["Complainant phone", "जाहेरी दिने व्यक्तिको फोन"],
  "incident.type": ["Complaint type", "मुद्दाको प्रकार"],
  "accused.name": ["Accused name", "आरोपित व्यक्तिको नाम"],
  "accused.address": ["Accused address", "आरोपित व्यक्तिको ठेगाना"],
  "accused.parentName": ["Accused parent/guardian", "आरोपितको बाबु/आमाको नाम"],
  "accused.description": ["Accused description", "आरोपित व्यक्तिको हुलिया"],
  "incident.placeText": ["Incident location", "घटना भएको स्थान"],
  "incident.bsDate": ["Incident date (B.S.)", "घटना भएको मिति (वि.सं.)"],
  "incident.timeText": ["Incident time", "घटना भएको समय"],
  narrative: ["Incident narrative", "घटनाको विवरण"],
  "loss.amount": ["Loss / damage amount", "क्षति वा नोक्सानीको रकम"],
  "evidence.list": ["Evidence", "प्रमाणहरू"],
  "vehicle.number": ["Vehicle number", "सवारी साधन नम्बर"],
  "witness.name": ["Witness name", "साक्षीको नाम"],
  "witness.phone": ["Witness phone", "साक्षीको फोन"],
};

function fieldLabel(key, nepali) {
  const labels = FIELD_LABELS[key];
  return labels ? labels[nepali ? 1 : 0] : key;
}

function missingQuestion(key, fallback, nepali) {
  const questions = {
    "complainant.name": "जाहेरी दिने व्यक्तिको नाम के हो?",
    "complainant.address": "जाहेरी दिने व्यक्तिको ठेगाना के हो?",
    "complainant.phone": "जाहेरी दिने व्यक्तिको फोन नम्बर के हो?",
    "incident.type": "मुद्दाको प्रकार के हो?",
    "accused.name": "आरोपित व्यक्तिको नाम वा हुलिया के हो?",
    "accused.address": "आरोपित व्यक्तिको ठेगाना के हो?",
    "accused.parentName": "आरोपित व्यक्तिको बाबु वा आमाको नाम के हो?",
    "accused.description": "आरोपित व्यक्तिको हुलिया कस्तो छ?",
    "incident.placeText": "घटना भएको स्थान वा ठेगाना के हो?",
    "incident.bsDate": "घटना भएको मिति के हो?",
    "incident.timeText": "घटना भएको समय कति हो?",
    narrative: "घटनाको विस्तृत विवरण के हो?",
    "loss.amount": "कति रकम वा सम्पत्तिको क्षति भएको छ?",
    "evidence.list": "कुन प्रमाणहरू उपलब्ध छन्?",
    "vehicle.number": "सम्बन्धित सवारी साधनको नम्बर के हो?",
    "witness.name": "साक्षीको नाम के हो?",
    "witness.phone": "साक्षीको फोन नम्बर के हो?",
  };
  return nepali ? (questions[key] || fallback) : (fallback || key);
}

function confBand(c) {
  if (c == null) return { label: "—", cls: "bg-paper-2 text-ink-soft/55" };
  if (c >= 0.85) return { label: "HIGH", cls: "bg-leaf-soft text-leaf" };
  if (c >= 0.7) return { label: "MED", cls: "bg-amber-soft text-amber" };
  return { label: "LOW", cls: "bg-crimson-soft text-crimson" };
}

const SECTIONS = [
  { n: 1, en: "Complainant", np: "जाहेरी दिने व्यक्ति", keys: ["complainant.name", "complainant.address", "complainant.phone"] },
  { n: 2, en: "Case type", np: "मुद्दा", keys: ["incident.type"] },
  { n: 3, en: "Accused", np: "कसूर गर्ने व्यक्ति", keys: ["accused.name", "accused.address"] },
  { n: 4, en: "Parents", np: "बाबु/आमाको नाम", keys: ["accused.parentName"] },
  { n: 5, en: "Description", np: "हुलिया र परिचय", keys: ["accused.description"] },
  { n: 6, en: "Incident", np: "कसूर सम्बन्धी विवरण", keys: ["incident.placeText", "incident.bsDate", "incident.timeText", "narrative"] },
  { n: 7, en: "Loss, evidence, witness", np: "क्षति, प्रमाण, साक्षी", keys: ["loss.amount", "evidence.list", "vehicle.number", "witness.name", "witness.phone"] },
];

export default function Draft() {
  const { caseId } = useParams();
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const user = currentUser();

  const [caseDoc, setCaseDoc] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draftVal, setDraftVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [units, setUnits] = useState([]);
  const [unitId, setUnitId] = useState("");
  const [activeKey, setActiveKey] = useState(null);

  const [showIdentity, setShowIdentity] = useState(false);
  const [idDesc, setIdDesc] = useState(null);
  const [liveDesc, setLiveDesc] = useState(null);
  const [serial, setSerial] = useState(user?.badgeId || "");
  const [dist, setDist] = useState(null);
  const [idErr, setIdErr] = useState("");
  const [showTranslatedTranscript, setShowTranslatedTranscript] = useState(false);
  const [translatingTranscript, setTranslatingTranscript] = useState(false);
  const [translationError, setTranslationError] = useState("");
  const [classificationReason, setClassificationReason] = useState("");
  const [classificationSummary, setClassificationSummary] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const fieldRefs = useRef(new Map());

  useEffect(() => {
    api.get(`/cases/${caseId}`).then(({ data }) => setCaseDoc(data)).catch(() => nav("/my-cases"));
    api.get("/units").then(({ data }) => setUnits(data)).catch(() => {});
    joinCase(caseId);
    const s = connectSocket();
    const onFinal = (p) =>
      p.caseId === caseId &&
      setCaseDoc((c) =>
        c ? {
        ...c,
        fields: p.fields,
        missingFields: p.missingFields || c.missingFields,
        transcript: p.transcript || c.transcript,
        classification: p.classification || c.classification,
      } : c
      );
    s.on("form:final", onFinal);
    return () => s.off("form:final", onFinal);
  }, [caseId, nav]);

  useEffect(() => {
    const summary = caseDoc?.classification?.summary || "";
    if (!summary || !np) { setClassificationSummary(summary); return; }
    let alive = true;
    api.post("/ai/translate", { text: summary, targetLanguage: "ne" })
      .then(({ data }) => { if (alive) setClassificationSummary(data.translatedText || summary); })
      .catch(() => { if (alive) setClassificationSummary(summary); });
    return () => { alive = false; };
  }, [caseDoc?.classification?.summary, np]);

  useEffect(() => {
    const reason = caseDoc?.classification?.reason || "";
    if (!reason || !np) { setClassificationReason(reason); return; }
    let alive = true;
    api.post("/ai/translate", { text: reason, targetLanguage: "ne" })
      .then(({ data }) => { if (alive) setClassificationReason(data.translatedText || reason); })
      .catch(() => { if (alive) setClassificationReason(reason); });
    return () => { alive = false; };
  }, [caseDoc?.classification?.reason, np]);

  function beginEdit(key) {
    const existing = fieldsByKey.get(key);
    setEditing(key);
    setDraftVal(existing?.value == null ? "" : String(existing.value));
    focusField(key);
  }

  async function translateTranscript() {
    const original = caseDoc.transcript?.originalText || "";
    if (!original) return;
    const currentTarget = caseDoc.transcript?.targetLanguage;
    const targetLanguage = currentTarget || (caseDoc.transcript?.detectedLanguage === "ne" ? "en" : "ne");
    if (caseDoc.transcript?.translatedText) {
      setShowTranslatedTranscript((v) => !v);
      return;
    }
    setTranslatingTranscript(true);
    setTranslationError("");
    try {
      const { data } = await api.post("/ai/translate", { text: original, targetLanguage });
      setCaseDoc((c) => ({ ...c, transcript: { ...c.transcript, translatedText: data.translatedText, targetLanguage } }));
      setShowTranslatedTranscript(true);
    } catch (e) {
      setTranslationError(e.response?.data?.error || (np ? "अनुवाद उपलब्ध भएन।" : "Translation is unavailable."));
    } finally {
      setTranslatingTranscript(false);
    }
  }

  useEffect(() => {
    if (!showIdentity) return;
    loadFaceModels().catch(() => setIdErr("Face models failed to load."));
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setIdErr(np ? "क्यामेरा उपलब्ध छैन।" : "Camera unavailable.");
      }
    })();
    return () => streamRef.current?.getTracks().forEach((x) => x.stop());
  }, [showIdentity, np]);

  const fieldsByKey = useMemo(() => {
    const m = new Map();
    (caseDoc?.fields || []).forEach((f) => m.set(f.key, f));
    return m;
  }, [caseDoc]);

  const weakFields = useMemo(
    () => (caseDoc?.fields || []).filter((f) => f.needsConfirmation || (f.confidence != null && f.confidence < 0.7)),
    [caseDoc]
  );

  function focusField(key) {
    setActiveKey(key);
    const el = fieldRefs.current.get(key);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function saveEdit() {
    setBusy(true);
    try {
      const { data } = await api.patch(`/cases/${caseId}/fields/${encodeURIComponent(editing)}`, {
        newValue: draftVal,
        reason: "officer correction",
      });
      setCaseDoc(data);
      setEditing(null);
      setActiveKey(null);
    } finally {
      setBusy(false);
    }
  }

  async function startReview() {
    const { data } = await api.post(`/cases/${caseId}/review`);
    setCaseDoc((c) => ({ ...c, status: data.status }));
  }

  async function onIdCard(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdErr("");
    const d = await getDescriptorFromFile(file);
    if (!d) return setIdErr(t("draft_id_failed"));
    setIdDesc(d);
    if (liveDesc) setDist(faceDistance(d, liveDesc));
  }

  async function captureLive() {
    if (!videoRef.current) return;
    setIdErr("");
    const d = await getDescriptorFromVideo(videoRef.current);
    if (!d) return setIdErr(np ? "फेस देखिएन।" : "No face detected.");
    setLiveDesc(d);
    if (idDesc) setDist(faceDistance(idDesc, d));
  }

  async function approve() {
    if (!liveDesc) return setIdErr(t("draft_id_failed"));
    if (dist != null && dist >= 0.55) return setIdErr(t("draft_no_match"));
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/approve`, {
        faceDescriptor: liveDesc,
        badgeId: serial || undefined,
      });
      setCaseDoc((c) => ({ ...c, status: data.status, approvalProof: data.approvalProof }));
      setShowIdentity(false);
      setToast(t("draft_match"));
    } catch (e) {
      setIdErr(e.response?.data?.error || t("draft_no_match"));
    } finally {
      setBusy(false);
    }
  }

  async function registerLocal() {
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/register`);
      setCaseDoc((c) => ({ ...c, status: data.status, receiptNo: data.receiptNo }));
      setToast(`${t("draft_registered")} ${data.receiptNo}`);
    } catch (e) {
      setToast(e.response?.data?.error || t("new_failed"));
    } finally {
      setBusy(false);
    }
  }

  async function sendToUnit() {
    if (!unitId) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/send`, { toUnit: unitId, matchReason: "officer confirmed" });
      setCaseDoc((c) => ({ ...c, status: data.status }));
      setToast(t("draft_sent"));
    } catch (e) {
      setToast(e.response?.data?.error || t("new_failed"));
    } finally {
      setBusy(false);
    }
  }

  if (!caseDoc) {
    return <div className="grid min-h-screen place-items-center bg-paper text-ink-soft/60">…</div>;
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />

      <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8">
        {/* Top toolbar */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StatusPill status={caseDoc.status} />
            <h1 className="font-mono text-sm text-ink-soft/70">{caseDoc.caseNo}</h1>
            {caseDoc.source && (
              <span className="rounded-full bg-sky-soft px-2 py-0.5 text-[11px] font-semibold uppercase text-navy">
                {caseDoc.source}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {caseDoc.status === "Draft" && (
              <Button variant="outline" onClick={startReview}>
                {np ? "समीक्षा सुरु" : "Start review"}
              </Button>
            )}
            {caseDoc.status === "InReview" && (
              <Button variant="gold" onClick={() => setShowIdentity(true)}>
                {t("draft_approve")}
              </Button>
            )}
            {caseDoc.status === "Approved" && (
              <>
                <Button variant="outline" loading={busy} onClick={registerLocal}>
                  {t("draft_register_local")}
                </Button>
                <Button variant="primary" loading={busy} onClick={sendToUnit} disabled={!unitId}>
                  {t("draft_send")}
                </Button>
              </>
            )}
          </div>
        </header>

        {/* Three-pane layout */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT RAIL — schedule-5 sections */}
          <aside className="lg:col-span-2">
            <div className="rounded-card border border-navy/8 bg-white p-3 shadow-[var(--shadow-card)] sticky top-24">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/50">
                {np ? "अनुसूची-५" : "Schedule 5"}
              </p>
              <ul className="mt-2 space-y-1">
                {SECTIONS.map((s) => {
                  const count = s.keys.filter((k) => fieldsByKey.get(k)).length;
                  const weakInSec = s.keys.filter((k) => {
                    const f = fieldsByKey.get(k);
                    return f && (f.needsConfirmation || (f.confidence != null && f.confidence < 0.7));
                  }).length;
                  return (
                    <li key={s.n}>
                      <button
                        onClick={() => {
                          const first = s.keys.find((k) => fieldsByKey.get(k));
                          if (first) focusField(first);
                        }}
                        className="w-full rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-paper"
                      >
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2 text-ink-soft/80">
                            <span className="font-mono text-[11px] text-leaf">{s.n}</span>
                            <span>{np ? s.np : s.en}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="rounded-full bg-paper-2 px-1.5 text-[10px] text-ink-soft/60">
                              {count}
                            </span>
                            {weakInSec > 0 && (
                              <span className="rounded-full bg-amber-soft px-1.5 text-[10px] font-semibold text-amber">
                                {weakInSec}
                              </span>
                            )}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>

          {/* CENTER — paper canvas */}
          <main className="lg:col-span-7">
            <div className="rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
              {/* Canvas toolbar */}
              <div className="flex items-center justify-between border-b border-navy/6 px-5 py-3 text-xs text-ink-soft/60">
                <span className="font-mono">{caseDoc.caseNo}</span>
                <span>
                  {np ? "पृष्ठ १ / १" : "Page 1 / 1"} · 100%
                </span>
              </div>

              {/* Paper */}
              <div className="px-6 py-8 md:px-10">
                {caseDoc.transcript?.originalText && (
                  <section className="mb-4 rounded-card border border-sky/25 bg-white p-4 shadow-[var(--shadow-card)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-navy">{np ? "मूल अडियो र अनुवाद" : "Original audio transcript & translation"}</h2>
                      <Button size="sm" variant="outline" loading={translatingTranscript} onClick={translateTranscript}>
                        {showTranslatedTranscript ? (np ? "मूल पाठ देखाउनुहोस्" : "Show original") : (np ? "अनुवाद देखाउनुहोस्" : "Show translation")}
                      </Button>
                    </div>
                    <p className="mt-2 text-[11px] uppercase tracking-wide text-ink-soft/50">
                      {np ? "मूल भाषा" : "Original"}: {caseDoc.transcript.detectedLanguage || "auto-detected"}
                    </p>
                    <p className="np mt-1 whitespace-pre-wrap text-sm leading-relaxed text-navy">
                      {showTranslatedTranscript && caseDoc.transcript.translatedText ? caseDoc.transcript.translatedText : caseDoc.transcript.originalText}
                    </p>
                    {translationError && <p className="mt-2 text-xs text-crimson">{translationError}</p>}
                    <p className="mt-2 text-[11px] text-ink-soft/55">{np ? "अनुवाद प्रमाणिकरणका लागि हो; मूल अडियो/पाठलाई आधिकारिक स्रोत मान्नुहोस्।" : "Translation is for verification; use the original audio and transcript as the source record."}</p>
                  </section>
                )}

                {caseDoc.classification && (
                  <section className="mb-4 rounded-card border border-amber/25 bg-amber-soft/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-navy">{np ? "AI मुद्दा वर्गीकरण" : "AI complaint classification"}</h2>
                      <span className="rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-amber">
                        {caseDoc.classification.reviewRequired ? (np ? "अधिकारीले जाँच्नुपर्ने" : "Officer review required") : (np ? "सुझाव" : "Suggested")}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-navy">{categoryLabel(caseDoc.classification.caseType, np)} {caseDoc.classification.confidence != null ? `· ${(caseDoc.classification.confidence * 100).toFixed(0)}%` : ""}</p>
                    {classificationSummary && <p className="mt-1 text-sm text-navy">{classificationSummary}</p>}
                    {classificationReason && <p className="mt-1 text-xs text-ink-soft/75">{classificationReason}</p>}
                  </section>
                )}

                <p className="text-center text-sm font-semibold text-ink-soft/75">
                  {np ? "जिल्ला प्रहरी कार्यालय" : "District Police Office"}
                </p>
                <h2 className="np mt-1 text-center text-xl font-bold text-navy">
                  जाहेरी दरखास्त — अनुसूची ५
                </h2>
                <p className="mt-1 text-center text-xs text-ink-soft/55">
                  {np ? "अनुसूची-५ बमोजिमको ढाँचा" : "Schedule 5 format"}
                </p>
                <div className="mx-auto mt-4 h-px w-full max-w-md bg-navy/10" />

                {SECTIONS.map((sec) => (
                  <section key={sec.n} className="mt-6">
                    <h3 className="np text-sm font-semibold text-navy">
                      {sec.n}. {np ? sec.np : sec.en}
                    </h3>

                    <dl className="mt-2 space-y-2">
                      {sec.keys.map((key) => {
                        const f = fieldsByKey.get(key);
                        const isEditing = editing === key;
                        const active = activeKey === key;
                        const band = confBand(f?.confidence);
                        const weak = f?.needsConfirmation || (f?.confidence != null && f.confidence < 0.7);

                        return (
                          <div
                            key={key}
                            ref={(el) => el && fieldRefs.current.set(key, el)}
                            className={`rounded-md px-2.5 py-2 transition-colors ${
                              active
                                ? "bg-leaf-soft/60 ring-1 ring-leaf/30"
                                : weak
                                ? "bg-amber-soft/50"
                                : "hover:bg-paper-2/60"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <dt className="text-[11px] uppercase tracking-wider text-ink-soft/50">
                                {key}
                              </dt>
                              <div className="flex items-center gap-1.5">
                                {f?.confidence != null && (
                                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${band.cls}`}>
                                    {band.label} {(f.confidence * 100).toFixed(0)}%
                                  </span>
                                )}
                                {f?.audioStart != null && f?.audioEnd > 0 && (
                                  <span className="font-mono text-[10px] text-ink-soft/55">
                                    {f.audioStart.toFixed(1)}s–{f.audioEnd.toFixed(1)}s
                                  </span>
                                )}
                              </div>
                            </div>

                            <dd className="mt-1">
                              {isEditing ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    autoFocus
                                    value={draftVal}
                                    onChange={(e) => setDraftVal(e.target.value)}
                                    className="np flex-1 rounded-md border border-navy/15 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-gold/35"
                                  />
                                  <Button size="sm" loading={busy} onClick={saveEdit}>
                                    {t("draft_save")}
                                  </Button>
                                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                                    {t("draft_cancel")}
                                  </Button>
                                </div>
                              ) : f ? (
                                <div className="flex items-start justify-between gap-2">
                                  <p
                                    className={`np text-[16px] font-medium leading-relaxed ${
                                      weak ? "text-amber" : "text-navy"
                                    }`}
                                  >
                                    {String(f.value ?? "—")}
                                  </p>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditing(key);
                                      setDraftVal(f.value ?? "");
                                    }}
                                  >
                                    {t("draft_edit")}
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between">
                                  <p className="text-sm italic text-ink-soft/40">
                                    {np ? "उल्लेख छैन" : "Not stated"}
                                  </p>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      setEditing(key);
                                      setDraftVal("");
                                    }}
                                  >
                                    {t("draft_edit")}
                                  </Button>
                                </div>
                              )}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </section>
                ))}

                <div className="mt-8 border-t border-navy/10 pt-4 text-xs text-ink-soft/60">
                  <p className="np">
                    ७. यो दरखास्तको व्यहोरा ठिक साँचो छ, झुट्टा व्यहोरा लेखेको ठहरे कानून बमोजिम सहुँला बुझाउँला।
                  </p>
                  <p className="mt-2">
                    {caseDoc.approvalProof?.officerName && (
                      <>
                        {np ? "स्वीकृत गर्ने अधिकारी" : "Approved by"}:{" "}
                        <strong>{caseDoc.approvalProof.officerName}</strong>{" "}
                        {caseDoc.approvalProof.badgeId && `· ${caseDoc.approvalProof.badgeId}`}
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </main>

          {/* RIGHT RAIL — AI flagged items + identity + station */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="rounded-card border border-navy/8 bg-white p-4 shadow-[var(--shadow-card)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">
                {np ? "AI ले औंल्याएका कुरा" : "Flagged by AI"}
              </p>

              {weakFields.length === 0 && (caseDoc.missingFields || []).length === 0 && (
                <p className="mt-3 text-xs text-ink-soft/55">
                  {np ? "सबै फिल्ड पुष्टि भयो।" : "All fields look confirmed."}
                </p>
              )}

              <ul className="mt-3 space-y-2">
                {weakFields.map((f) => {
                  const band = confBand(f.confidence);
                  return (
                    <li key={f.key} className="rounded-lg border border-amber/20 bg-amber-soft/40 p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-amber">LOW CONFIDENCE</span>
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${band.cls}`}>
                          {(f.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs font-mono text-navy">{f.key}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2 w-full"
                        onClick={() => focusField(f.key)}
                      >
                        {np ? "जाँच्नुहोस्" : "Review"}
                      </Button>
                    </li>
                  );
                })}

                {(caseDoc.missingFields || []).map((m) => (
                  <li key={m.key} className="rounded-lg border border-crimson/20 bg-crimson-soft/40 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-crimson">{np ? "छुटेको" : "MISSING"}</span>
                      <Button size="sm" variant="outline" onClick={() => beginEdit(m.key)}>
                        {np ? "भर्नुहोस्" : "Fill field"}
                      </Button>
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-navy">{fieldLabel(m.key, np)}</p>
                    <p className="np mt-1 text-xs text-navy">{missingQuestion(m.key, m.question, np)}</p>
                  </li>
                ))}
              </ul>
            </div>

            {caseDoc.status === "Approved" && (
              <div className="rounded-card border border-navy/8 bg-white p-4 shadow-[var(--shadow-card)]">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">
                  {t("draft_unit")}
                </p>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm"
                >
                  <option value="">{t("draft_unit_pick")}</option>
                  {units.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.type})
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-ink-soft/55">{t("draft_sent")}</p>
              </div>
            )}

            {toast && (
              <div className="rounded-xl bg-gold-soft px-4 py-3 text-sm text-navy">{toast}</div>
            )}
          </aside>
        </div>
      </div>

      {showIdentity && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-card bg-white shadow-[var(--shadow-lift)]">
            <header className="flex items-center justify-between border-b border-navy/6 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-navy">{t("draft_identity")}</h3>
                <p className="text-xs text-ink-soft/60">{t("draft_identity_sub")}</p>
              </div>
              <button
                onClick={() => setShowIdentity(false)}
                className="text-xl leading-none text-ink-soft/40 hover:text-navy"
              >
                ×
              </button>
            </header>

            <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">
                  {t("draft_id_upload")}
                </p>
                <label className="block cursor-pointer rounded-xl border-2 border-dashed border-navy/15 p-4 text-center text-sm text-ink-soft/70 hover:border-gold">
                  <input type="file" accept="image/*" className="hidden" onChange={onIdCard} />
                  {idDesc ? (np ? "परिचयपत्र पढियो ✓" : "ID card read ✓") : t("draft_id_upload")}
                </label>
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-medium text-ink-soft">
                    {t("draft_serial")}
                  </label>
                  <input
                    value={serial}
                    onChange={(e) => setSerial(e.target.value)}
                    className="w-full rounded-lg border border-navy/15 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">
                  {t("draft_capture")}
                </p>
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-navy/10">
                  <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
                </div>
                <Button type="button" variant="outline" className="mt-2 w-full" onClick={captureLive}>
                  {liveDesc ? t("draft_capture_done") : t("draft_capture")}
                </Button>
              </div>
            </div>

            <div className="border-t border-navy/6 px-6 py-4">
              {dist != null && (
                <div
                  className={`rounded-lg px-3 py-2 text-sm ${
                    dist < 0.55 ? "bg-leaf-soft text-leaf" : "bg-crimson-soft text-crimson"
                  }`}
                >
                  {dist < 0.55
                    ? `${t("draft_match")} · ${Math.round((1 - dist) * 100)}%`
                    : `${t("draft_no_match")} · ${dist.toFixed(3)}`}
                </div>
              )}
              {idErr && (
                <p className="mt-3 rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{idErr}</p>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowIdentity(false)}>
                  {t("draft_cancel")}
                </Button>
                <Button
                  type="button"
                  variant="gold"
                  loading={busy}
                  onClick={approve}
                  disabled={!liveDesc || (dist != null && dist >= 0.55)}
                >
                  {t("draft_confirm_btn")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}