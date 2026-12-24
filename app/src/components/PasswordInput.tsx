import { useState, type InputHTMLAttributes } from "react";
import { useApp } from "../context/AppContext";
import { pick } from "../lib/i18n";
import { Icon } from "./Icon";

export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { locale } = useApp();
  const [visible, setVisible] = useState(false);
  return (
    <div className="secret">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        aria-pressed={visible}
        aria-label={pick(locale, "Afficher le mot de passe", "Show password")}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon name="eye" />
      </button>
    </div>
  );
}
