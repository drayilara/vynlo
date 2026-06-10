import "./landing.css";
import Nav from "./_components/landing/Nav";
import HeroSection from "./_components/landing/HeroSection";
import ProofSection from "./_components/landing/ProofSection";
import HowItWorksSection from "./_components/landing/HowItWorksSection";
import AiActorsSection from "./_components/landing/AiActorsSection";
import WhoItsForSection from "./_components/landing/WhoItsForSection";
import ObjectionsSection from "./_components/landing/ObjectionsSection";
import PricingSection from "./_components/landing/PricingSection";
import ComparisonSection from "./_components/landing/ComparisonSection";
import FaqSection from "./_components/landing/FaqSection";
import FinalCtaSection from "./_components/landing/FinalCtaSection";
import Footer from "./_components/landing/Footer";

export default function Home() {
  return (
    <div className="vynlo bg-[var(--bg)] text-[var(--fg)] w-full min-h-full pt-[72px]">
      <Nav />
      <HeroSection />
      <ProofSection />
      <HowItWorksSection />
      <AiActorsSection />
      <WhoItsForSection />
      <ObjectionsSection />
      <PricingSection />
      <ComparisonSection />
      <FaqSection />
      <FinalCtaSection />
      <Footer />
    </div>
  );
}
