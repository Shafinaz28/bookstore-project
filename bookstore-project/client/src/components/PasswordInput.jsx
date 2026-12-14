import { useState } from "react";

// Password field with a Show / Hide button.
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className="w-full rounded border border-slate-300 p-2.5 pr-16" />
      <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-slate-500 hover:text-brand">
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
