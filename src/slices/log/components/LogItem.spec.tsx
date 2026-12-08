// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import * as logMocks from 'src/slices/log/mocks/log';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import LogItem from './LogItem';

describe('LogItem with an ERC-5564 announcement', () => {
  afterEach(cleanup);

  it('shows the decoded stealth announcement for a log of the canonical announcer', () => {
    render(<LogItem type="transaction" data={ logMocks.erc5564Announcement }/>);

    expect(screen.getByText('Stealth announcement')).toBeTruthy();
    expect(screen.getByText('ERC-5564')).toBeTruthy();
    expect(screen.getByText('(secp256k1)')).toBeTruthy();
    expect(screen.getByText('0x04')).toBeTruthy();
    expect(screen.getByRole('link', { name: /0x8f2c/i }).getAttribute('href'))
      .toBe('/address/0x8f2c088b79098ba72c7243a95dff79f281855e56');
  });

  it('does not show the stealth announcement for other logs', () => {
    render(<LogItem type="transaction" data={ logMocks.base }/>);

    expect(screen.queryByText('Stealth announcement')).toBeNull();
  });
});
