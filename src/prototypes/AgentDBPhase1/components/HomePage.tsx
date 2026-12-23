// Round 4 test start (?start=home): a neutral ThoughtSpot home, in Insights. A Spotter-style box to
// ask a question, and nothing from the Data workspace. Testers who begin in Spotter start here and
// find their own way. Asking and attaching are not part of this prototype.
import React, { useState } from 'react';
import { Button, Card, TextArea, Typography, Vertical } from '@/components';
import { spacing } from '@tokens/spacing';
import type { Store } from '../store';
import shared from './shared.module.css';
import css from './HomePage.module.css';

export const HomePage: React.FC<{ store: Store }> = ({ store }) => {
  const [q, setQ] = useState('');
  const notHere = (what: string) => store.say(`${what} is not part of this prototype.`);
  return (
    <div className={shared.page}>
      <Vertical gap={spacing.F}>
        <Typography variant="page-title" color="base" as="h1" noMargin>
          Home
        </Typography>
        <Card className={css.ask}>
          <Vertical gap={spacing.C}>
            <Typography variant="content-label" color="base" as="h2" noMargin>
              Ask Spotter
            </Typography>
            <TextArea label="Ask a question about your data" showLabel={false} placeholder="Ask a question about your data" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className={css.actions}>
              <Button variant="tertiary" icon="upload" onClick={() => notHere('Attaching a file')}>
                Attach a file
              </Button>
              <Button variant="primary" onClick={() => notHere('Spotter')} disabled={!q.trim()}>
                Ask
              </Button>
            </div>
          </Vertical>
        </Card>
        <Typography variant="body-normal" color="gray" noMargin>
          Your recent Liveboards and Answers show here.
        </Typography>
      </Vertical>
    </div>
  );
};
