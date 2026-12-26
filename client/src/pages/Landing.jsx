import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import HeroSection from "./landing/HeroSection";
import HowItWorksSection from "./landing/HowItWorksSection";
import ProvenanceSection from "./landing/ProvenanceSection";
import ControlRoomSection from "./landing/ControlRoomSection";
import CitizenSection from "./landing/CitizenSection";
import RulesSection from "./landing/RulesSection";
import ClosingSection from "./landing/ClosingSection";
import "./landing/landing.css";

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <HeroSection />
      <HowItWorksSection />
      <ProvenanceSection />
      <ControlRoomSection />
      <CitizenSection />
      <RulesSection />
      <ClosingSection />
      <Footer />
    </div>
  );
}