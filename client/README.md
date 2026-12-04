# SafeSteps · Client

React 19 + Vite + Tailwind CSS v4 frontend. See the [main README](../README.md) for the full documentation (English / Español).

```bash
cp .env.example .env   # VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_KEY (anon)
npm install
npm run dev            # http://localhost:5173
npm run lint
npm run build
```

Design system components live in [`src/components/ui`](src/components/ui). Use them (Page, PageHeader, Card, Button, TextField, OptionList, SegmentedControl, ToggleRow, BottomNav…) so every screen keeps the same look.
