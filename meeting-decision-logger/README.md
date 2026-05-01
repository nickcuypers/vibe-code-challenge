# Meeting Decision Logger

A small static meeting workspace for capturing decisions, owners, due dates, unresolved questions, and a generated follow-up summary.

## Features

- Decision form with owner and due-date fields
- Unresolved question list with optional owner assignment
- Live generated follow-up summary
- Copy-to-clipboard summary action
- Local browser storage so meeting notes survive refreshes

## Run

Open `index.html` directly in a browser.

```powershell
Invoke-Item .\index.html
```

Or serve the folder locally with any static web server:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080`.
