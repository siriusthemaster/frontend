// SPDX-License-Identifier: LicenseRef-Blockscout

import { decodeEventLog, parseAbi, toEventSelector } from 'viem';

import { describe, expect, it } from 'vitest';

import fixtures from './erc5564-announcer-logs.json';

// Raw logs of the canonical ERC-5564 Announcer for the indexer decoder (blockscout/blockscout#15220) and the
// log item row (blockscout/frontend#4019). `expected` is what the API should return for the log, `null` when the log
// is not an announcement or cannot be decoded. Scheme 3 logs carry a real ERC-8441 payment from erc8441-ts with
// fixed randomness; scheme 1 logs carry a real compressed secp256k1 key. The fixture is checked here with viem, an
// independent decoder, so a client or the indexer can be tested against the same file.

const EVENT = 'Announcement(uint256 indexed schemeId, address indexed stealthAddress, address indexed caller, bytes ephemeralPubKey, bytes metadata)';
const abi = parseAbi([ `event ${ EVENT }` ]);

const decode = (log: (typeof fixtures)['cases'][number]['log']) => {
  if (log.address !== fixtures.announcer || log.topics[0] !== fixtures.topic0) {
    return null;
  }

  try {
    const { args } = decodeEventLog({ abi, data: log.data as `0x${ string }`, topics: log.topics as [ `0x${ string }` ] });

    return {
      schemeId: String(args.schemeId),
      stealthAddress: args.stealthAddress.toLowerCase(),
      caller: args.caller.toLowerCase(),
      ephemeralPubKey: args.ephemeralPubKey,
      metadata: args.metadata,
      viewTag: args.metadata.length > 2 ? `0x${ args.metadata.slice(2, 4) }` : null,
    };
  } catch {
    return null;
  }
};

describe('ERC-5564 Announcer log fixtures', () => {
  it('uses the Announcement topic of the ERC-5564 spec', () => {
    expect(fixtures.topic0).toBe(toEventSelector(EVENT.replace(/ indexed/g, '').replace(/ \w+(?=[,)])/g, '')));
  });

  it.each(fixtures.cases)('$id', ({ log, expected }) => {
    expect(decode(log)).toEqual(expected);
  });

  it('covers scheme 1 and 3, with and without a view tag, one malformed metadata case and the controls', () => {
    const ids = fixtures.cases.map(({ id }) => id);

    expect(ids.filter((id) => id.startsWith('scheme1-'))).toHaveLength(3);
    expect(ids.filter((id) => id.startsWith('scheme3-'))).toHaveLength(4);
    expect(ids.filter((id) => id.startsWith('scheme3-malformed'))).toHaveLength(1);
    expect(ids.filter((id) => id.startsWith('control-'))).toHaveLength(2);
    expect(fixtures.cases.filter(({ expected }) => expected?.viewTag === null)).toHaveLength(2);
  });
});
