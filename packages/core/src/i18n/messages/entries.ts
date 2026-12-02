// Text for this area of the app (both apps). Keys start with 'entries.'.
import { defineMessages } from '../types';

export const entries = defineMessages(
  {
    'entries.title': 'Entries',
    'entries.filterByCategory': 'Filter by category',
    'entries.empty': 'No expenses yet.',
    'entries.emptyWeb': 'No expenses yet. Press N or Add expense to log one.',
    'entries.emptyGroup': 'No {group} expenses yet.',
    'entries.deleted': 'Expense deleted',
    'entries.deleteLabel': 'Delete {name}, {amount}',
    'entries.showMore': 'Show more',
  },
  {
    'entries.title': 'Unosi',
    'entries.filterByCategory': 'Filtriraj po kategoriji',
    'entries.empty': 'Još nema troškova.',
    'entries.emptyWeb': 'Još nema troškova. Pritisni N ili „Dodaj trošak“ da uneseš trošak.',
    'entries.emptyGroup': 'Još nema troškova u kategoriji {group}.',
    'entries.deleted': 'Trošak je obrisan',
    'entries.deleteLabel': 'Obriši {name}, {amount}',
    'entries.showMore': 'Prikaži još',
  },
);
