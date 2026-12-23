// Exploration 7, "Unified": the one menu the + beside "Data workspace" opens. Today it lists
// Connection, Model, Dataset and SQL view (Vivek's screenshot, 18 Dec). Here: Build, Connection, Add data.
import React from 'react';
import { Menu } from '@/components';
import type { Store } from '../../store';
import { openIcebergWizard } from '../connections/wizardStart';

export const AddDataMenu: React.FC<{ store: Store; close: () => void }> = ({ store, close }) => {
  const pick = (run: () => void) => () => {
    close();
    run();
  };
  const notHere = (what: string) => pick(() => store.say(`${what} is not part of this prototype.`));
  return (
    <Menu onClose={close}>
      {/* Designer's ruling, 18 Dec: three groups, Model first, no descriptions. MCP is not here:
          it is a way of doing these (an interface), not something to add. Radiant's Menu has no
          submenu, so Connection and Add data are labelled groups, not flyouts. */}
      <Menu.Group label="Build">
        <Menu.Item onClick={notHere('Model')}>Model</Menu.Item>
        <Menu.Item onClick={notHere('Dataset')}>Dataset</Menu.Item>
        <Menu.Item onClick={notHere('SQL view')}>SQL view</Menu.Item>
      </Menu.Group>
      <Menu.Divider />
      <Menu.Group label="Connection">
        <Menu.Item onClick={pick(() => store.go({ kind: 'connectionWizard' }))}>Warehouse</Menu.Item>
        <Menu.Item onClick={pick(() => openIcebergWizard(store))}>Iceberg catalog</Menu.Item>
      </Menu.Group>
      <Menu.Divider />
      <Menu.Group label="Bring data">
        <Menu.Item onClick={pick(() => store.go({ kind: 'csv' }))}>Upload a CSV</Menu.Item>
        <Menu.Item onClick={pick(() => store.setDialog({ kind: 'ddl' }))}>Load data from ETL tools</Menu.Item>
      </Menu.Group>
    </Menu>
  );
};
