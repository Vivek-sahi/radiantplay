import React, { useState } from 'react';
import { Button, Modal, ModalFooter, NumberInput, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../../store';
import { hasRound2 } from '../../explorations';
import styles from './queries.module.css';

/**
 * The Query profile threshold. It changes only through this dialog: building a profile is costly,
 * so it is not a field to play with. Never under 10 seconds.
 */
export const ThresholdModal: React.FC<{ store: Store }> = ({ store }) => {
  const [value, setValue] = useState<number | null>(store.profMin);
  const [error, setError] = useState('');
  const close = () => store.setDialog(null);

  const save = () => {
    const n = Math.round(value ?? 0);
    if (!(n >= 10)) {
      setError('The minimum is 10 seconds.');
      return;
    }
    store.setProfMin(n);
    close();
    store.say(`Query profile shows for queries longer than ${n} seconds`);
  };

  return (
    <Modal
      isOpen
      onClose={close}
      title="Query profile"
      size={hasRound2(store.exploration) ? 'M1' : 'medium'}
      footer={
        <ModalFooter
          secondaryAction={
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
          }
          primaryAction={
            <Button variant="primary" onClick={save}>
              Save
            </Button>
          }
        />
      }
    >
      <Vertical gap={hasRound2(store.exploration) ? spacing.E : spacing.D}>
        <Typography variant="body-normal" color="gray" noMargin>
          A Query profile is built for every query that runs longer than this. Building one is costly, so change it rarely. It cannot go below 10 seconds.
        </Typography>
        <Vertical gap={spacing.B}>
          <Typography variant="content-label" color="base" noMargin>
            Show Query profile for queries longer than
          </Typography>
          <div className={styles.secs}>
            <div className={styles.secsInput}>
              <NumberInput
                label="Show Query profile for queries longer than"
                showLabel={false}
                value={value}
                step={1}
                autoFocus
                error={!!error}
                onChange={(v) => {
                  setValue(v);
                  setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') save();
                }}
              />
            </div>
            <Typography variant="body-normal" color="gray" as="span" noMargin>
              seconds
            </Typography>
          </div>
          {error && (
            <Typography variant="footnote" color="failure" noMargin>
              {error}
            </Typography>
          )}
        </Vertical>
      </Vertical>
    </Modal>
  );
};
