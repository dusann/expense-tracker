Compare the implemented screen "$ARGUMENTS" with its design.

1. Find the screen's screenshot in design/screenshots/ and its markup in design/screens/ (the inline styles hold the exact colours, sizes and copy). Read the matching section of docs/DESIGN.md.
2. Read the screen's implementation and the components it uses.
3. List every difference: layout and spacing, colours (must come from src/theme/tokens.ts), typography, copy, states, touch targets and accessibility labels.
4. Fix the differences, keeping components reusable. Do not change behaviour that the requirements define.
5. Summarise what you changed and anything you deliberately left different, with the reason.
