import HeroSection from "@/components/HeroSection";
import ColumnsShowcaseSection from "@/components/ColumnsShowcaseSection";
import PortfolioDeckSection from "@/components/PortfolioDeckSection";
import FooterSection from "@/components/FooterSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";
import SectionCurtainParallax from "@/components/SectionCurtainParallax";

export default function Home() {
  return (
    <div className="w-full relative bg-[#141314]">
      <HeroSection />
      <SectionCurtainParallax>
        <ColumnsShowcaseSection />
      </SectionCurtainParallax>
      <PortfolioDeckSection />
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>
    </div>
  );
}
