import { HeroWorkbench } from "@/components/workbench/hero-workbench";
import { EditorialProof } from "@/components/landing/editorial-proof";
import { JsonLd } from "@/components/seo/json-ld";
import { buildHomeFaqJsonLd } from "@/lib/seo";

export default function HomePage() {
  return (
    <>
      <JsonLd data={buildHomeFaqJsonLd()} />
      <div className="page-container">
        <HeroWorkbench />
      </div>
      <EditorialProof />
    </>
  );
}
