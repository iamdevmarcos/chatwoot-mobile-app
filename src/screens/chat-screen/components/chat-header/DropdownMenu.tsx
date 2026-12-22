import { useTailwind } from '@/theme/useTailwind';
import React, { PropsWithChildren, useRef } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import * as DropdownMenu from 'zeego/dropdown-menu';

import { BottomSheetHeader } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { DropdownMenuTriggerPlain } from './DropdownMenuTriggerPlain';

export type DashboardList = {
  key?: string;
  title: string;
  url?: string;
  destructive?: boolean;
  iosIcon?: string;
  onSelect: (url: string | undefined, title: string | undefined) => void;
};

const DropdownMenuTrigger = DropdownMenu.create<React.ComponentProps<typeof DropdownMenu.Trigger>>(
  props => {
    const tailwind = useTailwind();
    return (
      <DropdownMenu.Trigger {...props} asChild>
        <View aria-role="button" style={tailwind.style('ml-4')}>
          {props.children}
        </View>
      </DropdownMenu.Trigger>
    );
  },
  'Trigger',
);

type ChatDropdownMenuProps = {
  dropdownMenuList: DashboardList[];
  children: React.ReactNode | React.JSX.Element;
  plainTrigger?: boolean;
};

export const ChatDropdownMenu = (props: PropsWithChildren<ChatDropdownMenuProps>) => {
  const tailwind = useTailwind();
  const { children, dropdownMenuList } = props;

  const contextMenuSheetRef = useRef<SheetRef>(null);
  const openSheet = () => {
    contextMenuSheetRef.current?.present();
  };
  const closeSheet = () => {
    contextMenuSheetRef.current?.dismiss();
  };

  if (Platform.OS === 'android') {
    return (
      <React.Fragment>
        <Pressable
          onPress={openSheet}
          style={props.plainTrigger ? undefined : tailwind.style('ml-4')}
          hitSlop={props.plainTrigger ? undefined : 8}>
          {children}
        </Pressable>
        <Sheet ref={contextMenuSheetRef} autoSize>
          <BottomSheetHeader headerText="Select action" />
          <Animated.View style={tailwind.style('py-1 pl-3')}>
            {dropdownMenuList?.map((option, index) => {
              const handleOnOptionSelect = () => {
                option.onSelect(option.url, option.title);

                setTimeout(() => {
                  closeSheet();
                }, 100);
              };
              return (
                <Pressable
                  key={option.key ?? option.title + index}
                  style={tailwind.style('flex flex-row items-center')}
                  onPress={handleOnOptionSelect}>
                  <Animated.View
                    style={tailwind.style(
                      'flex-1 flex-row justify-between py-[11px] pr-3',
                      index !== dropdownMenuList.length - 1
                        ? 'border-b-[1px] border-blackA-A3'
                        : '',
                    )}>
                    <Animated.Text
                      style={tailwind.style(
                        'text-base font-inter-420-20 leading-[21px] tracking-[0.16px]',
                        option.destructive ? 'text-ruby-800' : 'text-gray-950',
                      )}>
                      {option.title}
                    </Animated.Text>
                  </Animated.View>
                </Pressable>
              );
            })}
          </Animated.View>
        </Sheet>
      </React.Fragment>
    );
  }

  const Trigger = props.plainTrigger ? DropdownMenuTriggerPlain : DropdownMenuTrigger;
  return (
    <DropdownMenu.Root>
      <Trigger>{children}</Trigger>
      <DropdownMenu.Content>
        {dropdownMenuList.map(menuOption => {
          const handleOnOptionSelect = () => {
            menuOption.onSelect(menuOption.url, menuOption.title);
          };
          return (
            <DropdownMenu.Item
              onSelect={handleOnOptionSelect}
              key={menuOption.key ?? menuOption.title}
              destructive={menuOption.destructive}>
              {menuOption.iosIcon ? (
                <DropdownMenu.ItemIcon ios={{ name: menuOption.iosIcon as never }} />
              ) : null}
              <DropdownMenu.ItemTitle>{menuOption.title}</DropdownMenu.ItemTitle>
            </DropdownMenu.Item>
          );
        })}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
};
