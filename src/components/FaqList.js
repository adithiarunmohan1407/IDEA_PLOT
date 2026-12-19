"use client";

import { useState } from "react";

const FAQS = [
  {
    q: "What exactly is IDEA PLOT?",
    a: "IDEA PLOT is an AI-powered workspace that helps engineering students discover final-year project ideas. You set your course and domains, the AI generates tailored ideas with tech stacks and skills, and you can read full briefs, shortlist favourites and compare finalists.",
  },
  {
    q: "Do I need my own AI API key?",
    a: "Browsing the curated starter projects works without any key. To use AI generation, project briefs and comparisons, you add your own AI_API_KEY (OpenAI-compatible) to the environment — locally in .env and on Vercel. Setup takes about five minutes and is documented step by step.",
  },
  {
    q: "Does my data sync across devices?",
    a: "Yes. Your account, profile, course, domains, saved projects, shortlist and preferences live in a PostgreSQL database on the server. Log in with the same credentials on your laptop or phone and everything is there — nothing important is stored only in your browser.",
  },
  {
    q: "How secure is my account?",
    a: "Passwords are hashed with bcrypt, session tokens are random 256-bit values stored only as HMAC-signed hashes in the database, cookies are HTTP-only and SameSite, and the AI key is used exclusively on the server — it is never sent to the browser.",
  },
  {
    q: "Can I use it on mobile?",
    a: "Every page is fully responsive — generate ideas, manage your shortlist and edit your profile from a phone or tablet with the same account.",
  },
  {
    q: "How do I deploy my own copy?",
    a: "The project ships with complete guides: docs/ENVIRONMENT.md for API keys, docs/GITHUB.md for pushing to GitHub, and docs/VERCEL.md for a beginner-friendly, step-by-step deployment to Vercel with Neon PostgreSQL.",
  },
];

export default function FaqList() {
  const [open, setOpen] = useState(0);

  return (
    <div className="faq-list">
      {FAQS.map((f, i) => (
        <div key={i} className={`faq-item ${open === i ? "open" : ""}`}>
          <button
            className="faq-q"
            onClick={() => setOpen(open === i ? -1 : i)}
            aria-expanded={open === i}
          >
            {f.q}
            <span className="arrow" aria-hidden="true">
              <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </span>
          </button>
          <div className="faq-a">
            <div className="faq-a-inner">{f.a}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
