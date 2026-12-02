// Text for this area of the app (both apps). Keys start with 'overview.'.
// Home (mobile), Overview (web), the Dashboard's Month view and the banners on Home.
// Serbian month names come from Intl in the nominative ('novembar'), so phrases that take a month
// use prepositions with the same form ('za novembar', 'u odnosu na novembar').
import { defineMessages } from '../types';

export const overview = defineMessages(
  {
    'overview.title': 'Overview',
    'overview.month': 'Month',
    'overview.history': 'History',

    // Total card
    'overview.spentThisMonth': 'Spent this month',
    'overview.spentIn': 'Spent in {month}',
    'overview.opensDashboard': 'Opens the dashboard',
    'overview.sameAs': 'Same as {month}',
    'overview.sameAsSoFar': 'Same as {month} so far',
    'overview.lessThan': '{percent}% less than {month}',
    'overview.lessThanSoFar': '{percent}% less than {month} so far',
    'overview.moreThan': '{percent}% more than {month}',
    'overview.moreThanSoFar': '{percent}% more than {month} so far',
    'overview.sameAsAverage': 'Same as average',
    'overview.belowAverage': '{percent}% below average',
    'overview.aboveAverage': '{percent}% above average',
    // The average pill's tooltip: '{comparison}' is one of the tip* sentences below.
    'overview.averageTip': 'Average of the 12 months before: {average} a month. {comparison}',
    'overview.tipThisMonth': 'This month so far',
    'overview.tipMonth': '{month}',
    'overview.tipSame': '{period}: {total}, the same.',
    'overview.tipBelow': '{period}: {total}, {percent}% below.',
    'overview.tipAbove': '{period}: {total}, {percent}% above.',

    // Placeholders for later
    'overview.support': 'Support the app',
    'overview.supportLater': 'Donations are coming later',
    'overview.account': 'Account',
    'overview.accountLater': 'Accounts are coming later',

    // Recent
    'overview.recent': 'Recent',
    'overview.seeAll': 'See all',
    'overview.emptyThisMonth': 'No expenses yet. Tap + to log one.',
    'overview.emptyThisMonthWeb': 'No expenses yet. Press N or Add expense to log one.',
    'overview.emptyMonth': 'No expenses in {month}.',

    // By category (Dashboard month view, web Overview)
    'overview.byCategory': 'By category',
    'overview.byCategoryLabel': 'Spending by category: {list}',
    'overview.currencySpent': '{currency} spent',
    'overview.noExpensesThisMonth': 'No expenses this month.',
    'overview.showsEntries': 'Shows these entries',
    'overview.showEntries': 'Show these entries',
    'overview.sumLabel': 'Sum {amount}',

    // Daily spending
    'overview.dailySpending': 'Daily spending',
    'overview.withoutRecurring': 'Without recurring',
    'overview.avgPerDay': 'Avg {amount} / day',
    'overview.dailyLabel': 'Daily spending without recurring, average {amount} per day',
    'overview.perDayWithoutRecurring': '{amount} a day · without recurring',
    'overview.dailyLabelWeb': 'Daily spending without recurring, {amount} a day on average',

    // Banners: recurring amounts, active trip, backup reminder
    'overview.needsAmountLabel': {
      one: '{count} recurring needs an amount',
      other: '{count} recurring need an amount',
    },
    'overview.fillInOne': 'Fill in a recurring amount',
    'overview.fillInMany': 'Fill in recurring amounts',
    'overview.fillInHint': 'Lists them so you can add the amounts',
    'overview.onTrip': 'On a trip: {name}',
    'overview.tripMeta': '{amount} so far · day {day}',
    'overview.tripLabel': 'On a trip: {name}, {meta}',
    'overview.opensTrip': 'Opens the trip',
    'overview.backUp': 'Back up your data',
    'overview.backUpLabel': 'Back up your data. {meta}',
    'overview.backUpHint': 'Saves a backup file now',
    'overview.noBackupYet': 'No backup yet · data lives only on this device',
    'overview.noBackupYetWeb': 'No backup yet: download a copy',
    'overview.lastBackup': {
      one: 'Last backup {count} day ago',
      other: 'Last backup {count} days ago',
    },
    'overview.downloadBackup': 'Download backup',
    'overview.backedUp': 'Backed up to {file}',
    'overview.backupFailed': 'Backup failed: {error}',
    'overview.downloaded': 'Downloaded {file}',
  },
  {
    'overview.title': 'Pregled',
    'overview.month': 'Mesec',
    'overview.history': 'Istorija',

    'overview.spentThisMonth': 'Potrošeno ovog meseca',
    'overview.spentIn': 'Potrošeno za {month}',
    'overview.opensDashboard': 'Otvara analizu',
    'overview.sameAs': 'Isto kao u {month:loc}',
    'overview.sameAsSoFar': 'Do sada isto kao u {month:loc}',
    'overview.lessThan': '{percent}% manje nego u {month:loc}',
    'overview.lessThanSoFar': 'Do sada {percent}% manje nego u {month:loc}',
    'overview.moreThan': '{percent}% više nego u {month:loc}',
    'overview.moreThanSoFar': 'Do sada {percent}% više nego u {month:loc}',
    'overview.sameAsAverage': 'Isto kao prosek',
    'overview.belowAverage': '{percent}% ispod proseka',
    'overview.aboveAverage': '{percent}% iznad proseka',
    'overview.averageTip': 'Prosek prethodnih 12 meseci: {average} mesečno. {comparison}',
    'overview.tipThisMonth': 'Ovog meseca do sada',
    'overview.tipMonth': 'Za {month}',
    'overview.tipSame': '{period}: {total}, isto.',
    'overview.tipBelow': '{period}: {total}, {percent}% ispod.',
    'overview.tipAbove': '{period}: {total}, {percent}% iznad.',

    'overview.support': 'Podrži aplikaciju',
    'overview.supportLater': 'Donacije stižu kasnije',
    'overview.account': 'Nalog',
    'overview.accountLater': 'Nalozi stižu kasnije',

    'overview.recent': 'Nedavno',
    'overview.seeAll': 'Prikaži sve',
    'overview.emptyThisMonth': 'Još nema troškova. Dodirni + da uneseš trošak.',
    'overview.emptyThisMonthWeb':
      'Još nema troškova. Pritisni N ili „Dodaj trošak“ da uneseš trošak.',
    'overview.emptyMonth': 'Nema troškova za {month}.',

    'overview.byCategory': 'Po kategorijama',
    'overview.byCategoryLabel': 'Potrošnja po kategorijama: {list}',
    'overview.currencySpent': '{currency} potrošeno',
    'overview.noExpensesThisMonth': 'Nema troškova u ovom mesecu.',
    'overview.showsEntries': 'Prikazuje ove unose',
    'overview.showEntries': 'Prikaži ove unose',
    'overview.sumLabel': 'Zbir {amount}',

    'overview.dailySpending': 'Dnevna potrošnja',
    'overview.withoutRecurring': 'Bez stalnih troškova',
    'overview.avgPerDay': 'Prosek {amount} / dan',
    'overview.dailyLabel': 'Dnevna potrošnja bez stalnih troškova, prosek {amount} po danu',
    'overview.perDayWithoutRecurring': '{amount} po danu · bez stalnih troškova',
    'overview.dailyLabelWeb': 'Dnevna potrošnja bez stalnih troškova, u proseku {amount} po danu',

    'overview.needsAmountLabel': {
      one: '{count} stalni trošak čeka iznos',
      few: '{count} stalna troška čekaju iznos',
      other: '{count} stalnih troškova čeka iznos',
    },
    'overview.fillInOne': 'Unesi iznos stalnog troška',
    'overview.fillInMany': 'Unesi iznose stalnih troškova',
    'overview.fillInHint': 'Prikazuje ih da uneseš iznose',
    'overview.onTrip': 'Na putovanju: {name}',
    'overview.tripMeta': '{amount} do sada · {day}. dan',
    'overview.tripLabel': 'Na putovanju: {name}, {meta}',
    'overview.opensTrip': 'Otvara putovanje',
    'overview.backUp': 'Napravi rezervnu kopiju',
    'overview.backUpLabel': 'Napravi rezervnu kopiju. {meta}',
    'overview.backUpHint': 'Odmah čuva rezervnu kopiju u fajl',
    'overview.noBackupYet': 'Još nema rezervne kopije · podaci postoje samo na ovom uređaju',
    'overview.noBackupYetWeb': 'Još nema rezervne kopije: preuzmi primerak',
    'overview.lastBackup': {
      one: 'Poslednja rezervna kopija pre {count} dan',
      few: 'Poslednja rezervna kopija pre {count} dana',
      other: 'Poslednja rezervna kopija pre {count} dana',
    },
    'overview.downloadBackup': 'Preuzmi rezervnu kopiju',
    'overview.backedUp': 'Rezervna kopija sačuvana: {file}',
    'overview.backupFailed': 'Pravljenje rezervne kopije nije uspelo: {error}',
    'overview.downloaded': 'Preuzeto: {file}',
  },
);
