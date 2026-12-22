import ContactSection from "@/components/ContactSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";
import FooterSection from "@/components/FooterSection";

export default function ContactoPage() {
  return (
    <div className="relative w-full bg-[#141314]">
      <ContactSection />
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>
    </div>
  );
}
