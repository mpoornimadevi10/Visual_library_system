# Library Bookshelf Visualizer

Configure a modular library bookshelf in 3D, save it to your account, and manage every saved configuration in one table. The 3D model is built with HTML and CSS only, and the thank-you pop-up shown after each save is a React component that uses state and props.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm start
```

Then open <http://localhost:3001>.

`npm run dev` restarts the server whenever you edit a server file. `npm test` runs the API tests.

**Using VS Code Live Server?** It is set to serve the `public` folder on port 5501. Keep `npm start` running in a terminal as well, because logging in and saving need the server.

## What you can do

- **Configure a bookcase:** 1 to 6 cupboards, 1 to 6 shelves each, seven door materials, three opening styles (open and close, sliding, lift up), four wood finishes, and under-shelf LED lighting in three colour temperatures.
- **View it in 3D:** pick any angle from 0° to 360°, spin it, open all doors, or click a single door to open it.
- **Accounts:** register, log in (the password is checked), edit your profile, log out. Your session is remembered.
- **Saved records:** every record in one table. Edit cells in place, then:
  - **Update** saves the row to both databases.
  - **Alter** adds a new custom field (local database only).
  - **Delete** removes the record from both databases.
- **Update counter:** every save adds one to the customer's update count, and a thank-you pop-up shows the customer ID and the total number of updates.

## The thank-you pop-up (React state and props)

`public/assets/js/ThankYouPopup.jsx` contains two components:

| Component | React concept | What it does |
| --- | --- | --- |
| `ThankYouHost` | State (`useState`) | Remembers the latest saved record: name, customer ID and update count. `null` means no pop-up. |
| `ThankYouPopup` | Props | Receives `customerName`, `customerId`, `updateCount` and `onClose` from `ThankYouHost` and only displays them. |

After a save, the server adds 1 to `updateCount` and sends back the customer ID and the new total. `UI.thankYou(...)` in `ui.js` passes them to `window.showThankYouPopup(...)`, which calls `setPopup(...)`. That state change makes React render `ThankYouPopup` with the new props. Closing the pop-up sets the state back to `null`.

Babel (in `public/assets/vendor`) turns the JSX into JavaScript in the browser, so there is no build step. Open the page through `npm start` or Live Server: the JSX file can't load when `index.html` is opened straight from disk.

## Project structure

```text
Ass-3/
├── server.js                  Web server and JSON API (Express)
├── server/
│   ├── config.js              Port and database locations (can be changed with environment variables)
│   └── store.js               Reads, merges, validates and saves records
├── public/                    Everything the browser loads (the only folder the server shares)
│   ├── index.html             Configurator, saved records, log-in and profile dialogs
│   ├── favicon.svg
│   └── assets/
│       ├── css/               base.css (design system), configurator.css (layout and 3D engine),
│       │                      records.css (table and dialogs)
│       ├── js/                api.js, ui.js, configurator.js, records.js, account.js, main.js,
│       │                      ThankYouPopup.jsx (the React thank-you pop-up)
│       ├── fonts/             Literata and Hanken Grotesk (self-hosted, open licence)
│       └── vendor/            React 18.3.1, ReactDOM and Babel (stored here so it works offline)
├── data/
│   └── local_database.json    This project's database
├── scripts/
│   └── update_doors.py        Regenerates the cabinet markup in public/index.html
└── test/
    └── api.test.js            API tests (run on temporary copies of the databases)
```

## How the data is stored

Two JSON databases are used, exactly as before:

| | Main database | Local database |
| --- | --- | --- |
| File | `../BP ass-2/BP ass-1/database.json` (shared with BP ass-1) | `data/local_database.json` |
| Holds | Standard fields only | Every field, including custom ones |
| Written by | Update and profile changes | Everything: Save configuration, Alter, Update, register |

Standard fields: `id`, `customerName`, `emailAddress`, `mobileNumber`, `racksInput`, `shelvesInput`, `auth-password`, `name`, `updateCount`.

When a record is read, the two copies are merged. If the `BP ass-2` folder isn't next to this project, the server uses `data/main_database.json` instead, so the project also runs on its own on any computer.

You can change the locations without editing code:

```bash
# PowerShell
$env:PORT=3002; $env:MAIN_DB_FILE="C:\path\to\database.json"; npm start
```

| Variable | Default |
| --- | --- |
| `PORT` | `3001` |
| `MAIN_DB_FILE` | `../BP ass-2/BP ass-1/database.json` |
| `LOCAL_DB_FILE` | `data/local_database.json` |

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Checks the server is running |
| GET | `/api/state?userId=` | One customer's record (without the password) |
| GET | `/api/all-states` | Every record, for the table |
| POST | `/api/state` | Saves `{ userId, state }` to the local database |
| PUT | `/api/state` | Saves `{ userId, state }` to both databases. Add `previousUserId` to change the email address |
| DELETE | `/api/state?userId=` | Deletes a record from both databases |
| POST | `/api/auth/register` | Creates an account |
| POST | `/api/auth/login` | Checks the email and password |

Every save returns `{ status, userId, id, customerName, updateCount, record }`. Errors return `{ status: "error", error, message }` with a matching HTTP status.

## Changes in version 2

The features are the same as before. The interface was redesigned and these bugs were fixed.

**Security and data**
- The server shared its whole folder, so anyone could download `local_database.json` (with passwords) or `server.js` from the browser. Now only `public/` is shared.
- Logging in accepted any password, and an unknown email logged in as a blank user. The password is now checked.
- Registering with an email that already existed overwrote that account. It now asks you to log in instead.
- Changing your email in the profile created a second copy of your record with a new ID and a reset counter. The record now moves to the new email and keeps its ID and update count.
- The path to the main database was hard-coded for one computer, and saving failed with a server error if that folder was missing. It is now relative and falls back to a project copy.
- A damaged database file was silently treated as empty and then overwritten. It is now backed up first, and saves go to a temporary file first so a crash mid-save can't corrupt the database.
- Custom fields found in the main database were deleted at start-up. They are now moved to the local database instead.

**Saving and the update counter**
- After **Save configuration**, a customer who was also in the main database still saw their old values, because the main copy always won. The newer value is now shown.
- The table could show an older update count than the thank-you message. Counts now always match.
- A customer could end up with two different IDs, and a non-numeric ID made the next new ID blank. IDs are now whole numbers, unique, and checked.
- Clearing a cell in the table, or a custom field, couldn't save an empty value. It can now.
- Mobile numbers, cupboard and shelf counts, and email addresses are now also checked by the server.

**Interface**
- After logging in or reloading, the 3D view ignored your saved number of cupboards and shelves. It now matches.
- `id` and `updateCount` showed up as editable "custom" fields after logging in. Custom fields whose names matched page elements (for example `led-toggle`) could change the page.
- Logging out left the previous person's custom fields and sizes in place, so the next person could save them by mistake.
- Text with quotes or HTML in the table or custom fields broke the page. Emails with an apostrophe broke the table buttons.
- Pasting a mobile number with spaces (for example `98765 43210`) kept only 9 digits.
- Books were drawn in front of closed wooden doors, doors swung into the cabinet instead of out, the frame's front edges never appeared, and **Open all doors** did nothing with sliding doors. The cabinet now also keeps realistic proportions, so it never overflows the screen.
- Browser pop-ups (`alert`, `confirm`, `prompt`) were replaced with proper dialogs and notifications. The interface now works on phones and tablets and with a keyboard, and shows whether the server is connected.

## Regenerating the cabinet markup

The 3D cabinet always contains 6 cupboards × 6 shelves, and CSS shows the number you pick. To change that markup, edit `scripts/update_doors.py` and run:

```bash
python scripts/update_doors.py
```
