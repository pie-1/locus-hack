import { useLocation, Link } from "react-router-dom";
import Nav from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";

export default function CitizenConfirmation() {
  const location = useLocation();
  const { caseNo, trackingToken } = location.state || {};

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <main className="mx-auto max-w-2xl px-5 py-12 text-center">
        <div className="rounded-card border border-leaf/20 bg-leaf-soft p-8 shadow-[var(--shadow-card)]">
          <h1 className="text-3xl font-bold text-ink">Complaint Submitted</h1>
          <p className="mt-4 text-ink-soft">Your complaint has been successfully registered.</p>

          <div className="mt-8 space-y-2">
            <p className="text-sm font-medium text-ink-soft">Case Number</p>
            <p className="text-4xl font-bold text-navy">{caseNo || "N/A"}</p>
          </div>

          <div className="mt-8 text-sm text-ink-soft/70">
            Keep this case number to track your report's progress.
          </div>
        </div>

        <div className="mt-8 flex justify-center gap-4">
          <Link to="/">
            <Button variant="outline">Back to Home</Button>
          </Link>
          <Link to={`/track?token=${trackingToken}`}>
            <Button variant="primary">Track Complaint</Button>
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
