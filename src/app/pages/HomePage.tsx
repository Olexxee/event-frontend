import { Link } from "react-router-dom";

const modules = [
  {
    number: "01",
    name: "Events",
    description: "Find the rooms, people and moments worth showing up for.",
    status: "Explore now",
    className: "module-events",
    href: "/events",
    action: "Explore events",
  },
  {
    number: "02",
    name: "Vybe",
    description: "A new way to discover places and experiences. We're preparing the launch.",
    status: "Staged launch",
    className: "module-vybe",
    href: "/vybe",
    action: "See what's coming",
  },
  {
    number: "03",
    name: "Connect",
    description: "A future connection layer shaped around shared experiences. Its purpose and privacy rules are still being defined.",
    status: "Being defined",
    className: "module-connect",
    href: "/connect",
    action: "See what’s planned",
  },
] as const;

export function HomePage() {
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-hero-copy">
          <p className="home-eyebrow"><span className="eyebrow-spark" aria-hidden="true">✳</span> GOOD PLANS START HERE</p>
          <h1 id="home-hero-title">Find the feeling.<br /><span>Make the memory.</span></h1>
          <p className="home-hero-description">
            Discover the events and experiences worth stepping out for — then make them yours.
          </p>
          <div className="home-hero-actions">
            <Link className="button-primary" to="/events">Explore events <span aria-hidden="true">↗</span></Link>
            <Link className="button-quiet" to="/organizer">Bring people together <span aria-hidden="true">→</span></Link>
          </div>
          <div className="home-hero-footnote">
            <span className="live-indicator" aria-hidden="true" />
            <span>For the nights out, the new discoveries and everything in between.</span>
          </div>
        </div>

        <div className="home-art" aria-hidden="true">
          <div className="art-orbit art-orbit-one" />
          <div className="art-orbit art-orbit-two" />
          <div className="art-glow art-glow-violet" />
          <div className="art-glow art-glow-coral" />
          <div className="art-poster">
            <div className="poster-topline"><span>YOUR CITY</span><span>YOUR MOMENT</span></div>
            <div className="poster-sun" />
            <p className="poster-kicker">STEP OUT OF</p>
            <p className="poster-title">THE<br /><em>ORDINARY.</em></p>
            <div className="poster-bottom"><span>EVENTS / EXPERIENCES / PEOPLE</span><span>↗</span></div>
          </div>
          <div className="art-sticker art-sticker-coral">MAKE<br />IT COUNT</div>
          <div className="art-sticker art-sticker-violet">OUT<br />THERE<span>✳</span></div>
          <div className="art-caption"><span className="caption-line" /> THE NIGHT IS OPEN</div>
        </div>
      </section>

      <section className="home-modules" aria-labelledby="modules-title">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">ONE PLATFORM. MORE WAYS TO EXPERIENCE LIFE.</p>
            <h2 id="modules-title">Pick your <span>next.</span></h2>
          </div>
          <p className="section-aside">Start with what's happening.<br />Stay for what comes next.</p>
        </div>

        <div className="home-module-grid">
          {modules.map((module) => (
            <article className={`home-module-card ${module.className}`} key={module.name}>
              <div className="module-card-top">
                <span className="module-number">{module.number}</span>
                <span className="module-status"><i />{module.status}</span>
              </div>
              <div className="module-card-content">
                <h3>{module.name}<span aria-hidden="true">.</span></h3>
                <p>{module.description}</p>
              </div>
              <Link className="module-card-link" to={module.href}>{module.action}<span aria-hidden="true">↗</span></Link>
              <div className="module-card-orb" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="home-organizer-band" aria-labelledby="organizer-band-title">
        <div>
          <p className="home-eyebrow">HAVE SOMETHING WORTH SHARING?</p>
          <h2 id="organizer-band-title">Make it <span>happen.</span></h2>
          <p>Bring your people together. Create an event and build the room you want to see.</p>
        </div>
        <Link className="organizer-band-link" to="/organizer">Start organizing <span aria-hidden="true">↗</span></Link>
        <div className="organizer-band-star" aria-hidden="true">✳</div>
      </section>
    </div>
  );
}
