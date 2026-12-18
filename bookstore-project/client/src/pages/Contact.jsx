import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import api, { apiError } from "../api/axios";
import PageBanner from "../components/PageBanner";

// ---- Your shop's details. REPLACE these placeholders with your real ones before going live. ----
const CONTACT = {
  phones: ["Toll-Free: 1800 000 0000", "Phone: +91 00000 00000"],
  emails: ["info@example.com", "support@example.com"],
  address: "Your shop address, City, State, PIN code",
  map: "",      // your real address, to show it on a map beside the form. Empty: no map.
};

const BOXES = [
  { icon: Phone, title: "Phone", lines: CONTACT.phones, href: (l) => `tel:${l.replace(/[^\d+]/g, "")}` },
  { icon: Mail, title: "Email", lines: CONTACT.emails, href: (l) => `mailto:${l}` },
  { icon: MapPin, title: "Address", lines: CONTACT.address ? [CONTACT.address] : [] },
].filter((b) => b.lines.length > 0);

function InfoBox({ icon: Icon, title, lines, href }) {
  return (
    <div className="h-full border border-ink px-6 py-5">
      <span className="flex h-9 w-9 items-center justify-center bg-ink text-white"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <h2 className="mt-4 font-serif text-base font-bold">{title}</h2>
      <div className="mt-2 space-y-1 text-xs leading-relaxed text-slate-500">
        {lines.map((l) => <p key={l}>{href ? <a href={href(l)} className="hover:text-brand">{l}</a> : l}</p>)}
      </div>
    </div>
  );
}

const empty = { name: "", email: "", phone: "", message: "" };

function ContactForm() {
  const [form, setForm] = useState(empty);
  const [state, setState] = useState({ status: "idle", error: "" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: "sending", error: "" });
    try {
      await api.post("/contact", form);
      setForm(empty);
      setState({ status: "sent", error: "" });
    } catch (err) {
      setState({ status: "idle", error: apiError(err, "Your message could not be sent. Please try again.") });
    }
  };
  const input = "w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-brand";

  return (
    <section>
      <h2 className="font-serif text-2xl font-bold">Contact Form</h2>
      {state.status === "sent" && (
        <p role="status" className="mt-5 bg-green-50 p-4 text-sm text-green-800">Thank you! Your message has been sent. We'll get back to you soon.</p>
      )}
      {state.error && <p role="alert" className="mt-5 bg-red-50 p-4 text-sm text-red-700">{state.error}</p>}
      <form onSubmit={submit} className="mt-5 space-y-4">
        <input name="name" value={form.name} onChange={change} placeholder="Name" aria-label="Name" required minLength={2} maxLength={100} className={input} />
        <input name="email" type="email" value={form.email} onChange={change} placeholder="Email" aria-label="Email" required className={input} />
        <input name="phone" type="tel" value={form.phone} onChange={change} placeholder="Phone number" aria-label="Phone number" maxLength={30} className={input} />
        <textarea name="message" value={form.message} onChange={change} placeholder="Comment" aria-label="Comment" required minLength={5} maxLength={2000} rows={4} className={input} />
        <button disabled={state.status === "sending"} className="w-48 bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {state.status === "sending" ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
}

export default function Contact() {
  return (
    <div>
      <PageBanner title="Contact Us" />
      <div className="mx-auto max-w-6xl px-4 py-16">
        {/* Phone · Email · Address in one row */}
        {BOXES.length > 0 && (
          <div className={`grid gap-5 sm:grid-cols-2 ${BOXES.length === 3 ? "lg:grid-cols-3" : ""}`}>
            {BOXES.map((b) => <InfoBox key={b.title} {...b} />)}
          </div>
        )}

        {/* Map on the left, form on the right (form alone when there is no map) */}
        <div className={`grid gap-10 ${BOXES.length > 0 ? "mt-14" : ""} ${CONTACT.map ? "md:grid-cols-2" : "mx-auto max-w-3xl"}`}>
          {CONTACT.map && (
            <iframe title="Map" src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.map)}&output=embed`}
              className="h-80 w-full border-0 md:h-full md:min-h-96" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          )}
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
