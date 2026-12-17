import HeroSection from "@/components/HeroSection";
import ColumnsShowcaseSection from "@/components/ColumnsShowcaseSection";
import FooterSection from "@/components/FooterSection";

export default function Home() {
  return (
    <div className="w-full relative">
      <HeroSection />
      <ColumnsShowcaseSection />
      <FooterSection />
    </div>
  );
}
