import React from 'react'
import './portfolio.css'

// ─────────────────────────────────────────────────────────────
//  PORTFOLIO CONTENT — this is where YOUR real site goes.
//  Paste your own sections/components here. Everything inside
//  <Portfolio> is shown on the laptop screen and then expands to
//  fill the browser window. It scrolls and is fully clickable.
//  (Placeholder text below — replace with your own.)
// ─────────────────────────────────────────────────────────────
export default function Portfolio({ onBack }) {
  return (
    <div className="pf">
      <header className="pf-nav">
        <strong>Your Name</strong>
        <nav>
          <a href="#pf-about">About</a>
          <a href="#pf-work">Work</a>
          <a href="#pf-contact">Contact</a>
          <button onClick={onBack}>Close laptop</button>
        </nav>
      </header>

      <section className="pf-hero">
        <h1>Hi, I’m Your Name.</h1>
        <p>I design and build things for the web.</p>
      </section>

      <section id="pf-about" className="pf-sec">
        <h2>About</h2>
        <p>Replace this with a few lines about you.</p>
      </section>

      <section id="pf-work" className="pf-sec">
        <h2>Work</h2>
        <p>Your projects go here.</p>
      </section>

      <section id="pf-contact" className="pf-sec">
        <h2>Contact</h2>
        <p><a href="mailto:you@example.com">you@example.com</a></p>
      </section>
    </div>
  )
}
