export default function PageHeader({ titulo, subtitulo }) {
  return (
    <div className="page-header">
      <div className="container">
        <h1>{titulo}</h1>
        {subtitulo && <p>{subtitulo}</p>}
      </div>
    </div>
  );
}
