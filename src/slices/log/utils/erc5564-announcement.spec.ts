// SPDX-License-Identifier: LicenseRef-Blockscout

import { encodeAbiParameters, toEventSelector } from 'viem';

import * as logMocks from 'src/slices/log/mocks/log';

import { describe, expect, it } from 'vitest';

import { ERC5564_ANNOUNCEMENT_TOPIC, parseErc5564Announcement } from './erc5564-announcement';

const announcement = logMocks.erc5564Announcement;

const SCHEME_3_TOPIC = '0x0000000000000000000000000000000000000000000000000000000000000003';
const SCHEME_9_TOPIC = '0x0000000000000000000000000000000000000000000000000000000000000009';
// ML-KEM-768 ciphertext (1088 bytes) followed by a compressed secp256k1 key (33 bytes).
const HYBRID_EPHEMERAL_KEY = `0x${ 'ab'.repeat(1088) }${ '02'.repeat(33) }` as const;

const encodeData = (ephemeralPubKey: `0x${ string }`, metadata: `0x${ string }`) =>
  encodeAbiParameters([ { type: 'bytes' }, { type: 'bytes' } ], [ ephemeralPubKey, metadata ]);

describe('parseErc5564Announcement', () => {
  it('uses the selector of the Announcement event from the ERC-5564 spec', () => {
    expect(ERC5564_ANNOUNCEMENT_TOPIC).toBe(toEventSelector('Announcement(uint256,address,address,bytes,bytes)'));
  });

  it('decodes a secp256k1 announcement from mainnet', () => {
    expect(parseErc5564Announcement(announcement)).toEqual({
      schemeId: BigInt(1),
      schemeName: 'secp256k1',
      stealthAddress: '0x8f2c088b79098ba72c7243a95dff79f281855e56',
      caller: '0xf9f107e855a8ef7fabe82a7bb2e3dd2722dcb167',
      ephemeralPubKey: '0x02454eb29635f1b3828904396a106fc51756e66b54cd2667717300e1bd2301190e',
      viewTag: '0x04',
    });
  });

  it('decodes a hybrid scheme announcement with a long ephemeral key', () => {
    const result = parseErc5564Announcement({
      ...announcement,
      topics: [ announcement.topics[0], SCHEME_3_TOPIC, announcement.topics[2], announcement.topics[3] ],
      data: encodeData(HYBRID_EPHEMERAL_KEY, '0x7f'),
    });

    expect(result?.schemeId).toBe(BigInt(3));
    expect(result?.schemeName).toBe('ML-KEM-768 + secp256k1, ERC-8441');
    expect(result?.ephemeralPubKey).toBe(HYBRID_EPHEMERAL_KEY);
    expect(result?.viewTag).toBe('0x7f');
  });

  it('keeps an unknown scheme without a name', () => {
    const result = parseErc5564Announcement({
      ...announcement,
      topics: [ announcement.topics[0], SCHEME_9_TOPIC, announcement.topics[2], announcement.topics[3] ],
    });

    expect(result?.schemeId).toBe(BigInt(9));
    expect(result?.schemeName).toBeUndefined();
  });

  it('matches the announcer address regardless of its letter case', () => {
    const result = parseErc5564Announcement({
      ...announcement,
      address: { ...announcement.address, hash: '0x55649e01b5df198d18d95b5cc5051630cfd45564' },
    });

    expect(result?.stealthAddress).toBe('0x8f2c088b79098ba72c7243a95dff79f281855e56');
  });

  it('has no view tag when the metadata is empty', () => {
    const result = parseErc5564Announcement({ ...announcement, data: encodeData('0x02', '0x') });

    expect(result?.viewTag).toBeUndefined();
  });

  it('ignores the same event emitted by another contract', () => {
    const result = parseErc5564Announcement({
      ...announcement,
      address: { ...announcement.address, hash: '0x32CE26d377421954918d8e22389E313663017514' },
    });

    expect(result).toBeUndefined();
  });

  it('ignores other events of the announcer', () => {
    const result = parseErc5564Announcement({ ...announcement, topics: logMocks.base.topics });

    expect(result).toBeUndefined();
  });

  it('ignores a log with missing indexed topics', () => {
    const result = parseErc5564Announcement({ ...announcement, topics: [ announcement.topics[0], announcement.topics[1], null, null ] });

    expect(result).toBeUndefined();
  });

  it('ignores a log whose data cannot be decoded', () => {
    expect(parseErc5564Announcement({ ...announcement, data: '0x1234' })).toBeUndefined();
    expect(parseErc5564Announcement({ ...announcement, data: 'not hex' })).toBeUndefined();
  });
});
