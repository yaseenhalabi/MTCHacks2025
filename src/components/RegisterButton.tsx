import { REGISTRATION_COPY } from "../config/event";
import { useRegistrationState } from "../registration/registrationState";

type RegisterButtonProps = {
  /** "solid" = main call to action, "compact" = navbar size */
  variant?: "solid" | "compact";
  className?: string;
};

export default function RegisterButton({
  variant = "solid",
  className,
}: RegisterButtonProps) {
  const state = useRegistrationState();
  const classes = [
    "register-button",
    variant === "compact" ? "register-button--compact" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  if (state === "full") {
    return (
      <span className={`${classes} register-button--disabled`} aria-disabled="true">
        {REGISTRATION_COPY.full.cta}
      </span>
    );
  }

  return (
    <a className={classes} href="/register">
      {REGISTRATION_COPY[state ?? "open"].cta}
    </a>
  );
}
