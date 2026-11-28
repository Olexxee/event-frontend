type PlaceholderPageProps = { title: string; description: string };

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="placeholder-page">
      <p className="eyebrow">FOUNDATION IN PROGRESS</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <p className="placeholder-note">This route is reserved in the application structure. It is not presented as a working feature yet.</p>
    </section>
  );
}
