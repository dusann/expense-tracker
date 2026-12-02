// Text for this area of the app (both apps). Keys start with 'expense.'.
// Adding and editing an expense, the monthly budget, and entries that still need an amount.
import { defineMessages } from '../types';

export const expense = defineMessages(
  {
    // Add / edit
    'expense.new': 'New expense',
    'expense.edit': 'Edit expense',
    'expense.delete': 'Delete expense',
    'expense.saved': 'Saved {amount} {currency}',
    'expense.updated': 'Expense updated',
    'expense.deleted': 'Expense deleted',
    'expense.amountLabel': 'Amount {amount} {currency}',
    'expense.categoryOptional': 'Category · optional',
    'expense.trip': 'Trip: {name}',
    'expense.addToTrip': 'Add to {name}',
    'expense.partOfTrip': 'Part of {name}',
    'expense.tripCountsInMonth': 'Trip spending also counts in the month',
    'expense.openHint': 'Opens the expense for editing',

    // Monthly budget
    'expense.monthlyBudget': 'Monthly budget',
    'expense.budgetEachMonth': 'Budget each month',
    'expense.budgetHintHome':
      'From {month} on, until you change it. Home shows how much of it you’ve spent.',
    'expense.budgetHintOverview':
      'From {month} on, until you change it. Overview shows how much of it you’ve spent.',
    'expense.removeBudget': 'Remove budget',
    'expense.noBudgetFrom': 'No budget from {month}',
    'expense.budgetPerMonth': 'Budget {amount} {currency} a month',
    'expense.setBudget': 'Set a monthly budget',
    'expense.changeBudgetHint': 'Changes the monthly budget',
    'expense.changeBudget': 'Change the monthly budget',
    'expense.overBudget': 'Over budget',
    'expense.percentOfBudget': '{percent}% of budget',
    'expense.amountLeft': '{amount} left',
    'expense.amountOver': '{amount} over',
    'expense.budgetLabelLeft': '{status}: {spent} of {budget} {currency}, {rest} {currency} left',
    'expense.budgetLabelOver': '{status}: {spent} of {budget} {currency}, {rest} {currency} over',

    // Recurring entries waiting for an amount
    'expense.needsAmountTitle': 'Needs an amount',
    'expense.allHaveAmount': 'All recurring expenses have an amount.',
    'expense.recurringExpense': 'Recurring expense',
    'expense.addAmountFor': '{name}, add amount',
    'expense.allRecurring': 'All recurring expenses',
  },
  {
    'expense.new': 'Novi trošak',
    'expense.edit': 'Izmeni trošak',
    'expense.delete': 'Obriši trošak',
    'expense.saved': 'Sačuvano {amount} {currency}',
    'expense.updated': 'Trošak je izmenjen',
    'expense.deleted': 'Trošak je obrisan',
    'expense.amountLabel': 'Iznos {amount} {currency}',
    'expense.categoryOptional': 'Kategorija · opciono',
    'expense.trip': 'Putovanje: {name}',
    'expense.addToTrip': 'Dodaj u {name}',
    'expense.partOfTrip': 'Deo putovanja {name}',
    'expense.tripCountsInMonth': 'Troškovi putovanja ulaze i u mesečni zbir',
    'expense.openHint': 'Otvara trošak za izmenu',

    'expense.monthlyBudget': 'Mesečni budžet',
    'expense.budgetEachMonth': 'Budžet za svaki mesec',
    'expense.budgetHintHome':
      'Važi od meseca {month} dok ga ne promeniš. Na Pregledu vidiš koliko je od njega potrošeno.',
    'expense.budgetHintOverview':
      'Važi od meseca {month} dok ga ne promeniš. Na Pregledu vidiš koliko je od njega potrošeno.',
    'expense.removeBudget': 'Ukloni budžet',
    'expense.noBudgetFrom': 'Bez budžeta od meseca {month}',
    'expense.budgetPerMonth': 'Budžet {amount} {currency} mesečno',
    'expense.setBudget': 'Postavi mesečni budžet',
    'expense.changeBudgetHint': 'Menja mesečni budžet',
    'expense.changeBudget': 'Promeni mesečni budžet',
    'expense.overBudget': 'Preko budžeta',
    'expense.percentOfBudget': '{percent}% budžeta',
    'expense.amountLeft': 'Preostalo {amount}',
    'expense.amountOver': 'Prekoračeno {amount}',
    'expense.budgetLabelLeft':
      '{status}: {spent} od {budget} {currency}, preostalo {rest} {currency}',
    'expense.budgetLabelOver':
      '{status}: {spent} od {budget} {currency}, prekoračeno {rest} {currency}',

    'expense.needsAmountTitle': 'Čeka iznos',
    'expense.allHaveAmount': 'Svi stalni troškovi imaju iznos.',
    'expense.recurringExpense': 'Stalni trošak',
    'expense.addAmountFor': '{name}, unesi iznos',
    'expense.allRecurring': 'Svi stalni troškovi',
  },
);
