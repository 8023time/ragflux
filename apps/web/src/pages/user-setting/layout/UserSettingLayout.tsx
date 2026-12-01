import { Flex } from '@mantine/core';
import { Outlet } from 'react-router';
import { Sidebar } from './components/Sidebar';

function UserSettingLayout() {
  return (
    <Flex direction="row" h="100%" mih={0} miw={0} gap={{ base: 'sm', md: 'md' }} wrap="nowrap">
      <Sidebar />
      <Flex direction="column" flex={1} h="100%" mih={0} miw={0}>
        <Outlet />
      </Flex>
    </Flex>
  );
}

export default UserSettingLayout;
