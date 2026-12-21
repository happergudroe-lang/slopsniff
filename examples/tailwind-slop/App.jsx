// Deliberately generic AI-generated React + Tailwind landing hero.
// Used to prove slopsniff reads JSX and utility classes, not only plain HTML/CSS.
import { useState } from 'react';

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute -top-40 left-1/2 mx-auto h-[520px] w-[520px] rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 blur-3xl opacity-40" />

      <section className="relative mx-auto max-w-4xl px-6 py-28 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-purple-200 backdrop-blur-xl">
          ✨ AI-Powered Platform
        </span>

        <h1 className="mt-6 text-center text-5xl font-extrabold tracking-tight">
          <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
            Unlock the future of work
          </span>{' '}
          🚀
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-center text-lg text-slate-300">
          Seamlessly elevate your workflow and supercharge your team. Everything you need to ship 10x faster — in minutes, not hours.
        </p>

        <div className="mt-10 flex justify-center gap-4">
          <button
            onClick={() => setOpen(!open)}
            className="rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-8 py-4 font-bold shadow-2xl transition-all hover:scale-105 animate-pulse"
          >
            Get Started Free
          </button>
          <a href="#features" className="rounded-full border border-white/20 bg-white/5 px-8 py-4 backdrop-blur-xl">
            Learn More
          </a>
        </div>

        <p className="mt-8 text-center text-sm text-slate-400">
          ★★★★★ Trusted by 10,000+ teams worldwide. Loved by founders everywhere.
        </p>
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-3 gap-6 px-6 pb-24">
        {['⚡ Lightning Fast', '🎯 AI Insights', '🔥 Built for Teams'].map((title) => (
          <article key={title} className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-xl transition-all">
            <h3 className="text-xl font-bold text-white">{title}</h3>
            <p className="mt-3 text-slate-400">Empower your team with cutting-edge, world-class automation that unlocks seamless results.</p>
          </article>
        ))}
      </section>
    </main>
  );
}
