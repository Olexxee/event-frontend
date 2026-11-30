import { Link } from "react-router-dom";

type PlaceholderPageProps = { title: string; description: string };

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  const isConnect = title === "Connect";
  const isVybe = title === "Vybe";
  const isNotFound = title === "Page not found";
  const variant = isConnect ? "placeholder-connect" : isVybe ? "placeholder-vybe" : "placeholder-neutral";
  const eyebrow = isConnect
    ? "CONNECTION, WITH INTENTION"
    : isVybe
      ? "EXPERIENCES, COMING INTO FOCUS"
      : isNotFound
        ? "WRONG TURN"
        : "FOUNDATION IN PROGRESS";
  const note = isConnect
    ? "We're defining the purpose, privacy and safety boundaries before opening this module. No profiles, feeds or messaging are being presented as live features."
    : isVybe
      ? "Vybe is staged. Provider rules, service scope and availability must be ready before discovery or booking is presented as operational."
      : "This page is not available. Use the links below to return to the live experience.";

  return (
    <section className={`placeholder-page module-placeholder ${variant}`}>
      <div className="placeholder-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{isNotFound ? <>Not all who wander<br /><span>are lost.</span></> : title}</h1>
        <p className="placeholder-description">{description}</p>
        <div className="placeholder-actions">
          <Link className="button-primary" to="/events">Explore events <span aria-hidden="true">↗</span></Link>
          <Link className="button-quiet" to="/">Back home <span aria-hidden="true">→</span></Link>
        </div>
        <div className="placeholder-note">
          <strong>{isConnect ? "Still being designed" : isVybe ? "Staged launch" : "A quick reset"}</strong>
          <p>{note}</p>
        </div>
      </div>
      <div className="placeholder-art" aria-hidden="true">
        <span className="placeholder-art-orbit" />
        <span className="placeholder-art-orbit placeholder-art-orbit-inner" />
        <span className="placeholder-art-mark">{isConnect ? "C" : isVybe ? "V" : "↗"}</span>
        <span className="placeholder-art-caption">{isConnect ? "PEOPLE / PURPOSE / PRIVACY" : isVybe ? "PLACES / SERVICES / EXPERIENCES" : "FIND YOUR WAY BACK"}</span>
      </div>
    </section>
  );
}
