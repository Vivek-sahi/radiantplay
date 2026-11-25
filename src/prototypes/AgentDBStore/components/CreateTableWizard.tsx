import React, { useMemo, useState } from 'react';
import {
  Accordion,
  Alert,
  Button,
  Card,
  Checkbox,
  Horizontal,
  Icon,
  Link,
  Radio,
  Select,
  TextInput,
  Typography,
  Vertical,
  WizardModal,
} from '@/components';
import type { WizardStep } from '@/components';
import { spacing } from '@tokens/spacing';
import { systemColors } from '@tokens/colors';
import { ColumnTypeId, SampleFile } from '../types';
import { COLUMN_TYPES, RESERVED_WORDS, SAMPLE_FILES, typeLabel } from '../data';
import { CreateTableInput } from '../store';
import styles from './CreateTableWizard.module.css';

const c = systemColors.light;

interface DraftColumn {
  id: string;
  name: string;
  type: ColumnTypeId;
}

let draftId = 0;
const nextDraftId = () => `draft_${++draftId}`;

const TYPE_OPTIONS = COLUMN_TYPES.map((t) => ({ id: t.id, label: t.label }));

const ReviewRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono = false }) => (
  <div className={styles.reviewRow}>
    <Typography variant="footnote" color="gray-light" noMargin className={styles.reviewLabel}>
      {label}
    </Typography>
    <span className={mono ? styles.reviewValueMono : styles.reviewValue}>{value}</span>
  </div>
);

interface CreateTableWizardProps {
  existingNames: string[];
  onClose: () => void;
  onCreate: (input: CreateTableInput) => void;
}

export const CreateTableWizard: React.FC<CreateTableWizardProps> = ({ existingNames, onClose, onCreate }) => {
  // Step 1 — name
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  // Step 2 — columns
  const [mode, setMode] = useState<'upload' | 'manual' | null>(null);
  const [sourceFile, setSourceFile] = useState<SampleFile | null>(null);
  const [columns, setColumns] = useState<DraftColumn[]>([]);
  const [columnsError, setColumnsError] = useState<string | null>(null);

  // Step 3 — the one yes/no question (+ advanced)
  const [updatesRows, setUpdatesRows] = useState<'yes' | 'no'>('no');
  const [keyNames, setKeyNames] = useState<string[]>([]);
  const [keysError, setKeysError] = useState<string | null>(null);
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitColumn, setSplitColumn] = useState<string>('');

  const dateColumns = useMemo(
    () => columns.filter((col) => col.type === 'date' || col.type === 'datetime'),
    [columns],
  );

  const validateName = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Give the table a name — your ETL tool loads into it by this name.');
      return false;
    }
    if (existingNames.includes(trimmed)) {
      setNameError(`A table named ${trimmed} already exists.`);
      return false;
    }
    if (RESERVED_WORDS.includes(trimmed.toLowerCase())) {
      setNameError(`${trimmed} is a reserved word — pick another name.`);
      return false;
    }
    setNameError(null);
    return true;
  };

  const validateColumns = () => {
    if (columns.length === 0) {
      setColumnsError('Add at least one column.');
      return false;
    }
    if (columns.some((col) => !col.name.trim())) {
      setColumnsError('Every column needs a name.');
      return false;
    }
    const names = columns.map((col) => col.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) {
      setColumnsError('Two columns have the same name.');
      return false;
    }
    setColumnsError(null);
    return true;
  };

  const validateKeys = () => {
    if (updatesRows === 'yes' && keyNames.length === 0) {
      setKeysError('Pick at least one identifying column — or answer No if rows are only ever added.');
      return false;
    }
    setKeysError(null);
    return true;
  };

  const chooseFile = (file: SampleFile) => {
    setSourceFile(file);
    setColumns(file.columns.map((col) => ({ id: nextDraftId(), name: col.name, type: col.type })));
    setColumnsError(null);
  };

  const setColumn = (id: string, patch: Partial<DraftColumn>) => {
    setColumns((cols) => cols.map((col) => (col.id === id ? { ...col, ...patch } : col)));
    setColumnsError(null);
  };

  const effectiveSplitColumn = splitEnabled && dateColumns.length > 0 ? splitColumn || dateColumns[0].name : null;

  const steps: WizardStep[] = [
    {
      id: 'name',
      title: 'Name the table',
      validate: validateName,
      content: (
        <Vertical gap={spacing.D} className={styles.step}>
          <Typography variant="body-normal" color="gray-light" noMargin>
            Creating a table sets its shape only — a one-time action. Loading and scheduling happen in your ETL tool.
          </Typography>
          <div className={styles.nameField}>
            <TextInput
              label="Table name"
              placeholder="e.g. orders"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(null);
              }}
              error={!!nameError}
              errorMessage={nameError ?? undefined}
            />
          </div>
        </Vertical>
      ),
    },
    {
      id: 'columns',
      title: 'Define the columns',
      validate: validateColumns,
      content: (
        <Vertical gap={spacing.D} className={styles.step}>
          {mode === null && (
            <>
              <Typography variant="body-normal" color="gray-light" noMargin>
                Two ways in — pick one. Either way you land on the same editable column list.
              </Typography>
              <Horizontal gap={spacing.D} align="stretch" wrap>
                <Card interactive className={styles.modeCard} onClick={() => setMode('upload')}>
                  <Vertical gap={spacing.B} align="start" className={styles.modeBody}>
                    <Icon name="upload" size="m" color={c['content-brand']} />
                    <Typography variant="content-label" color="base" noMargin>
                      Upload a sample file
                    </Typography>
                    <Typography variant="footnote" color="gray-light" noMargin>
                      CSV or Parquet. We read the header and guess the types.
                    </Typography>
                  </Vertical>
                </Card>
                <Card interactive className={styles.modeCard} onClick={() => { setMode('manual'); setColumns([{ id: nextDraftId(), name: '', type: 'text' }]); }}>
                  <Vertical gap={spacing.B} align="start" className={styles.modeBody}>
                    <Icon name="edit-text" size="m" color={c['content-brand']} />
                    <Typography variant="content-label" color="base" noMargin>
                      Type them in by hand
                    </Typography>
                    <Typography variant="footnote" color="gray-light" noMargin>
                      Column name and type, one row per column.
                    </Typography>
                  </Vertical>
                </Card>
              </Horizontal>
            </>
          )}

          {mode === 'upload' && !sourceFile && (
            <>
              <Typography variant="body-normal" color="gray-light" noMargin>
                Choose a file — in this prototype, pick one of these samples.
              </Typography>
              <Vertical gap={spacing.B}>
                {SAMPLE_FILES.map((file) => (
                  <Card key={file.fileName} interactive className={styles.fileCard} onClick={() => chooseFile(file)}>
                    <Horizontal gap={spacing.C} align="center" className={styles.fileBody}>
                      <Icon name="upload" size="s" color={c['content-secondary']} />
                      <Typography variant="body-normal" color="base" noMargin>
                        {file.fileName}
                      </Typography>
                      <Typography variant="footnote" color="gray-light" noMargin>
                        {file.kind} · {file.sizeLabel} · {file.columns.length} columns
                      </Typography>
                    </Horizontal>
                  </Card>
                ))}
              </Vertical>
              <Link
                href="#"
                size="small"
                onClick={(e) => {
                  e.preventDefault();
                  setMode(null);
                }}
              >
                Back to the two options
              </Link>
            </>
          )}

          {(mode === 'manual' || (mode === 'upload' && sourceFile)) && (
            <>
              {mode === 'upload' && sourceFile && (
                <Alert
                  status="info"
                  variant="section"
                  dismissible={false}
                  message={`We read the header of ${sourceFile.fileName} and guessed the types. Rename, retype, or remove anything.`}
                />
              )}
              {columnsError && <Alert status="failure" variant="section" dismissible={false} message={columnsError} />}
              <Vertical gap={spacing.A} className={styles.columnList}>
                <Horizontal gap={spacing.C} align="center" className={styles.columnHeadRow}>
                  <Typography variant="footnote" color="gray-light" noMargin className={styles.colName}>
                    Column name
                  </Typography>
                  <Typography variant="footnote" color="gray-light" noMargin className={styles.colType}>
                    Type
                  </Typography>
                  <span className={styles.colAction} />
                </Horizontal>
                {columns.map((col) => (
                  <Horizontal key={col.id} gap={spacing.C} align="center" className={styles.columnRow}>
                    <div className={styles.colName}>
                      <TextInput
                        showLabel={false}
                        placeholder="column_name"
                        value={col.name}
                        onChange={(e) => setColumn(col.id, { name: e.target.value })}
                        aria-label="Column name"
                      />
                    </div>
                    <div className={styles.colType}>
                      <Select
                        options={TYPE_OPTIONS}
                        value={col.type}
                        onChange={(v) => setColumn(col.id, { type: v as ColumnTypeId })}
                        aria-label="Column type"
                        fullWidth
                      />
                    </div>
                    <div className={styles.colAction}>
                      <Button
                        variant="tertiary"
                        size="small"
                        iconOnly
                        icon="trash-can"
                        aria-label={`Remove ${col.name || 'column'}`}
                        onClick={() => setColumns((cols) => cols.filter((x) => x.id !== col.id))}
                      >
                        Remove
                      </Button>
                    </div>
                  </Horizontal>
                ))}
                <Horizontal justify="space-between" align="center">
                  <Button
                    variant="tertiary"
                    size="small"
                    icon="plus"
                    onClick={() => setColumns((cols) => [...cols, { id: nextDraftId(), name: '', type: 'text' }])}
                  >
                    Add column
                  </Button>
                  {mode === 'upload' && (
                    <Link
                      href="#"
                      size="small"
                      onClick={(e) => {
                        e.preventDefault();
                        setSourceFile(null);
                        setColumns([]);
                      }}
                    >
                      Choose a different file
                    </Link>
                  )}
                </Horizontal>
              </Vertical>
            </>
          )}
        </Vertical>
      ),
    },
    {
      id: 'updates',
      title: 'One question about reloads',
      validate: validateKeys,
      content: (
        <Vertical gap={spacing.D} className={styles.step}>
          <Typography variant="content-label" color="base" noMargin>
            Will your ETL tool update or replace rows in this table over time?
          </Typography>
          <Vertical gap={spacing.B}>
            <Radio
              name="agentdb-updates"
              value="no"
              checked={updatesRows === 'no'}
              onChange={() => {
                setUpdatesRows('no');
                setKeysError(null);
              }}
              label="No — rows only get added"
            />
            <Radio
              name="agentdb-updates"
              value="yes"
              checked={updatesRows === 'yes'}
              onChange={() => setUpdatesRows('yes')}
              label="Yes — the same row can come in again with new values"
            />
          </Vertical>

          {updatesRows === 'yes' && (
            <Vertical gap={spacing.B} className={styles.keyPicker}>
              <Typography variant="content-label" color="base" noMargin>
                Which column(s) identify a row?
              </Typography>
              {keysError && <Alert status="failure" variant="section" dismissible={false} message={keysError} />}
              <Vertical gap={spacing.A}>
                {columns
                  .filter((col) => col.name.trim())
                  .map((col) => (
                    <Checkbox
                      key={col.id}
                      label={`${col.name} (${typeLabel(col.type)})`}
                      checked={keyNames.includes(col.name)}
                      onChange={(checked) => {
                        setKeysError(null);
                        setKeyNames((keys) => (checked ? [...keys, col.name] : keys.filter((k) => k !== col.name)));
                      }}
                    />
                  ))}
              </Vertical>
            </Vertical>
          )}

          <Accordion variant="minimal" noPadding>
            <Accordion.Item title="Advanced">
              <Vertical gap={spacing.B} className={styles.advanced}>
                <Checkbox
                  label="Split this table by date"
                  checked={splitEnabled}
                  onChange={setSplitEnabled}
                  disabled={dateColumns.length === 0}
                />
                {dateColumns.length > 0 && splitEnabled && (
                  <Select
                    label="Date column"
                    options={dateColumns.map((col) => ({ id: col.name, label: col.name }))}
                    value={splitColumn || dateColumns[0].name}
                    onChange={(v) => setSplitColumn(v)}
                  />
                )}
              </Vertical>
            </Accordion.Item>
          </Accordion>
        </Vertical>
      ),
    },
    {
      id: 'review',
      title: 'Review and create',
      nextButtonText: 'Create table',
      content: (
        <Vertical gap={spacing.E} className={styles.step}>
          <Vertical gap={spacing.B}>
            <ReviewRow label="Table name" value={name.trim()} mono />
            <ReviewRow
              label="Reloads"
              value={
                updatesRows === 'yes'
                  ? `Update existing rows — identified by ${keyNames.join(' + ')}`
                  : 'Only add rows — existing rows never change'
              }
            />
            <ReviewRow label="Split by date" value={effectiveSplitColumn ?? 'No'} mono={!!effectiveSplitColumn} />
          </Vertical>

          <Vertical gap={spacing.B}>
            <Typography variant="content-label" color="base" noMargin>
              Columns ({columns.length})
            </Typography>
            <div className={styles.reviewColumns}>
              {columns.map((col) => (
                <div key={col.id} className={styles.reviewColRow}>
                  <span className={styles.reviewColName}>{col.name}</span>
                  <span className={styles.reviewColType}>
                    {typeLabel(col.type)}
                    {updatesRows === 'yes' && keyNames.includes(col.name) ? ' · identifies the row' : ''}
                  </span>
                </div>
              ))}
            </div>
          </Vertical>
        </Vertical>
      ),
    },
  ];

  return (
    <WizardModal
      isOpen
      onClose={onClose}
      title="Create table"
      steps={steps}
      size="large"
      showProgress
      onComplete={() => {
        onCreate({
          name: name.trim(),
          columns: columns.map((col) => ({ name: col.name.trim(), type: col.type })),
          updatesRows: updatesRows === 'yes',
          keyNames,
          splitByDate: effectiveSplitColumn,
        });
      }}
    />
  );
};
