// Text for this area of the app (both apps). Keys start with 'history.'.
// Monthly history: the Dashboard's History view (mobile) and the History page (web), and the
// bar chart's average line.
import { defineMessages } from '../types';

export const history = defineMessages(
  {
    'history.title': 'History',
    'history.period': 'Period',
    'history.periodLabel': 'Period: {range}',
    'history.changesPeriod': 'Changes the period',
    'history.categoryLabel': 'Category: {name}',
    'history.changesCategory': 'Changes the category',
    'history.thisYear': 'This year ({year})',
    'history.monthlyAverage': 'Monthly average',
    'history.monthlySpending': 'Monthly spending',
    'history.chartLabel': '{range}, average {amount}',
    'history.months': 'Months',
    'history.monthLabel': '{month}, {amount}',
    'history.monthSoFarLabel': '{month}, so far, {amount}',
    'history.lessThanBefore': '{percent}% less than the month before',
    'history.moreThanBefore': '{percent}% more than the month before',
    'history.opensMonth': 'Opens this month',
    'history.openMonth': 'Open this month',
    // The label on the chart's dashed average line.
    'history.avg': 'avg',
  },
  {
    'history.title': 'Istorija',
    'history.period': 'Period',
    'history.periodLabel': 'Period: {range}',
    'history.changesPeriod': 'Menja period',
    'history.categoryLabel': 'Kategorija: {name}',
    'history.changesCategory': 'Menja kategoriju',
    'history.thisYear': 'Ova godina ({year})',
    'history.monthlyAverage': 'Mesečni prosek',
    'history.monthlySpending': 'Mesečna potrošnja',
    'history.chartLabel': '{range}, prosek {amount}',
    'history.months': 'Meseci',
    'history.monthLabel': '{month}, {amount}',
    'history.monthSoFarLabel': '{month}, do sada, {amount}',
    'history.lessThanBefore': '{percent}% manje nego prethodnog meseca',
    'history.moreThanBefore': '{percent}% više nego prethodnog meseca',
    'history.opensMonth': 'Otvara ovaj mesec',
    'history.openMonth': 'Otvori ovaj mesec',
    'history.avg': 'prosek',
  },
);
