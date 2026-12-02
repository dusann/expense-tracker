// Text for this area of the app (both apps). Keys start with 'shell.'.
// The app frame: navigation, startup errors and the shared components (sheets, dialogs, rows…).
import { defineMessages } from '../types';

export const shell = defineMessages(
  {
    // Navigation (mobile tabs, web sidebar)
    'shell.home': 'Home',
    'shell.dashboard': 'Dashboard',
    'shell.overview': 'Overview',
    'shell.history': 'History',
    'shell.entries': 'Entries',
    'shell.trips': 'Trips',
    'shell.recurring': 'Recurring',
    'shell.categories': 'Categories',
    'shell.settings': 'Settings',
    'shell.addExpense': 'Add expense',
    'shell.addExpenseShortcut': 'Add expense (N)',
    'shell.mainNav': 'Main',
    'shell.dataStaysHere': 'Data stays in this browser.',

    // Startup: the database didn't open
    'shell.useHere': 'Use here',
    'shell.movingHere': 'Moving here…',
    'shell.openElsewhere': 'Open in another tab',
    'shell.alreadyOpen': 'Already open in another tab',
    'shell.oneTabAtATime':
      'Expense Tracker works in one tab at a time, so changes are never lost between tabs.',
    'shell.movedMessage': 'Expense Tracker moved to another tab. It works in one tab at a time.',
    'shell.lockedMessage':
      'Expense Tracker works in one tab at a time. Use it here, and the other tab lets it go.',
    'shell.notIsolatedTitle': 'This site can’t store data yet',
    'shell.notIsolatedMessage':
      'The web server must send the Cross-Origin-Opener-Policy: same-origin and ' +
      'Cross-Origin-Embedder-Policy: require-corp headers.',
    'shell.couldNotOpenDatabase': 'Could not open the database',
    'shell.couldNotOpenData': 'Could not open your data',

    // Shared components
    'shell.backTo': 'Back to {label}',
    'shell.dragToClose': 'Drag down to close',
    'shell.done': 'Done',
    'shell.archived': 'Archived',
    'shell.decimalComma': 'Decimal comma',
    'shell.deleteDigit': 'Delete digit',
    'shell.fieldChange': '{label}, change',
  },
  {
    'shell.home': 'Pregled',
    'shell.dashboard': 'Analiza',
    'shell.overview': 'Pregled',
    'shell.history': 'Istorija',
    'shell.entries': 'Unosi',
    'shell.trips': 'Putovanja',
    'shell.recurring': 'Stalni troškovi',
    'shell.categories': 'Kategorije',
    'shell.settings': 'Podešavanja',
    'shell.addExpense': 'Dodaj trošak',
    'shell.addExpenseShortcut': 'Dodaj trošak (N)',
    'shell.mainNav': 'Glavni meni',
    'shell.dataStaysHere': 'Podaci ostaju u ovom pregledaču.',

    'shell.useHere': 'Koristi ovde',
    'shell.movingHere': 'Premeštam ovde…',
    'shell.openElsewhere': 'Otvoreno u drugoj kartici',
    'shell.alreadyOpen': 'Već otvoreno u drugoj kartici',
    'shell.oneTabAtATime':
      'Expense Tracker radi u jednoj kartici odjednom, pa se izmene nikad ne gube između kartica.',
    'shell.movedMessage':
      'Expense Tracker je premešten u drugu karticu. Radi u jednoj kartici odjednom.',
    'shell.lockedMessage':
      'Expense Tracker radi u jednoj kartici odjednom. Koristi ga ovde, a druga kartica će ga pustiti.',
    'shell.notIsolatedTitle': 'Ovaj sajt još ne može da čuva podatke',
    'shell.notIsolatedMessage':
      'Veb server mora da šalje zaglavlja Cross-Origin-Opener-Policy: same-origin i ' +
      'Cross-Origin-Embedder-Policy: require-corp.',
    'shell.couldNotOpenDatabase': 'Baza podataka nije mogla da se otvori',
    'shell.couldNotOpenData': 'Podaci nisu mogli da se otvore',

    'shell.backTo': 'Nazad na {label}',
    'shell.dragToClose': 'Prevuci nadole da zatvoriš',
    'shell.done': 'Gotovo',
    'shell.archived': 'Arhivirano',
    'shell.decimalComma': 'Decimalni zarez',
    'shell.deleteDigit': 'Obriši cifru',
    'shell.fieldChange': '{label}, promeni',
  },
);
