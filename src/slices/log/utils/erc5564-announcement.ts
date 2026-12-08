// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Hex } from 'viem';
import { decodeAbiParameters, isHex, size, slice } from 'viem';

import type { schemas } from '@blockscout/api-types';

// ERC-5564 singleton Announcer, deployed with CREATE2 at the same address on every chain.
// https://eips.ethereum.org/EIPS/eip-5564
export const ERC5564_ANNOUNCER_ADDRESS = '0x55649e01b5df198d18d95b5cc5051630cfd45564';

// keccak256("Announcement(uint256,address,address,bytes,bytes)")
export const ERC5564_ANNOUNCEMENT_TOPIC = '0x5f0eab8057630ba7676c49b4f21a0231414e79474595be8e4c432fbf6bf0f4e7';

const TOPIC_SIZE = 32;
const ADDRESS_OFFSET_IN_TOPIC = 12;

const SCHEME_NAMES: Partial<Record<string, string>> = {
  '1': 'secp256k1',
  '3': 'ML-KEM-768 + secp256k1, ERC-8441',
};

const DATA_PARAMETERS = [
  { name: 'ephemeralPubKey', type: 'bytes' },
  { name: 'metadata', type: 'bytes' },
] as const;

export interface Erc5564Announcement {
  readonly schemeId: bigint;
  readonly schemeName: string | undefined;
  readonly stealthAddress: Hex;
  readonly caller: Hex;
  readonly ephemeralPubKey: Hex;
  readonly viewTag: Hex | undefined;
}

type LogSource = Pick<schemas['Log'], 'address' | 'topics' | 'data'>;

const isTopic = (topic: string | null | undefined): topic is Hex => isHex(topic) && size(topic) === TOPIC_SIZE;

const topicToAddress = (topic: Hex): Hex => slice(topic, ADDRESS_OFFSET_IN_TOPIC);

// Recognizes an Announcement event emitted by the canonical ERC-5564 Announcer.
// Only the emitter address and the raw topics and data are used, so it works whether or not the contract is verified on the instance.
export const parseErc5564Announcement = ({ address, topics, data }: LogSource): Erc5564Announcement | undefined => {
  if (address.hash.toLowerCase() !== ERC5564_ANNOUNCER_ADDRESS) {
    return;
  }

  const [ selector, schemeTopic, stealthTopic, callerTopic ] = topics;

  if (selector?.toLowerCase() !== ERC5564_ANNOUNCEMENT_TOPIC) {
    return;
  }

  if (!isTopic(schemeTopic) || !isTopic(stealthTopic) || !isTopic(callerTopic) || !isHex(data)) {
    return;
  }

  try {
    const [ ephemeralPubKey, metadata ] = decodeAbiParameters(DATA_PARAMETERS, data);
    const schemeId = BigInt(schemeTopic);

    return {
      schemeId,
      schemeName: SCHEME_NAMES[schemeId.toString()],
      stealthAddress: topicToAddress(stealthTopic),
      caller: topicToAddress(callerTopic),
      ephemeralPubKey,
      // The first byte of the metadata is the view tag.
      viewTag: size(metadata) > 0 ? slice(metadata, 0, 1) : undefined,
    };
  } catch {
    return;
  }
};
