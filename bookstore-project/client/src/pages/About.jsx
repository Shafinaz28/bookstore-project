import { useState } from "react";
import { Link } from "react-router-dom";
import { BookHeart, Glasses, Library, Star, User } from "lucide-react";
import PageBanner from "../components/PageBanner";
import Photo from "../components/Photo";

// ---- Content: edit here ----

// Picture for each block: client/public/images/about/<image>.jpg. Until it exists, an icon panel is shown.
const STORY = [
  {
    icon: BookHeart, image: "reading", title: "Give life to reading",
    text: [
      "We started BookStore with a simple belief: a good book can change a day, and sometimes a life. Our shelves are filled with stories that entertain, teach and stay with you long after the last page.",
      "From timeless classics to this season's new arrivals, every book is chosen so that readers of every age can find something they will love.",
    ],
  },
  {
    icon: Library, image: "knowledge", title: "Seed of knowledge",
    text: [
      "Books are where curiosity grows. Alongside fiction you'll find history, biographies, self-help, business and cookery, so there is always something new to learn.",
      "Browse by category, search by title or author, or let our best sellers and daily deals point you to your next favourite.",
    ],
  },
  {
    icon: Glasses, image: "bookworms", title: "Best for bookworms",
    text: [
      "Shopping with us is easy. Order in a few clicks, pay by card online or on delivery, and get your books at your door, with free shipping on bigger orders.",
      "Changed your mind? Returns are hassle free, and our support team is here to help whenever you need us.",
    ],
  },
];

// Real customer quotes only. Example:
// { name: "Priya S.", role: "Customer", quote: "Fast delivery and a great choice of books.", stars: 5, photo: "/images/about/priya.jpg" }
const TESTIMONIALS = [];

// Your team. Example: { name: "Anita Rao", role: "Founder", photo: "/images/about/anita.jpg" }
const TEAM = [];

// ---- Layout ----

function SectionTitle({ children }) {
  return (
    <>
      <h2 className="text-center font-serif text-2xl font-bold uppercase tracking-wide">{children}</h2>
      <span className="mx-auto mt-3 block h-0.5 w-12 bg-brand" aria-hidden="true" />
    </>
  );
}

// Picture with a coloured frame offset behind it; flipped blocks put the frame on the other side.
function FramedPicture({ image, icon: Icon, flip }) {
  return (
    <div className="relative">
      <div className={`absolute -top-5 h-[85%] w-[92%] bg-brand ${flip ? "-right-5" : "-left-5"}`} aria-hidden="true" />
      <div className="relative aspect-4/3 overflow-hidden bg-cream">
        <Photo src={`/images/about/${image}.jpg`} alt="" className="h-full w-full object-cover"
          fallback={<div className="flex h-full items-center justify-center"><Icon className="h-20 w-20 text-brand/40" strokeWidth={1} aria-hidden="true" /></div>} />
      </div>
    </div>
  );
}

function Testimonials() {
  const [i, setI] = useState(0);
  if (TESTIMONIALS.length === 0) return null;
  const t = TESTIMONIALS[i];
  return (
    <section className="bg-cream py-16">
      <SectionTitle>Testimonial</SectionTitle>
      <div key={i} className="fade-in mx-auto mt-10 max-w-2xl px-4 text-center">
        <div className="mx-auto h-24 w-24 overflow-hidden bg-white">
          {t.photo
            ? <Photo src={t.photo} alt={t.name} className="h-full w-full object-cover" fallback={<User className="m-6 h-12 w-12 text-slate-300" />} />
            : <User className="m-6 h-12 w-12 text-slate-300" aria-hidden="true" />}
        </div>
        <p className="mt-6 text-sm leading-relaxed text-slate-600">{t.quote}</p>
        {t.stars > 0 && (
          <p className="mt-4 flex justify-center gap-1" aria-label={`${t.stars} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 text-brand ${n <= t.stars ? "fill-brand" : ""}`} aria-hidden="true" />)}
          </p>
        )}
        <p className="mt-4 text-sm font-bold text-brand">{t.name}</p>
        {t.role && <p className="text-xs text-slate-600">{t.role}</p>}
      </div>
      {TESTIMONIALS.length > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          {TESTIMONIALS.map((x, n) => (
            <button key={x.name} onClick={() => setI(n)} aria-label={`Testimonial ${n + 1}`} aria-current={n === i}
              className={`h-2 w-2 rounded-full ${n === i ? "bg-brand" : "bg-brand/25"}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function Team() {
  if (TEAM.length === 0) return null;
  return (
    <section className="mx-auto max-w-5xl px-4 py-16">
      <SectionTitle>About Our Team</SectionTitle>
      <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {TEAM.map((m) => (
          <li key={m.name} className="text-center">
            <div className="aspect-6/7 overflow-hidden bg-slate-100">
              {m.photo
                ? <Photo src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                : <div className="flex h-full items-center justify-center"><User className="h-20 w-20 text-slate-300" strokeWidth={1} aria-hidden="true" /></div>}
            </div>
            <p className="mt-5 font-serif text-xl font-bold">{m.name}</p>
            <p className="mt-1 text-sm text-slate-600">{m.role}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function About() {
  return (
    <div>
      <PageBanner title="About us" />

      <div className="mx-auto max-w-6xl space-y-20 px-6 py-20">
        {STORY.map((s, n) => {
          const flip = n % 2 === 1;
          return (
            <section key={s.title} className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
              <div className={flip ? "md:order-2" : ""}><FramedPicture image={s.image} icon={s.icon} flip={flip} /></div>
              <div className={flip ? "md:order-1 md:text-right" : ""}>
                <s.icon className={`h-7 w-7 text-brand ${flip ? "md:ml-auto" : ""}`} strokeWidth={1.5} aria-hidden="true" />
                <h2 className="mt-3 font-serif text-3xl font-bold">{s.title}</h2>
                {s.text.map((p) => <p key={p} className="mt-4 text-sm leading-relaxed text-slate-600">{p}</p>)}
              </div>
            </section>
          );
        })}
        <div className="text-center">
          <Link to="/?all=1" className="inline-block bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Browse all books</Link>
        </div>
      </div>

      <Testimonials />
      <Team />
    </div>
  );
}
