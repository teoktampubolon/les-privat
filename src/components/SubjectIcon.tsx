import { Atom, FlaskConical, Sigma } from "lucide-react";
import type { SubjectSlug } from "@/lib/subjects";

interface SubjectIconProps {
  slug: SubjectSlug;
  className?: string;
}

export function SubjectIcon({ slug, className = "h-5 w-5" }: SubjectIconProps) {
  switch (slug) {
    case "fisika":
      return <Atom className={className} />;
    case "matematika":
      return <Sigma className={className} />;
    case "kimia":
      return <FlaskConical className={className} />;
  }
}
