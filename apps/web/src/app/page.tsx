import { HeroWorkbench } from "@/components/workbench/hero-workbench";
import { EditorialProof } from "@/components/landing/editorial-proof";

export default function HomePage() {
  return (
    <>
      <div className="page-container">
        <HeroWorkbench />
      </div>
      <EditorialProof />
    </>
  );
}
