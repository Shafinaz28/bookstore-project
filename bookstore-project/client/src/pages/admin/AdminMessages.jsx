import { useEffect, useState } from "react";
import api, { apiError } from "../../api/axios";

// Messages sent from the Contact us form, newest first.
export default function AdminMessages() {
  const [state, setState] = useState({ status: "loading", messages: [], error: "" });

  useEffect(() => {
    let alive = true;
    api.get("/admin/messages")
      .then((res) => alive && setState({ status: "done", messages: res.data.messages, error: "" }))
      .catch((err) => alive && setState({ status: "failed", messages: [], error: apiError(err, "Could not load messages") }));
    return () => { alive = false; };
  }, []);

  return (
    <div>
      <h1 className="mb-4 font-serif text-2xl font-bold">Messages</h1>
      {state.status === "loading" && <p className="text-slate-500">Loading...</p>}
      {state.status === "failed" && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{state.error}</p>}
      {state.status === "done" && state.messages.length === 0 && (
        <p className="rounded-lg bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">No messages yet.</p>
      )}
      <ul className="space-y-3">
        {state.messages.map((m) => (
          <li key={m.id} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">
                {m.name}{" "}
                <a href={`mailto:${m.email}`} className="text-sm font-normal text-brand hover:underline">{m.email}</a>
                {m.phone && <a href={`tel:${m.phone}`} className="ml-3 text-sm font-normal text-slate-500 hover:underline">{m.phone}</a>}
              </p>
              <time className="text-xs text-slate-500" dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString("en-IN")}</time>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{m.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
