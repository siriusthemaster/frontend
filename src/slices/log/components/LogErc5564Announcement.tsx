// SPDX-License-Identifier: LicenseRef-Blockscout

import { chakra, Flex } from '@chakra-ui/react';
import React from 'react';

import AddressEntity from 'src/slices/address/components/entity/AddressEntity';

import { Skeleton } from 'src/toolkit/chakra/skeleton';

import type { Erc5564Announcement } from '../utils/erc5564-announcement';

interface Props {
  announcement: Erc5564Announcement;
  isLoading: boolean | undefined;
}

const LABEL_WIDTH = '120px';

interface RowProps {
  label: string;
  isLoading: boolean | undefined;
  children: React.ReactNode;
}

const Row = ({ label, isLoading, children }: RowProps) => (
  <Flex columnGap={ 3 } rowGap={ 1 } flexWrap="wrap" alignItems="center">
    <Skeleton loading={ isLoading } color="text.secondary" w={ LABEL_WIDTH } flexShrink={ 0 }>{ label }</Skeleton>
    { children }
  </Flex>
);

const LogErc5564Announcement = ({ announcement, isLoading }: Props) => {
  const { schemeId, schemeName, stealthAddress, viewTag } = announcement;

  return (
    <Flex flexDir="column" rowGap={ 2 }>
      <Row label="Standard" isLoading={ isLoading }>
        <Skeleton loading={ isLoading }>ERC-5564</Skeleton>
      </Row>
      <Row label="Scheme" isLoading={ isLoading }>
        <Skeleton loading={ isLoading }>
          { schemeId.toString() }
          { schemeName && <chakra.span color="text.secondary"> ({ schemeName })</chakra.span> }
        </Skeleton>
      </Row>
      <Row label="Stealth address" isLoading={ isLoading }>
        <AddressEntity address={ stealthAddress } isLoading={ isLoading } minW={ 0 }/>
      </Row>
      { viewTag && (
        <Row label="View tag" isLoading={ isLoading }>
          <Skeleton loading={ isLoading }>{ viewTag }</Skeleton>
        </Row>
      ) }
    </Flex>
  );
};

export default React.memo(LogErc5564Announcement);
