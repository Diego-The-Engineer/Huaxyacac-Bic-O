export default function QueryState({ query, children }) {
  if (query.isLoading) {
    return (
      <div className="grid cards" aria-busy="true" aria-label="Cargando">
        {[1, 2, 3].map((n) => <div key={n} className="skeleton" />)}
      </div>
    );
  }
  if (query.isError) {
    return <div className="alert alert-error" role="alert">{query.error.message}</div>;
  }
  return children(query.data);
}
