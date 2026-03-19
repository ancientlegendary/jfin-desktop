# JFin Desktop — Setup Guide

## Prerequisites

### 1. Install Rust
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

### 2. Install system dependencies

**macOS:**
```bash
xcode-select --install
```

**Windows:**
- Install [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- Install [WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (pre-installed on Win 11)

**Linux (Debian/Ubuntu):**
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

### 3. Install dependencies & Tauri CLI

The Tauri CLI is included as an npm dev dependency, so no separate install is needed.

```bash
cd jfin-desktop
npm install
```

## Getting Started

```bash
# Run in development mode (hot reload)
npx tauri dev

# Build for production
npx tauri build
```

> **Alternative:** If you prefer a global Cargo install, run:
> `cargo install tauri-cli --version "^2" --locked` then use `cargo tauri dev`

## Project Structure

```
jfin-desktop/
├── src/                    # React frontend
│   ├── components/         # Reusable UI components
│   ├── hooks/              # React hooks (useAppState, etc.)
│   ├── lib/                # Core logic
│   │   ├── types.ts        # TypeScript types (ported from Models.swift)
│   │   ├── database.ts     # SQLite CRUD + migrations
│   │   ├── stockService.ts # Yahoo Finance API (ported from StockService.swift)
│   │   └── currency.ts     # Currency formatting
│   ├── pages/              # Page components
│   │   ├── Dashboard.tsx   # Main dashboard (ported from DashboardView.swift)
│   │   └── Placeholder.tsx # Placeholder for unported views
│   ├── styles/             # CSS
│   ├── App.tsx             # Root component
│   └── main.tsx            # Entry point
├── src-tauri/              # Rust backend (Tauri)
│   ├── src/
│   │   ├── lib.rs          # Tauri plugin setup
│   │   └── main.rs         # Entry point
│   ├── Cargo.toml          # Rust dependencies
│   └── tauri.conf.json     # Tauri configuration
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── tsconfig.json
```

## Architecture Mapping (Swift → TypeScript)

| Swift (iOS)              | TypeScript (Desktop)          |
|--------------------------|-------------------------------|
| SwiftData @Model         | SQLite tables + TS interfaces |
| ModelContainer           | @tauri-apps/plugin-sql        |
| @AppStorage              | settings table (key-value)    |
| ObservableObject         | React Context + useState      |
| SwiftUI View             | React Component               |
| NavigationStack          | React Router (or state-based) |
| URLSession               | fetch()                       |
| CloudKit                 | TBD (Supabase, Firebase, etc) |
| LocalAuthentication      | OS keychain / PIN (planned)   |

## Next Steps (Views to Port)

1. **Cash Flow** — Port `CashFlowView.swift` and `ExpensesContainerView.swift`
2. **Net Worth** — Port `AssetsView.swift` and `LiabilitiesView.swift`
3. **Investments** — Port `InvestmentView.swift`, `LiveStockDetailView.swift`, `BondPortfolioView.swift`
4. **Tax & Saving** — Port `TaxSavingView.swift`
5. **Roadmap** — Port `ForecastView.swift`
6. **Budget** — Port `BudgetView.swift` and `BudgetViewModel.swift`
7. **Add Transaction** — Port `AddTransactionView.swift`
8. **Settings** — Port settings/preferences
