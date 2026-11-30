export default function Placeholder({ title }: { title: string }) {
  return (
    <main className="page">
      <div className="title-row">
        <h1>{title}</h1>
      </div>
    </main>
  );
}
