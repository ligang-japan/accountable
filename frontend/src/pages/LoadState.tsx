import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/** Shows loading and error states, then the content once the data is there. */
export function LoadState<T>({
  query,
  title,
  children,
}: {
  query: UseQueryResult<T>;
  title?: string;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  return (
    <>
      {title && (
        <div className="title-row">
          <h1>{title}</h1>
        </div>
      )}
      <div className="panel loading">
        {query.isError ? (
          <>
            <p>{query.error instanceof Error ? query.error.message : 'Could not load this.'}</p>
            <button type="button" className="btn" onClick={() => query.refetch()}>
              Try again
            </button>
          </>
        ) : (
          'Loading…'
        )}
      </div>
    </>
  );
}
