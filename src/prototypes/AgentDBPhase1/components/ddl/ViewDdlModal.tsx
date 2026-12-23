import React from 'react';
import { Button, Modal, ModalFooter, Typography } from '@/components';
import type { Store } from '../../store';
import { ddlOf } from '../../data/tables';
import { CloseButton, CodeBlock, Dialog } from '../bits';
import { hasRound2, hasV2 } from '../../explorations';
import { readDdl } from './reading';
import styles from './ddl.module.css';

/**
 * Exploration 2: a table's DDL, to read and copy (designer's ruling, 16 Dec: the DDL left the
 * AgentDB properties tab and opens from the table's menu). Read only. Changes start from the same
 * menu: Add a column, Add an index, Drop table (Alter table and Drop table in Exploration 3).
 */
export const ViewDdlModal: React.FC<{ store: Store; tableId: string }> = ({ store, tableId }) => {
  const table = store.table(tableId);
  const close = () => store.setDialog(null);
  if (!table) return null;
  // Exploration 3 (blind test, round 2, task 12). The title says what the dialog shows, not only
  // the table's name. A first line says it is read only and where changes start. The clauses under
  // the column list are explained, because "DUPLICATE KEY" and the empty "()" read as mistakes.
  if (hasRound2(store.exploration)) {
    const ddl = ddlOf(table);
    const reads = readDdl(ddl);
    return (
      <Dialog title={`DDL of ${table.id}`} onClose={close} primary={<CloseButton onClose={close} />}>
        <Typography variant="body-normal" color="gray" noMargin>
          {table.iceberg
            ? `How ${hasV2(store.exploration) ? 'ThoughtSpot' : 'AgentDB'} reads ${table.id}. Read only: the table is defined in your Iceberg catalog.`
            : `The statement that defines ${table.id}: its columns, key and indexes. Read only. To change the table, use Alter table in its menu.`}
        </Typography>
        <div className={styles.viewDdl}>
          <CodeBlock sql label="CREATE TABLE statement" what="the DDL">
            {ddl}
          </CodeBlock>
        </div>
        {reads.length > 0 && (
          <div className={styles.readsBox}>
            <Typography variant="content-label-subhead" color="base" as="h3" noMargin>
              How to read it
            </Typography>
            <ul className={styles.reads}>
              {reads.map((r) => (
                <li key={r.term}>
                  <span className={styles.readsTerm}>{r.term}</span>
                  <Typography variant="body-normal" color="gray" as="span" noMargin>
                    {r.means}
                  </Typography>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Dialog>
    );
  }
  return (
    <Modal
      isOpen
      onClose={close}
      title={table.id}
      size="M2"
      footer={
        <ModalFooter
          primaryAction={
            <Button variant="primary" onClick={close}>
              Close
            </Button>
          }
        />
      }
    >
      <div className={styles.viewDdl}>
        <CodeBlock sql label="DDL" what="the DDL" onCopied={() => store.say('Copied', { type: 'success' })}>
          {ddlOf(table)}
        </CodeBlock>
      </div>
    </Modal>
  );
};
