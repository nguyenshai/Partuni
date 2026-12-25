/** Stand-in for expo-router in screen tests: the hook stand-in plus the components screens render. */
import { createElement, type ReactNode } from "react";
import { Text } from "react-native";
import * as base from "./router";

export const router = Object.assign(base.router, { dismissAll: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() });
export const { useFocusEffect, useLocalSearchParams, useNavigation, routeParams } = base;

type Options = { headerRight?: () => ReactNode; title?: string };
function navigator(name: string) {
  const Navigator = ({ children }: { children?: ReactNode }) => createElement(Text, null, name, children);
  Navigator.Screen = ({ options, name: screen }: { options?: Options; name?: string }) =>
    createElement(Text, null, screen ?? "", options?.headerRight?.());
  return Navigator;
}
export const Stack = navigator("stack:");
export const Tabs = navigator("tabs:");
export const Redirect = ({ href }: { href: string }) => createElement(Text, null, `redirect:${href}`);
export const Link = ({ children, testID }: { children?: ReactNode; testID?: string }) => createElement(Text, { testID }, children);
