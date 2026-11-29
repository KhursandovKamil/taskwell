import { Table as BootstrapTable } from 'react-bootstrap';

/**
 * Molecule: Bootstrap-styled table.
 */
export type TableProps = React.ComponentPropsWithRef<typeof BootstrapTable>;

export const Table = (props: TableProps) => <BootstrapTable {...props} />;
Table.displayName = 'Table';
