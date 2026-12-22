import HeroSection from "@/components/HeroSection";
import ColumnsShowcaseSection from "@/components/ColumnsShowcaseSection";
import PortfolioDeckSection from "@/components/PortfolioDeckSection";
import LightFlowCanvas from "@/components/LightFlowCanvas";
import FooterSection from "@/components/FooterSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";

export default function Home() {
  return (
    <div className="w-full relative bg-[#141314]">
      <HeroSection />
      <LightFlowCanvas>
        <ColumnsShowcaseSection />
        <PortfolioDeckSection />
      </LightFlowCanvas>
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>
    </div>
  );
}
