/* node mailbox.mjs prints the test mailbox as JSON; node mailbox.mjs clear empties it */

import { emptyMailbox, readMailbox } from './sink.mjs';

if (process.argv[2] === 'clear') await emptyMailbox();
else console.log(JSON.stringify(await readMailbox(), null, 2));
