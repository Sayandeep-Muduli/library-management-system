import React from 'react';
import LoadingState from './LoadingState';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

export default function DataTable({
  columns,
  data = [],
  keyField = 'id',
  isLoading = false,
  error = null,
  onRetry = null,
  emptyTitle = 'No records found',
  emptyDescription = 'There is currently no data to display.',
}) {
  if (isLoading) {
    return (
      <div className="table-responsive">
        <LoadingState />
      </div>
    );
  }

  if (error) {
    return (
      <div className="table-responsive">
        <ErrorState error={error} onRetry={onRetry} />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="table-responsive">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((col, index) => (
              <th
                key={col.key || index}
                style={{ width: col.width, textAlign: col.align || 'left' }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={typeof keyField === 'function' ? keyField(row) : row[keyField] ?? rowIndex}>
              {columns.map((col, colIndex) => (
                <td
                  key={col.key || colIndex}
                  style={{ textAlign: col.align || 'left' }}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
