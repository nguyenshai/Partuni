/** Stand-in for expo-router in hook tests. A focus effect runs like a normal effect. */
import { useEffect, type EffectCallback } from "react";

export const routeParams: { current: Record<string, string> } = { current: {} };
export const router = { back: jest.fn(), replace: jest.fn(), push: jest.fn() };
export const navigation = { addListener: jest.fn((_type: string, _cb: (e: unknown) => void) => jest.fn()), dispatch: jest.fn() };

export const useFocusEffect = (effect: EffectCallback) => useEffect(effect, [effect]);
export const useLocalSearchParams = () => routeParams.current;
export const useNavigation = () => navigation;
