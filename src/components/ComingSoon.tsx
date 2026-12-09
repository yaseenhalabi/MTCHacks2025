import type { ReactNode } from "react";

type ComingSoonProps = {
  icon: ReactNode;
  title: string;
  children: ReactNode;
};

/** Placeholder for sections whose details haven't been announced yet. */
export default function ComingSoon({ icon, title, children }: ComingSoonProps) {
  return (
    <div className="coming-soon">
      <div className="coming-soon-icon" aria-hidden="true">
        {icon}
      </div>
      <span className="coming-soon-badge">To be announced</span>
      <h2 className="coming-soon-title">{title}</h2>
      <p className="coming-soon-text">{children}</p>
    </div>
  );
}
