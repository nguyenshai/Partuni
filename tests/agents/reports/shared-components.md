# Unit testing agent: shared/components

- Component: `mobile/src/shared/components/BottomSheet.tsx`, `mobile/src/shared/components/Button.tsx`, `mobile/src/shared/components/Choice.tsx`, `mobile/src/shared/components/ErrorBanner.tsx`, `mobile/src/shared/components/HeaderButton.tsx`, `mobile/src/shared/components/History.tsx`, `mobile/src/shared/components/Screen.tsx`, `mobile/src/shared/components/ServerWakingBanner.tsx`, `mobile/src/shared/components/SlotPicker.tsx`, `mobile/src/shared/components/StateBadge.tsx`, `mobile/src/shared/components/TextField.tsx`
- Test script: `mobile/src/__tests__/generated/shared-components.generated.test.tsx`
- Run at: 2026-12-26 11:36, 2.5 minutes
- Repairs used: 1 of 2
- Cases: 73/73 passed, 11 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| BottomSheet BottomSheet shows the title and children when visible | Passed |
| BottomSheet BottomSheet shows nothing when not visible | Passed |
| BottomSheet BottomSheet closes on a backdrop press and on the Back request | Passed |
| BottomSheet BottomSheet adds keyboard space on Android and removes it when the keyboard hides | Passed |
| BottomSheet BottomSheet removes its keyboard listeners and forgets the height when closed | Passed |
| BottomSheet BottomSheet does not listen for Android keyboard events on iOS | Passed |
| Button Button calls onPress when enabled | Passed |
| Button Button ignores presses when disabled | Passed |
| Button Button loading primary variant is disabled and shows a spinner | Passed |
| Button Button loading secondary variant is disabled and shows a spinner | Passed |
| Button Button loading danger variant is disabled and shows a spinner | Passed |
| Choice Choice marks the selected option and reports the pressed value | Passed |
| Choice Choice with no value, testID or options error selects nothing | Passed |
| Choice Choice with an empty option list renders no radios | Passed |
| Choice Choice shows the error and ignores presses when disabled | Passed |
| ErrorBanner ErrorBanner renders nothing for message null | Passed |
| ErrorBanner ErrorBanner renders nothing for message undefined | Passed |
| ErrorBanner ErrorBanner renders nothing for message "" | Passed |
| ErrorBanner ErrorBanner shows the message without a Retry button | Passed |
| ErrorBanner ErrorBanner retries when Retry is pressed | Passed |
| ErrorBanner ErrorBanner SuccessBanner shows its message | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for null | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for undefined | Passed |
| ErrorBanner ErrorBanner SuccessBanner renders nothing for "" | Passed |
| HeaderButton HeaderButton shows its title and handles a press | Passed |
| History History lists entries in the given order with labels, dates and messages | Passed |
| History History with no entries shows only the heading | Passed |
| History History falls back to the raw status and a dash for an invalid date | Passed |
| History History renders an empty line for an empty message | Passed |
| Screen Screen renders children and footer with the top inset | Passed |
| Screen Screen on Android without footer or inset adds no top padding | Passed |
| Screen Screen PageTitle shows the title and subtitle | Passed |
| Screen Screen PageTitle omits an empty subtitle | Passed |
| Screen Screen Loading uses the default label and a primary spinner | Passed |
| Screen Screen Loading shows a custom label | Passed |
| Screen Screen Card renders its children and testID | Passed |
| Screen Screen InfoRow shows a selectable value | Passed |
| Screen Screen InfoRow shows a dash for value null | Passed |
| Screen Screen InfoRow shows a dash for value undefined | Passed |
| Screen Screen InfoRow shows a dash for value "" | Passed |
| Screen Screen InfoRow shows a dash for value "   " | Passed |
| ServerWakingBanner ServerWakingBanner is hidden until a request is slow, then hides again | Passed |
| ServerWakingBanner ServerWakingBanner unsubscribes on unmount | Passed |
| SlotPicker SlotPicker renders a 7 by 3 grid with the selected cells checked | Passed |
| SlotPicker SlotPicker adds a slot in week order | Passed |
| SlotPicker SlotPicker removes a selected slot | Passed |
| SlotPicker SlotPicker drops invalid slots when a cell is toggled | Passed |
| SlotPicker SlotPicker ignores presses when disabled | Passed |
| StateBadge StateBadge shows its label with tone blue | Passed |
| StateBadge StateBadge shows its label with tone green | Passed |
| StateBadge StateBadge shows its label with tone gray | Passed |
| StateBadge StateBadge shows its label with tone red | Passed |
| StateBadge StateBadge shows its label with tone amber | Passed |
| StateBadge StateBadge shows its label with the default tone | Passed |
| StateBadge StateBadge stateTone maps "PUBLISHED" to green | Passed |
| StateBadge StateBadge stateTone maps "OPEN" to green | Passed |
| StateBadge StateBadge stateTone maps "ACTIVE" to green | Passed |
| StateBadge StateBadge stateTone maps "ACCEPTED" to green | Passed |
| StateBadge StateBadge stateTone maps "DRAFT" to gray | Passed |
| StateBadge StateBadge stateTone maps "EXPIRED" to gray | Passed |
| StateBadge StateBadge stateTone maps "UNAVAILABLE" to gray | Passed |
| StateBadge StateBadge stateTone maps "CLOSED" to red | Passed |
| StateBadge StateBadge stateTone maps "SUSPENDED" to red | Passed |
| StateBadge StateBadge stateTone maps "REJECTED" to red | Passed |
| StateBadge StateBadge stateTone maps "PENDING" to amber | Passed |
| StateBadge StateBadge stateTone maps "OTHER" to blue | Passed |
| StateBadge StateBadge stateTone maps "" to blue | Passed |
| StateBadge StateBadge stateTone maps "open" to blue | Passed |
| TextField TextField shows the label and hint and forwards text changes | Passed |
| TextField TextField shows the error instead of the hint | Passed |
| TextField TextField passes multiline to the input | Passed |
| TextField TextField password can be shown and hidden again | Passed |
| TextField TextField password toggle has no testID when the input has none | Passed |
