export default function Pagination({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
  onPageSizeChange,
}) {
  if (!totalItems || totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const inicio = (safePage - 1) * pageSize + 1;
  const fin = Math.min(safePage * pageSize, totalItems);

  const generarPaginas = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const paginas = new Set([1, totalPages, safePage - 1, safePage, safePage + 1]);
    const ordenadas = [...paginas].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

    const resultado = [];
    for (let i = 0; i < ordenadas.length; i++) {
      if (i > 0 && ordenadas[i] - ordenadas[i - 1] > 1) {
        resultado.push('...');
      }
      resultado.push(ordenadas[i]);
    }
    return resultado;
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.85rem',
        marginTop: '1.25rem',
        paddingTop: '1rem',
        borderTop: '1px solid #e6dac8',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.9rem', opacity: 0.85 }}>
        <span>
          Mostrando <strong>{inicio}–{fin}</strong> de <strong>{totalItems}</strong> registros
        </span>

        {onPageSizeChange && (
          <select
            aria-label="Registros por página"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{ width: 'auto', padding: '0.3rem 0.55rem', fontSize: '0.85rem' }}
          >
            <option value={5}>5 / pág.</option>
            <option value={10}>10 / pág.</option>
            <option value={20}>20 / pág.</option>
          </select>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ padding: '0.35rem 0.7rem', fontSize: '0.88rem' }}
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            ← Anterior
          </button>

          {generarPaginas().map((item, idx) =>
            item === '...' ? (
              <span key={`ellipsis-${idx}`} style={{ padding: '0 0.35rem', opacity: 0.6 }}>
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={item === safePage ? 'btn btn-primary' : 'btn'}
                style={{ padding: '0.35rem 0.7rem', minWidth: '2.1rem', fontSize: '0.88rem' }}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            className="btn"
            style={{ padding: '0.35rem 0.7rem', fontSize: '0.88rem' }}
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}