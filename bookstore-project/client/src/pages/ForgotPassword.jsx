import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { requestPasswordReset } from "../features/auth/authSlice";

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", error: "", devLink: null });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "loading", error: "", devLink: null });
    try {
      const { devLink } = await dispatch(requestPasswordReset(email)).unwrap();
      setState({ status: "sent", error: "", devLink });
    } catch (err) {
      setState({ status: "idle", error: err, devLink: null });
    }
  };

  if (state.status === "sent") {
    return (
      <div className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <h1 className="font-serif text-3xl font-bold">Check your email</h1>
        <p className="text-slate-600">
          If an account exists for <b>{email}</b>, we've sent a link to reset the password. The link works for 30 minutes.
        </p>
        {state.devLink && (
          <div className="rounded border border-dashed border-amber-400 bg-amber-50 p-3 text-sm">
            <p className="font-semibold text-amber-800">Development only</p>
            <p className="text-amber-800">JSON Server can't send email, so here is the link that would be emailed:</p>
            <Link to={state.devLink} className="mt-1 inline-block font-semibold text-brand underline">Reset your password</Link>
          </div>
        )}
        <p className="text-sm text-slate-500">
          Didn't get it? <button onClick={() => setState({ status: "idle", error: "", devLink: null })} className="font-semibold text-brand">Try again</button>
          {" "}or <Link to="/login" className="font-semibold text-brand">back to log in</Link>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Forgot your password?</h1>
      <p className="text-sm text-slate-500">Enter your account's email and we'll send you a link to choose a new password.</p>
      {state.error && <p role="alert" className="rounded bg-red-100 p-3 text-sm text-red-700">{state.error}</p>}
      <div>
        <label htmlFor="forgot-email" className="mb-1 block text-sm font-semibold">Email</label>
        <input id="forgot-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border border-slate-300 p-2.5" required />
      </div>
      <button disabled={state.status === "loading"} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {state.status === "loading" ? "Sending..." : "Send reset link"}
      </button>
      <p className="text-center text-sm"><Link to="/login" className="font-semibold text-brand">Back to log in</Link></p>
    </form>
  );
}
